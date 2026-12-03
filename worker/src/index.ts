// Chat API for www.cybernaskar.com. Calls Claude through Cloudflare AI Gateway and
// streams OpenAI-style SSE deltas back to the page (the format chat.js reads).
import Anthropic from "@anthropic-ai/sdk";
import { portfolio } from "./portfolio";
import { buildSystemPrompt } from "./prompt";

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
  CHAT_RATE_LIMITER?: RateLimiter;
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

type ChatMessage = { role: "user" | "assistant"; content: string };

const MODEL = "claude-sonnet-5-5";
const MAX_OUTPUT_TOKENS = 4096; // hard ceiling per reply; the prompt asks for 3-6 sentences
const TRIMMED_NOTE = "\n\n_(Answer trimmed for length. Ask me to continue.)_";
const REFUSAL_NOTE = "_(Sorry, I can't continue with that one. Ask me about Cyber's work, experience or availability.)_";
const MAX_MESSAGE_LENGTH = 4000; // visitor messages: room for a pasted job description
const MAX_REPLY_LENGTH = 20_000; // earlier assistant replies sent back by chat.js (4096 tokens fits)
const MAX_MESSAGES = 20;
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

type Parsed = { ok: true; messages: ChatMessage[] } | { ok: false; error: string };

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
    const { role, content } = item as Record<string, unknown>;
    if (role !== "user" && role !== "assistant") {
      return { ok: false, error: 'Message role must be "user" or "assistant".' };
    }
    if (typeof content !== "string" || content.trim().length === 0) {
      return { ok: false, error: "Message content must be a non-empty string." };
    }
    if (role === "user" && content.length > MAX_MESSAGE_LENGTH) {
      return { ok: false, error: `Message content is too long (max ${MAX_MESSAGE_LENGTH} characters).` };
    }
    // Earlier replies are trimmed, not rejected, so one long answer can't lock the chat.
    messages.push({ role, content: role === "assistant" ? content.slice(0, MAX_REPLY_LENGTH) : content });
  }
  if (messages[messages.length - 1].role !== "user") {
    return { ok: false, error: "The last message must come from the user." };
  }
  // chat.js sends its last 20 messages, which can start with a reply; Claude needs a user turn first.
  while (messages[0].role !== "user") messages.shift();
  return { ok: true, messages };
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

// Resolves once Claude has accepted the request (non-2xx throws), before any output.
function startClaudeStream(env: Env, messages: ChatMessage[]) {
  return claudeClient(env).beta.messages.create({
    model: MODEL,
    max_tokens: MAX_OUTPUT_TOKENS,
    stream: true,
    output_config: { effort: "low" }, // short chat answers; adaptive thinking stays on
    system: [{ type: "text", text: buildSystemPrompt(portfolio), cache_control: { type: "ephemeral" } }],
    messages,
    // On a policy decline, re-run on the fallback model the API picks for that category.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
}

type ClaudeStream = Awaited<ReturnType<typeof startClaudeStream>>;

// Re-emits Claude's text deltas as OpenAI-style chunks: data: {"choices":[{"delta":{"content":"..."}}]}
function toOpenAISSE(stream: ClaudeStream): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const send = (controller: ReadableStreamDefaultController<Uint8Array>, text: string) =>
    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`));

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let wroteText = false;
      let stopReason: string | null = null;
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta" && event.delta.text) {
            send(controller, event.delta.text);
            wroteText = true;
          } else if (event.type === "message_delta" && event.delta.stop_reason) {
            stopReason = event.delta.stop_reason;
          }
        }
        // With no text sent, send nothing: chat.js then shows its error and drops the turn from history.
        if (stopReason === "max_tokens" && wroteText) send(controller, TRIMMED_NOTE);
        else if (stopReason === "refusal" && wroteText) send(controller, "\n\n" + REFUSAL_NOTE);
      } catch (error) {
        console.error("stream error", error);
        if (wroteText) send(controller, "\n\n_(Connection interrupted. Please try again.)_");
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
    cancel() {
      stream.controller.abort();
    },
  });
}

async function handleChat(request: Request, env: Env, cors: Record<string, string>): Promise<Response> {
  if (env.CHAT_RATE_LIMITER) {
    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    const ua = request.headers.get("User-Agent") ?? "";
    const { success } = await env.CHAT_RATE_LIMITER.limit({ key: `${ip}|${ua.slice(0, 64)}` });
    if (!success) {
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
    return json({ error: "Request body must be valid JSON." }, 400, cors);
  }
  const parsed = parseChatBody(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400, cors);

  let stream: ClaudeStream;
  try {
    stream = await startClaudeStream(env, parsed.messages);
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError) {
      return json({ error: "The assistant took too long. Please try again." }, 504, cors);
    }
    if (error instanceof Anthropic.APIError) {
      console.error("claude status", error.status, error.message);
      return json({ error: "The assistant is temporarily unavailable. Please try again shortly." }, 502, cors);
    }
    console.error("claude error", error);
    return json({ error: "Something went wrong. Please try again." }, 500, cors);
  }
  return new Response(toOpenAISSE(stream), {
    status: 200,
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", ...cors },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = corsHeaders(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname === "/" && request.method === "GET") {
      return json({ service: "cybernaskar-portfolio-assistant", status: "ok", endpoint: "POST /api/chat" }, 200, cors);
    }
    if (url.pathname in PUBLIC_FILES && (request.method === "GET" || request.method === "HEAD")) {
      return serveFile(request, env, url.pathname);
    }
    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") return json({ error: "Method not allowed. Use POST /api/chat." }, 405, cors);
      return handleChat(request, env, cors);
    }
    return json({ error: "Not found." }, 404, cors);
  },
};
