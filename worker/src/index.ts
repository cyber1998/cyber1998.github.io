// Chat API for www.cybernaskar.com. Calls Claude through Cloudflare AI Gateway and
// streams OpenAI-style SSE deltas back to the page (the format chat.js reads).
import Anthropic from "@anthropic-ai/sdk";
import { portfolio } from "./portfolio";
import { buildSystemPrompt } from "./prompt";
import { ARCHITECTURE_REPLY, ARCHITECTURE_REPLY_FOR_MODEL, isArchitectureQuestion } from "./canned";
import { CodeFenceFilter, ContactFixer, UNVERIFIED_REPLY, reminder, signReply, verifyReply } from "./guard";
import { type D1Database, type LogEntry, hashIp, pruneLog, writeLog } from "./log";

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface RateLimiter {
  limit(opts: { key: string }): Promise<{ success: boolean }>;
}

interface R2ObjectBody {
  body: ReadableStream;
  httpEtag: string;
  size: number;
}
interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
}

export interface Env {
  CLOUDFLARE_ACCOUNT_ID: string;
  AI_GATEWAY_ID: string;
  CF_AIG_TOKEN: string;
  HISTORY_SIGNING_KEY?: string; // secret: signs replies so forged history can be detected
  DEBUG_TOKEN?: string; // secret: requests sending it in X-Debug-Token get token usage back
  CHAT_RATE_LIMITER?: RateLimiter;
  CHAT_LOG?: D1Database; // D1: one row per chat request (see log.ts)
  FILES?: R2Bucket; // R2 bucket cybernaskar-public
}

// Public files served from R2: path on api.cybernaskar.com -> object key and download name.
const PUBLIC_FILES: Record<string, { key: string; filename: string; type: string }> = {
  "/resume": { key: "resume/Cyber_Naskar_Resume.pdf", filename: "Cyber_Naskar_Resume.pdf", type: "application/pdf" },
  "/resume.pdf": { key: "resume/Cyber_Naskar_Resume.pdf", filename: "Cyber_Naskar_Resume.pdf", type: "application/pdf" },
};

async function serveFile(request: Request, env: Env, path: string): Promise<Response> {
  const file = PUBLIC_FILES[path];
  if (!env.FILES) return json({ error: "Not available." }, 404);
  const object = await env.FILES.get(file.key);
  if (!object) return json({ error: "Not found." }, 404);
  const headers: Record<string, string> = {
    "Content-Type": file.type,
    "Content-Disposition": `inline; filename="${file.filename}"`,
    "Cache-Control": "public, max-age=300",
    ETag: object.httpEtag,
    "X-Robots-Tag": "noindex",
  };
  if (request.headers.get("If-None-Match") === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === "HEAD" ? null : object.body, { headers });
}

type ChatMessage = { role: "user" | "assistant"; content: string; sig?: unknown };

