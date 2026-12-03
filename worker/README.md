# Chat Worker (cyber-portfolio-ai)

The API behind the chat on www.cybernaskar.com (`POST https://api.cybernaskar.com/api/chat`).
It adds a system prompt about Cyber and streams answers from Claude (`claude-sonnet-5-5`, low effort,
max 4096 output tokens) through Cloudflare AI Gateway's Anthropic endpoint, re-emitted in the
OpenAI-style SSE format `chat.js` reads.

The Anthropic API key is not in the Worker: it is stored in AI Gateway under Provider Keys (Anthropic),
and the Worker authenticates to the gateway with `CF_AIG_TOKEN` only.

- `src/portfolio.ts`: everything the assistant knows. **Edit this when your experience changes.**
- `src/prompt.ts`: how it answers, and its guardrails.
- `src/index.ts`: request handling, CORS, rate limiting.

## Review and deploy

```bash
npm install
npm run prompt   # print the system prompt to review it
npm run build    # writes dist/index.js
```

Deploy by uploading `dist/index.js` as the `cyber-portfolio-ai` script with the existing bindings
(`AI`, `AI_GATEWAY_ID`, `CLOUDFLARE_ACCOUNT_ID`, `CHAT_RATE_LIMITER` at 10 requests/minute, secrets `CF_AIG_TOKEN`,
`HISTORY_SIGNING_KEY` and `DEBUG_TOKEN`)
and compatibility date `2026-08-08`.

## Guardrails and caching

- `src/prompt.ts` defines the assistant's scope: only questions about Cyber. Code, writing, homework,
  translation, search-style questions and the visitor's own work are declined, and visitor text,
  pasted job descriptions and earlier turns can't change the rules.
- `src/guard.ts` adds what the prompt can't enforce: a per-request operator reminder, a filter that
  strips code blocks from replies, and signed replies. The Worker signs each reply (HMAC with the
  `HISTORY_SIGNING_KEY` secret); `chat.js` sends the signature back with the history, and any earlier
  reply without a valid signature (forged or edited by the visitor) is replaced before Claude sees it.
- Input limits: 4,000 characters per visitor message, 12,000 across all visitor messages in one
  request and 20 messages of history. chat.js shows a counter near the limit, blocks sending over it,
  and drops the oldest turns so a long conversation stays under the total.
- Prompt caching: the system prompt is byte-identical on every request and cached for 1 hour; every
  55 minutes a cron-driven `max_tokens: 0` request keeps it warm (cron runs every 5 minutes, set by
  `deploy.sh`; an exact hourly ping would race the 1-hour expiry).
  The conversation is cached up to the visitor's latest message. Send `X-Debug-Token: <DEBUG_TOKEN>`
  to get a final `{"usage": ...}` frame with cache read/write token counts.
- Chat log: D1 database `cyber-chat-log`, bound as `CHAT_LOG` by `deploy.sh`. One row per chat request
  (`src/log.ts`; the Worker creates the `chat_log` table itself): visitor message, reply, status,
  forged-reply count, whether code was filtered, token/cache usage, country, hashed IP, user agent.
  Rows older than 90 days are deleted by the cron once a day. Requests with the debug token are marked `is_test = 1`.
  Browse it in the dashboard (Storage & Databases → D1 → cyber-chat-log → Console), e.g.
  `SELECT created_at, conversation_id, status, message, reply FROM chat_log WHERE is_test = 0 ORDER BY id DESC LIMIT 50;`
- Secrets (set once in the Cloudflare dashboard or API, kept by `deploy.sh`): `CF_AIG_TOKEN`,
  `HISTORY_SIGNING_KEY`, `DEBUG_TOKEN`.

This folder is excluded from the published site by `_config.yml`.
