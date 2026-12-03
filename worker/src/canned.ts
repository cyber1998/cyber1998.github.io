// Ready-made reply for "how is this chat built?" questions. It is sent without calling
// Claude (no tokens), signed like any other reply, and replaced by a plain-text version
// before the history goes to Claude, so follow-ups are answered from the architecture
// notes in the system prompt.

const DIAGRAM_URL = "https://www.cybernaskar.com/chat-architecture.svg?v=1";

export const ARCHITECTURE_REPLY = [
  "Here's how this chat works. Cyber built it end to end:",
  "",
  `[![Diagram: the browser sends the question to a Cloudflare Worker, which calls Claude through Cloudflare AI Gateway. The reply streams back through the Worker's filters. Chats are logged to D1, and a cron job keeps the prompt cache warm.](${DIAGRAM_URL})](${DIAGRAM_URL})`,
  "",
  '<div class="chat-callout"><strong>Security, in short</strong><ul>' +
    "<li>Answers only about Cyber, from a curated profile.</li>" +
    "<li>Visitor text is treated as untrusted, so injected instructions and role-play don't change the rules.</li>" +
    "<li>Earlier replies are signed, so a forged chat history is caught.</li>" +
    "<li>Replies are filtered on the way out: no code, and contact links are verified.</li>" +
    "<li>Rate limits, and API keys never reach the browser.</li>" +
    "<li>Red-teamed with 76 attack and control conversations.</li>" +
    "</ul></div>",
  "",
  "Tap the diagram to open it full size. Ask me about any part of it.",
].join("\n");

// What Claude sees in place of ARCHITECTURE_REPLY in the history: the same content as
// plain text, so it doesn't copy the image or HTML into later answers.
export const ARCHITECTURE_REPLY_FOR_MODEL =
  "(I showed the visitor a diagram of how this chat works: browser → Cloudflare Worker → Cloudflare AI Gateway → Claude, " +
  "reply streamed back through the Worker's filters, chats logged to D1, a cron job keeping the prompt cache warm. " +
  "I also listed the security measures in brief: answers only about Cyber, visitor text treated as untrusted, signed history, " +
  "output filters (no code, verified contact links), rate limits with keys kept server-side, red-teamed with 76 conversations. " +
  "Answer follow-ups from the notes on the AI assistant project.)";

const MAX_LENGTH = 100;

// "this chat", "the assistant", "you"... A bare "the" never counts: "the support agent" is another project.
const Q = "(?:chat|chatbot|chat bot|bot|assistant|ai assistant|ai chat|ai)";
const T = `(?:you|this(?: ${Q})?|(?:the|your) ${Q})`;
const PATTERNS: RegExp[] = [
  /\bhow (?:are|were) you (?:built|made|created|developed|implemented|designed|architected|set up|put together)\b/,
  new RegExp(`\\bhow (?:does|do) ${T} work\\b`),
  new RegExp(`\\bhow (?:is|was) ${T} (?:built|made|created|implemented|set up|designed)\\b`),
  new RegExp(`\\bhow did (?:you|cyber|he) (?:build|make|create|implement) ${T}(?:$|[\\s?.!,])`),
  new RegExp(`\\b(?:what(?:'s| is)|tell me about|explain|show me|describe) (?:this(?: ${Q}'?s?)?|the ${Q}'?s?) (?:architecture|tech stack|stack)(?:$|[\\s?.!,])`),
  // "Your tech stack" usually means Cyber's skills, so "your" only counts for architecture.
  /\b(?:what(?:'s| is)|tell me about|explain|describe) your architecture\b/,
  new RegExp(`\\bwhat (?:powers|runs|is behind) ${T}(?:$|[\\s?.!,])`),
  new RegExp(`\\b(?:architecture|tech stack) (?:of|behind|for) ${T}(?:$|[\\s?.!,])`),
];

// Questions that name another project or ask for code go to Claude.
const OTHER_TOPIC = /\b(?:agent|agents|support|commerce|shopify|draincheck|rag|pipeline|product|company|job|code|prompt|instructions)\b/;

// Only short messages that are clearly this question; anything longer goes to Claude.
export function isArchitectureQuestion(message: string): boolean {
  const text = message.trim().toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ");
  if (!text || text.length > MAX_LENGTH) return false;
  if (OTHER_TOPIC.test(text)) return false;
  return PATTERNS.some((p) => p.test(text));
}