const MODEL = "claude-sonnet-5-5";
const MAX_OUTPUT_TOKENS = 4096; // hard ceiling per reply; the prompt asks for 3-6 sentences
const TRIMMED_NOTE = "\n\n_(Answer trimmed for length. Ask me to continue.)_";
const REFUSAL_NOTE = "_(Sorry, I can't continue with that one. Ask me about Cyber's work, experience or availability.)_";
const MAX_MESSAGE_LENGTH = 4000; // visitor messages: room for a pasted job description
const MAX_REPLY_LENGTH = 20_000; // earlier assistant replies sent back by chat.js (4096 tokens fits)
const MAX_MESSAGES = 20;
const MAX_HISTORY_CHARS = 12_000; // all visitor messages in one request; chat.js drops older turns to stay under it
const GATEWAY_TIMEOUT_MS = 60_000;
const ALLOWED_ORIGINS = ["https://cybernaskar.com", "https://www.cybernaskar.com"];

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  return /^http:\/\/localhost(:\d+)?$/.test(origin);
}

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("Origin");
  if (!isAllowedOrigin(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin!,
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

type Parsed = { ok: true; messages: ChatMessage[]; conversationId: string | null } | { ok: false; error: string };

function parseChatBody(body: unknown): Parsed {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const record = body as Record<string, unknown>;
  let raw: unknown[];
  if (Array.isArray(record.messages)) raw = record.messages;
  else if (typeof record.message === "string") raw = [{ role: "user", content: record.message }];
  else return { ok: false, error: 'Provide either a "message" string or a "messages" array.' };

  if (raw.length === 0) return { ok: false, error: "At least one message is required." };
  if (raw.length > MAX_MESSAGES) {
    return { ok: false, error: `Message history is too long (max ${MAX_MESSAGES} messages).` };
  }
  const messages: ChatMessage[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) {
      return { ok: false, error: "Each message must be an object with a role and content." };
    }
    const { role, content, sig } = item as Record<string, unknown>;
    if (role !== "user" && role !== "assistant") {
      return { ok: false, error: 'Message role must be "user" or "assistant".' };
    }
    if (typeof content !== "string" || content.trim().length === 0) {
      return { ok: false, error: "Message content must be a non-empty string." };
    }
    if (role === "user" && content.length > MAX_MESSAGE_LENGTH) {
      return { ok: false, error: `Message content is too long (max ${MAX_MESSAGE_LENGTH} characters).` };
    }
    // Long earlier replies fail verification below rather than locking the chat with a 400.
    messages.push(role === "assistant" ? { role, content: content.slice(0, MAX_REPLY_LENGTH + 1), sig } : { role, content });
  }
  const visitorChars = messages.reduce((n, m) => (m.role === "user" ? n + m.content.length : n), 0);
  if (visitorChars > MAX_HISTORY_CHARS) {
    return { ok: false, error: "This conversation is too long. Refresh the page to start a new one." };
  }
  if (messages[messages.length - 1].role !== "user") {
    return { ok: false, error: "The last message must come from the user." };
  }
  // chat.js sends its last 20 messages, which can start with a reply; Claude needs a user turn first.
  while (messages[0].role !== "user") messages.shift();
  const conversationId =
    typeof record.conversation === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(record.conversation) ? record.conversation : null;
  return { ok: true, messages, conversationId };
}

// The real Anthropic API key is stored in AI Gateway (Provider Keys) and added there.
// The placeholder only stops the SDK from searching for local credential files (which
// fails on Workers); the null headers below strip it, so only the gateway token is sent.
function claudeClient(env: Env): Anthropic {
  return new Anthropic({
    apiKey: "added-by-ai-gateway",
    baseURL: `https://gateway.ai.cloudflare.com/v1/${env.CLOUDFLARE_ACCOUNT_ID}/${env.AI_GATEWAY_ID}/anthropic`,
    defaultHeaders: {
      Authorization: null,
      "x-api-key": null,
      "cf-aig-authorization": `Bearer ${env.CF_AIG_TOKEN}`,
    },
    timeout: GATEWAY_TIMEOUT_MS,
    maxRetries: 1,
  });
}

// Prompt caching. The system prompt is identical on every request and cached for an hour
// (a cron keep-alive stops it expiring between visitors). The conversation is cached up to
// the visitor's latest message for 5 minutes, so each turn re-reads the turns before it.
// Anything that varies per request (date, reminder) goes after both breakpoints.
const SYSTEM_PROMPT = buildSystemPrompt(portfolio);

// Cron runs every 5 minutes; the keep-alive fires on every 11th tick (55 minutes).
const KEEP_WARM_EVERY_TICKS = 11;

// Every setting that is part of the cached prefix. The keep-alive must send the same ones.
const BASE_REQUEST = {
  model: MODEL,
  output_config: { effort: "low" as const }, // short chat answers; adaptive thinking stays on
  system: [{ type: "text" as const, text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" as const, ttl: "1h" as const } }],
  // On a policy decline, re-run on the fallback model the API picks for that category.
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default" as const,
};

// Replaces assistant turns whose signature doesn't match (forged or edited history).
async function verifyHistory(env: Env, messages: ChatMessage[]): Promise<{ messages: ChatMessage[]; forged: number }> {
  const secret = env.HISTORY_SIGNING_KEY;
  if (!secret) console.warn("HISTORY_SIGNING_KEY is not set; earlier replies are not verified");
  let question = "";
  let forged = 0;
  const out: ChatMessage[] = [];
  for (const m of messages) {
    if (m.role === "user") {
      question = m.content;
      out.push({ role: "user", content: m.content });
      continue;
    }
    const ok = !secret || (m.content.length <= MAX_REPLY_LENGTH && (await verifyReply(secret, question, m.content, m.sig)));
    if (!ok) forged++;
    out.push({ role: "assistant", content: ok ? m.content : UNVERIFIED_REPLY });
  }
  return { messages: out, forged };
}

// Resolves once Claude has accepted the request (non-2xx throws), before any output.
function startClaudeStream(env: Env, messages: ChatMessage[]) {
  const last = messages.length - 1;
  return claudeClient(env).beta.messages.create({
    ...BASE_REQUEST,
    max_tokens: MAX_OUTPUT_TOKENS,
    stream: true,
    messages: [
      ...messages.slice(0, last).map((m) => ({
        role: m.role,
        content: m.role === "assistant" && m.content === ARCHITECTURE_REPLY ? ARCHITECTURE_REPLY_FOR_MODEL : m.content,
      })),
      {
        role: "user" as const,
        content: [{ type: "text" as const, text: messages[last].content, cache_control: { type: "ephemeral" as const } }],
      },
      { role: "system" as const, content: reminder(new Date().toISOString().slice(0, 10)) },
    ],
  });
}

// Keeps the cached system prompt alive between visitors: a max_tokens 0 request only
// reads the cache (refreshing its 1-hour timer) and generates nothing.
async function keepCacheWarm(env: Env): Promise<unknown> {
  const res = await claudeClient(env).beta.messages.create({
    ...BASE_REQUEST,
    max_tokens: 0,
    messages: [{ role: "user", content: "keep-alive" }],
  });
  console.log("cache keep-alive", JSON.stringify(res.usage));
  return res.usage;
}

type ClaudeStream = Awaited<ReturnType<typeof startClaudeStream>>;

type StreamResult = Pick<LogEntry, "status" | "reply" | "stopReason" | "codeFiltered" | "usage">;
type StreamOptions = { signingKey?: string; question: string; debug: boolean; onDone(result: StreamResult): void };

// Re-emits Claude's text deltas as OpenAI-style chunks: data: {"choices":[{"delta":{"content":"..."}}]}
// then a {"sig": ...} frame chat.js sends back with the reply, then [DONE].
function toOpenAISSE(stream: ClaudeStream, opts: StreamOptions): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const frame = (controller: ReadableStreamDefaultController<Uint8Array>, data: unknown) =>
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const filter = new CodeFenceFilter();
      const contacts = new ContactFixer(portfolio.profile.calendly, portfolio.profile.email);
      let sent = "";
      const send = (text: string) => {
        if (!text) return;
        sent += text;
        frame(controller, { choices: [{ delta: { content: text } }] });
      };
      let stopReason: string | null = null;
      let failed = false;
      const usage: Record<string, unknown> = {};
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta" && event.delta.text) {
            send(contacts.push(filter.push(event.delta.text)));
          } else if (event.type === "message_start") {
            Object.assign(usage, event.message.usage);
          } else if (event.type === "message_delta") {
            if (event.delta.stop_reason) stopReason = event.delta.stop_reason;
            Object.assign(usage, event.usage);
          }
        }
        send(contacts.push(filter.flush()) + contacts.flush());
        // With no text sent, send nothing: chat.js then shows its error and drops the turn from history.
        if (stopReason === "max_tokens" && sent) send(TRIMMED_NOTE);
        else if (stopReason === "refusal" && sent) send("\n\n" + REFUSAL_NOTE);
      } catch (error) {
        console.error("stream error", error);
        failed = true;
        send(contacts.flush());
        if (sent) send("\n\n_(Connection interrupted. Please try again.)_");
      }
      if (sent && opts.signingKey) frame(controller, { sig: await signReply(opts.signingKey, opts.question, sent) });
      if (opts.debug) frame(controller, { usage });
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
      const status: LogEntry["status"] = failed ? "error" : !sent ? "empty"
        : stopReason === "refusal" ? "refused" : stopReason === "max_tokens" ? "trimmed" : "ok";
      opts.onDone({ status, reply: sent, stopReason, codeFiltered: filter.announced, usage });
    },
    cancel() {
      stream.controller.abort();
    },
  });
}

