// Chat API for www.cybernaskar.com. Streams OpenAI-style SSE deltas back to the page.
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

const MODEL = "deepseek-v4-flash";
const MAX_MESSAGE_LENGTH = 4000; // room for a pasted job description
const MAX_MESSAGES = 20;
const GATEWAY_TIMEOUT_MS = 30_000;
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
    if (content.length > MAX_MESSAGE_LENGTH) {
      return { ok: false, error: `Message content is too long (max ${MAX_MESSAGE_LENGTH} characters).` };
    }
    messages.push({ role, content });
  }
  if (messages[messages.length - 1].role !== "user") {
    return { ok: false, error: "The last message must come from the user." };
  }
  return { ok: true, messages };
}

async function callGateway(env: Env, messages: ChatMessage[]): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS);
  try {
    return await fetch(
      `https://gateway.ai.cloudflare.com/v1/${env.CLOUDFLARE_ACCOUNT_ID}/${env.AI_GATEWAY_ID}/deepseek/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cf-aig-authorization": `Bearer ${env.CF_AIG_TOKEN}`,
        },
        body: JSON.stringify({
          model: MODEL,
          stream: true,
          messages: [{ role: "system", content: buildSystemPrompt(portfolio) }, ...messages],
        }),
        signal: controller.signal,
      }
    );
  } finally {
    clearTimeout(timer);
  }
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

  let upstream: Response;
  try {
    upstream = await callGateway(env, parsed.messages);
  } catch (error) {
    console.error("gateway error", error);
    const timedOut = error instanceof Error && error.name === "AbortError";
    return json(
      { error: timedOut ? "The assistant took too long. Please try again." : "Something went wrong. Please try again." },
      timedOut ? 504 : 500,
      cors
    );
  }
  if (!upstream.ok) {
    console.error("gateway status", upstream.status, await upstream.text());
    return json({ error: "The assistant is temporarily unavailable. Please try again shortly." }, 502, cors);
  }
  return new Response(upstream.body, {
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
