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
(`AI`, `AI_GATEWAY_ID`, `CLOUDFLARE_ACCOUNT_ID`, `CHAT_RATE_LIMITER` at 10 requests/minute, secret `CF_AIG_TOKEN`)
and compatibility date `2026-08-08`.

This folder is excluded from the published site by `_config.yml`.