async function handleChat(request: Request, env: Env, cors: Record<string, string>, ctx: ExecutionContext): Promise<Response> {
  const started = Date.now();
  const ip = request.headers.get("cf-connecting-ip");
  const ua = request.headers.get("User-Agent") ?? "";
  const debug = !!env.DEBUG_TOKEN && request.headers.get("X-Debug-Token") === env.DEBUG_TOKEN;
  const base: Partial<LogEntry> = {
    country: request.headers.get("cf-ipcountry"),
    userAgent: ua,
    isTest: debug,
  };
  const log = (entry: LogEntry) =>
    ctx.waitUntil(
      hashIp(env.HISTORY_SIGNING_KEY, ip).then((ipHash) =>
        writeLog(env.CHAT_LOG, { ...base, ipHash, durationMs: Date.now() - started, ...entry })
      )
    );

  if (env.CHAT_RATE_LIMITER) {
    const { success } = await env.CHAT_RATE_LIMITER.limit({ key: `${ip ?? "unknown"}|${ua.slice(0, 64)}` });
    if (!success) {
      log({ status: "rate_limited" });
      return json(
        { error: "You're chatting too fast. Please wait a moment and try again." },
        429,
        { "Retry-After": "60", ...cors }
      );
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    log({ status: "invalid", reply: "invalid JSON" });
    return json({ error: "Request body must be valid JSON." }, 400, cors);
  }
  const parsed = parseChatBody(body);
  if (!parsed.ok) {
    log({ status: "invalid", reply: parsed.error });
    return json({ error: parsed.error }, 400, cors);
  }

  const { messages, forged } = await verifyHistory(env, parsed.messages);
  const question = messages[messages.length - 1].content;
  Object.assign(base, {
    conversationId: parsed.conversationId,
    turn: messages.filter((m) => m.role === "user").length,
    message: question,
    forgedReplies: forged,
  });
  const sse = { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", ...cors };
  if (isArchitectureQuestion(question)) {
    return new Response(cannedSSE(env.HISTORY_SIGNING_KEY, question, ARCHITECTURE_REPLY, () => log({ status: "canned", reply: ARCHITECTURE_REPLY })), {
      status: 200,
      headers: sse,
    });
  }
  let stream: ClaudeStream;
  try {
    stream = await startClaudeStream(env, messages);
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError) {
      log({ status: "upstream_error", reply: "timeout" });
      return json({ error: "The assistant took too long. Please try again." }, 504, cors);
    }
    if (error instanceof Anthropic.APIError) {
      console.error("claude status", error.status, error.message);
      log({ status: "upstream_error", reply: `${error.status} ${error.message}`.slice(0, 500) });
      return json({ error: "The assistant is temporarily unavailable. Please try again shortly." }, 502, cors);
    }
    console.error("claude error", error);
    log({ status: "upstream_error", reply: String(error).slice(0, 500) });
    return json({ error: "Something went wrong. Please try again." }, 500, cors);
  }
  const onDone = (result: StreamResult) => log(result);
  return new Response(toOpenAISSE(stream, { signingKey: env.HISTORY_SIGNING_KEY, question, debug, onDone }), {
    status: 200,
    headers: sse,
  });
}

// A ready-made reply in the same SSE format as a Claude reply, signed so it stays in the history.
function cannedSSE(signingKey: string | undefined, question: string, reply: string, onDone: () => void): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const frame = (data: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      frame({ choices: [{ delta: { content: reply } }] });
      if (signingKey) frame({ sig: await signReply(signingKey, question, reply) });
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
      onDone();
    },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const cors = corsHeaders(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname === "/" && request.method === "GET") {
      return json({ service: "cybernaskar-portfolio-assistant", status: "ok", endpoint: "POST /api/chat" }, 200, cors);
    }
    if (url.pathname in PUBLIC_FILES && (request.method === "GET" || request.method === "HEAD")) {
      return serveFile(request, env, url.pathname);
    }
    // Debug only: run the cron keep-alive now and return its token usage.
    if (url.pathname === "/api/keepalive" && request.method === "POST") {
      if (!env.DEBUG_TOKEN || request.headers.get("X-Debug-Token") !== env.DEBUG_TOKEN) return json({ error: "Not found." }, 404, cors);
      return json({ usage: await keepCacheWarm(env) });
    }
    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") return json({ error: "Method not allowed. Use POST /api/chat." }, 405, cors);
      return handleChat(request, env, cors, ctx);
    }
    return json({ error: "Not found." }, 404, cors);
  },

  // Cron trigger (every 5 minutes). Cron can't express "every 55 minutes", so the trigger
  // runs often and acts only on some ticks:
  // - every 55 minutes: refresh the 1-hour prompt cache. An hourly ping would land right on
  //   the expiry and often rewrite the whole cache instead of reading it.
  // - once a day: delete chat log rows older than the retention period.
  async scheduled(event: { scheduledTime?: number }, env: Env, ctx: ExecutionContext): Promise<void> {
    const minute = Math.floor((event.scheduledTime ?? Date.now()) / 60_000);
    const tick = Math.floor(minute / 5);
    if (tick % KEEP_WARM_EVERY_TICKS === 0) {
      ctx.waitUntil(keepCacheWarm(env).catch((error) => console.error("cache keep-alive failed", error)));
    }
    if (minute % (24 * 60) < 5) {
      ctx.waitUntil(pruneLog(env.CHAT_LOG).catch((error) => console.error("chat log prune failed", error)));
    }
  },
};
