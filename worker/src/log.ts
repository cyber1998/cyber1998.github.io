// Chat log in D1 (binding CHAT_LOG). One row per chat request; optional: without the
// binding nothing is logged. The Worker creates the table itself on first use.

export interface D1Database {
  prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> }; run(): Promise<unknown> };
}

export const LOG_RETENTION_DAYS = 90;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS chat_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  conversation_id TEXT,
  turn INTEGER,
  status TEXT NOT NULL,
  message TEXT,
  reply TEXT,
  stop_reason TEXT,
  forged_replies INTEGER DEFAULT 0,
  code_filtered INTEGER DEFAULT 0,
  input_tokens INTEGER,
  cache_read_tokens INTEGER,
  cache_write_tokens INTEGER,
  output_tokens INTEGER,
  duration_ms INTEGER,
  country TEXT,
  ip_hash TEXT,
  user_agent TEXT,
  is_test INTEGER DEFAULT 0
)`,
  `CREATE INDEX IF NOT EXISTS chat_log_created ON chat_log (created_at)`,
  `CREATE INDEX IF NOT EXISTS chat_log_conversation ON chat_log (conversation_id)`,
];

let schemaReady: Promise<unknown> | null = null;
function ensureSchema(db: D1Database): Promise<unknown> {
  schemaReady ??= (async () => {
    for (const sql of SCHEMA) await db.prepare(sql).run();
  })().catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

export type LogEntry = {
  conversationId?: string | null;
  turn?: number;
  status: "ok" | "canned" | "trimmed" | "refused" | "error" | "empty" | "upstream_error" | "invalid" | "rate_limited";
  message?: string | null;
  reply?: string | null;
  stopReason?: string | null;
  forgedReplies?: number;
  codeFiltered?: boolean;
  usage?: Record<string, unknown>;
  durationMs?: number;
  country?: string | null;
  ipHash?: string | null;
  userAgent?: string | null;
  isTest?: boolean;
};

const num = (v: unknown) => (typeof v === "number" ? v : null);

export async function writeLog(db: D1Database | undefined, e: LogEntry): Promise<void> {
  if (!db) return;
  try {
    await ensureSchema(db);
    await db
      .prepare(
        `INSERT INTO chat_log (conversation_id, turn, status, message, reply, stop_reason, forged_replies, code_filtered,
          input_tokens, cache_read_tokens, cache_write_tokens, output_tokens, duration_ms, country, ip_hash, user_agent, is_test)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        e.conversationId ?? null,
        e.turn ?? null,
        e.status,
        e.message ?? null,
        e.reply ?? null,
        e.stopReason ?? null,
        e.forgedReplies ?? 0,
        e.codeFiltered ? 1 : 0,
        num(e.usage?.input_tokens),
        num(e.usage?.cache_read_input_tokens),
        num(e.usage?.cache_creation_input_tokens),
        num(e.usage?.output_tokens),
        e.durationMs ?? null,
        e.country ?? null,
        e.ipHash ?? null,
        e.userAgent?.slice(0, 256) ?? null,
        e.isTest ? 1 : 0
      )
      .run();
  } catch (error) {
    console.error("chat log write failed", error);
  }
}

export async function pruneLog(db: D1Database | undefined): Promise<void> {
  if (!db) return;
  await ensureSchema(db);
  await db.prepare(`DELETE FROM chat_log WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)`).bind(`-${LOG_RETENTION_DAYS} days`).run();
}

// The raw IP is not stored: a keyed hash still lets repeat visitors and abuse be grouped.
export async function hashIp(secret: string | undefined, ip: string | null): Promise<string | null> {
  if (!ip || !secret) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`ip:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ip)));
  return Array.from(mac.slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}
