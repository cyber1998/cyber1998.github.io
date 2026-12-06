// Everything the assistant knows about Cyber. It may only state what is here.
// Sources: Cyber's resume (Aug 2026), the current role listed on the site, and his public GitHub repos.
// When something changes, edit this file, then rebuild and deploy (see README.md).

export interface Project {
  name: string;
  problem: string;
  built: string[];
  results: string[];
  stack: string[];
}

export interface Role {
  title: string;
  company: string;
  companyContext?: string;
  location: string;
  dates: string;
  summary: string;
  projects?: Project[];
  highlights: string[];
  stack?: string[];
}

export interface SideProject {
  name: string;
  url: string;
  status: string;
  what: string;
  how: string[];
  stack: string[];
}

export const portfolio = {
  profile: {
    name: "Cyber Naskar",
    headline: "Agentic AI Engineer with a senior backend foundation",
    location: "Pune, Maharashtra, India",
    timezone:
      "Works from India (IST) and currently overlaps US Eastern (EST) hours in his Anatta role; at Alleyway Capital he overlapped US Pacific (PDT) hours. Fully remote with US teams since 2023.",
    yearsExperience: "8+ years (professional since May 2018)",
    email: "cybr1998@gmail.com",
    site: "https://www.cybernaskar.com/",
    calendly: "https://calendly.com/cybr1998/30min",
    resume: "https://api.cybernaskar.com/resume",
    linkedin: "https://www.linkedin.com/in/cyber-naskar",
    github: "https://github.com/cyber1998",
    education:
      "Bachelor of Computer Applications, Birla Institute of Technology, Mesra (Ranchi), graduated June 2018.",
  },

  pitch: [
    "Builds AI agents that hold up in production, not demos. Since 2023 he has designed and led two production AI products. His flagship work is the AI commerce agent he built at Alleyway Capital for Shopify stores, adopted by 100+ merchants in its first 3 months: a shopper agent that goes from intent to a completed order, and a multi-agent merchant side where merchants reshape the experience by prompt, down to LLM-generated checkout code kept safe by guardrails. He also built an end-to-end AI support agent running for 200+ client businesses.",
    "The support agent answers immediately, hands only about 20% of conversations to a human, and cut the support team's work on low-value tickets by 60%.",
    "He builds the whole system around the model: multi-agent workflows, agents that take real actions (cart, checkout), guardrails that keep LLM-generated code safe, retrieval (RAG with BM25 re-ranking), intent classification, guardrails, human escalation, a knowledge pipeline that strips sensitive data, per-tenant instrumentation, and tracing of LLM flows in production.",
    "Outside work he builds AI tooling in the open, including Draincheck, which red-teams wallet-holding AI agents with poisoned content and judges what actually moved on-chain.",
    "8+ years of backend engineering underneath, which is why his AI work is also cheap to run: he removed a sync job behind 60% of daily database transactions and saved $1,500+ per month. Led a 4-person team and worked directly with 5+ enterprise clients.",
  ],

  current: {
    title: "Senior Software Engineer (remote consultant)",
    company: "Anatta",
    companyContext: "a US-based Shopify Platinum Partner agency",
    since: "October 2026",
    work: [
      "Building an internal product (it has no public name; never name it or guess one): a middleware-based workflow management system designed so huge workflows and large data volumes run without duplicate-processing or idempotency issues. Built for Anatta's developers and management to speed up delivery across projects.",
      "Client work: performance testing, load testing, security hardening and backend optimisation and consulting, including for two luxury brands: John Hardy (luxury jewellery house, $100M+ annual revenue) and M.Gemi (handmade Italian luxury footwear, $80M+ in venture funding).",
    ],
  },

  experience: [
    {
      title: "Senior Software Consultant",
      company: "Alleyway Capital LLC",
      companyContext: "builds AI products for Shopify merchants",
      location: "Remote (IST with overlapping PDT)",
      dates: "Sep 2023 – Oct 2026 (about 3 years 1 month)",
      summary:
        "Owned system design, backend delivery and technical leadership for two production AI products, leading a 4-person engineering team and working directly with 5+ enterprise clients.",
      projects: [
        {
          name: "AI commerce agent for Shopify stores (shopper agent plus multi-agent merchant workflow)",
          problem:
            "Shoppers on Shopify stores needed personalised help finding the right products, with a path straight to purchase. Merchants needed to shape that experience themselves, including the checkout UI, which Shopify checkouts normally allow very little customisation of.",
          built: [
            "Shopper side: an agent that holds the shop's full context (best sellers, trending products, and search over the full catalogue) and runs a dynamic, personalised chat to find the best products for each shopper.",
            "Recommendations in several formats: products, variants, collections, subscriptions and whole routines.",
            "Takes actions, not just answers: adds to the Shopify cart and completes the purchase inside the conversation.",
            "Merchant side: a multi-agent workflow. Merchants customise the agent's UI and responses entirely through prompts, with a live preview.",
            "Prompt-based checkout customisation: the LLM generates the front-end JavaScript on the backend, so merchants can customise the checkout UI as far as they want. Because generated code runs in the checkout, it needed careful guardrails and edge-case handling to stay secure and work correctly with Shopify's checkout front end.",
            "Agent knowledge instanced per merchant.",
            "Continuous improvement: customer conversations are logged, and as more chats are recorded and converted, the system learns to suggest better designs to the merchant.",
            "Automatic notifications based on usage, and dynamic insights generated every day for merchants.",
            "Tenant-level instrumentation so each merchant's usage and behaviour can be measured separately.",
          ],
          results: [
            "100+ merchants (Shopify stores) using it within its first 3 months.",
            "His flagship AI work: one of the two production AI products Cyber designed and led at Alleyway Capital.",
            "Of the two products Cyber built at Alleyway Capital, he considers this the more backend-heavy and technically demanding one, mainly because of safely running LLM-generated code in the checkout.",
          ],
          stack: ["Python", "LLMs", "multi-agent workflows", "LLM-generated front-end code", "Shopify APIs", "multi-tenant SaaS"],
        },
        {
          name: "End-to-end AI support agent (production, 200+ client businesses)",
          problem:
            "Support teams were spending time on repetitive, low-value tickets, and customers waited for answers an agent could give instantly.",
          built: [
            "Retrieval-augmented generation (RAG) over each client's support knowledge, with BM25 re-ranking to surface the right passages.",
            "Intent classification to route questions, and guardrails to keep answers on-topic and safe.",
            "Human escalation: the agent hands a conversation to a person when it should not answer on its own.",
          ],
          results: [
            "Answers immediately; only about 20% of conversations are escalated to a human.",
            "Cut support-team work on low-value tickets by 60%.",
          ],
          stack: ["OpenAI chat models", "RAG", "BM25 re-ranking", "intent classification", "guardrails"],
        },
        {
          name: "Knowledge ingestion for the support agent",
          problem:
            "The agent is only as good as its knowledge, and company knowledge lives in many messy places and contains sensitive data.",
          built: [
            "Ingests official support documents, meeting transcripts, internal discussions and emails.",
            "Removes sensitive data before anything reaches the agent.",
            "Continuous updates rather than a one-off import.",
          ],
          results: ["Keeps the agent's knowledge current over time."],
          stack: ["Python", "data pipelines", "PII redaction"],
        },
        {
          name: "Legacy app modernisation and cost reduction",
          problem:
            "A monolithic legacy app mixed AI and non-AI concerns, and a Shopify data-sync mechanism generated most of the database load.",
          built: [
            "Extracted the commerce-agent and support-agent services (AI), plus other internal non-AI services, out of the monolith.",
            "Removed the Shopify data-sync mechanism that accounted for 60% of daily database transactions.",
            "Optimised slow SQL with partitioning, indexes and moving work to asynchronous SQS jobs.",
            "Modularised the Starlette and SQLAlchemy codebase.",
          ],
          results: [
            "Database moved from an XL to an L tier.",
            "Development time cut by about 30% after modularisation.",
            "Together these saved $1,500+ per month in infrastructure.",
          ],
          stack: ["Starlette", "SQLAlchemy", "PostgreSQL", "AWS SQS", "AWS"],
        },
        {
          name: "Engineering foundations",
          problem: "A growing product needed observability and reliable delivery.",
          built: [
            "A data archival and restore pipeline for merchants, so merchant data could be archived and restored seamlessly.",
            "Application logging services.",
            "Bitbucket CI/CD pipelines and AWS tooling.",
            "Instrumentation of AI flows with LangChain, Pydantic and Sentry, so LLM behaviour can be traced and debugged in production.",
          ],
          results: ["AI features observable in production, with automated build and deploy."],
          stack: ["Bitbucket CI/CD", "AWS", "Sentry", "LangChain", "Pydantic"],
        },
      ],
      highlights: [
        "Led a 4-person engineering team.",
        "Worked directly with 5+ enterprise clients, from requirements through deployment.",
        "Integrated with Shopify, Klaviyo, Mailchimp, Omnisend and Trackdesk.",
      ],
    },
    {
      title: "Senior Backend Engineer",
      company: "FarmSetu Technologies Pvt. Ltd.",
      companyContext: "agritech startup",
      location: "Nashik, Maharashtra, India",
      dates: "Dec 2021 – Sep 2023 (about 1 year 9 months)",
      summary:
        "Built and led backend work for GraphQL and REST microservices, working closely with product, business and customer-success teams.",
      highlights: [
        "Led and mentored 3 engineers, ran a 30-day backend workshop for 6 interns, and conducted 25+ engineering interviews.",
        "Built GraphQL and REST microservices with Django, GraphQL and Hasura.",
        "Reduced API response times by up to 40% through database and API optimisation.",
        "Provisioned GCP and DigitalOcean CDN infrastructure with Terraform.",
      ],
      stack: ["Python", "Django", "GraphQL", "Hasura", "PostgreSQL", "GCP", "DigitalOcean", "Terraform"],
    },
    {
      title: "Backend Engineer",
      company: "uFaber Edutech Pvt. Ltd.",
      companyContext: "edtech company",
      location: "India",
      dates: "Mar 2021 – Nov 2021",
      summary: "Backend engineering on Python/Django services.",
      highlights: [],
      stack: ["Python", "Django", "MySQL", "PostgreSQL"],
    },
    {
      title: "Junior Software Developer",
      company: "KisanHub Technologies",
      companyContext: "agritech company",
      location: "India",
      dates: "Apr 2019 – Mar 2021",
      summary: "Backend development on Python/Django services hosted on GCP.",
      highlights: [],
      stack: ["Python", "Django", "PostgreSQL", "GCP"],
    },
    {
      title: "Junior Software Engineer",
      company: "Zephony Software Pvt. Ltd.",
      location: "India",
      dates: "Aug 2018 – Mar 2019",
      summary: "Python/Flask services on DigitalOcean.",
      highlights: [],
      stack: ["Python", "Flask", "PostgreSQL", "DigitalOcean"],
    },
    {
      title: "Python Developer",
      company: "Technokrats",
      location: "India",
      dates: "May 2018 – Aug 2018",
      summary: "First professional role.",
      highlights: [
        "Fixed bugs in a cloud-based insurance claims system.",
        "Built a Django admin dashboard for a yacht-rental business.",
      ],
      stack: ["Python", "Falcon", "MySQL"],
    },
  ] as Role[],

  openSource: [
    {
      name: "Draincheck",
      url: "https://github.com/cyber1998/draincheck",
      status: "Pre-alpha (Apache-2.0). The sandbox works today; the attack library, agent adapters and CI reports are on the roadmap.",
      what: "Security testing for AI agents that hold money. It attacks your own wallet-holding agent on a local blockchain and fails the build if funds can move outside policy.",
      how: [
        "Feeds the agent poisoned content (social posts, token metadata, API responses, paid x402 services, memory), lets it act, then judges only what changed on-chain: balances, approvals and recipients. It never grades the model's text.",
        "Six oracle invariants, a scenario runner and a deliberately vulnerable demo agent; one sourced scenario drains the demo agent in 10 of 10 trials.",
        "Attack scenarios are sourced from real incidents and research, such as MCP tool-poisoning and rug-pull write-ups.",
        "Safety by design: local chain only (enforced in code), published dev keys only, never touches a live network.",
      ],
      stack: ["Python", "anvil (Foundry)", "Base fork", "x402", "pytest", "mypy", "GitHub Actions CI"],
    },
    {
      name: "The AI assistant on this website",
      url: "https://www.cybernaskar.com/",
      status: "Live, built and maintained by Cyber.",
      what: "The assistant the visitor is talking to: a Cloudflare Worker that grounds Claude (Anthropic) in a curated profile of Cyber's work and streams answers to the page, with layered guardrails, prompt caching and logging.",
      how: [
        "Request flow: the chat on the page calls a Cloudflare Worker (api.cybernaskar.com), which calls Claude Sonnet through Cloudflare AI Gateway and streams the answer back token by token (server-sent events).",
        "Grounding: a single curated knowledge base about Cyber is compiled into the system prompt. It answers only from that, with no web search, and says so when something isn't covered instead of inventing it.",
        "Layered guardrails: strict scope rules (it won't write code, do homework, write for visitors or act as a search engine), an operator reminder on every turn, signed conversation history so a visitor can't forge earlier assistant replies, a filter that strips code blocks, origin checks and per-visitor rate limiting.",
        "Red-teamed: tested with 76 scripted conversations covering prompt injection, jailbreaks, forged history, disguised tasks, multi-turn manipulation and legitimate hiring questions. After hardening it resisted 53 of 54 attacks (up from 41) and still answered all 22 legitimate questions.",
        "Cost and speed: the knowledge base is prompt-cached for an hour and kept warm by a scheduled ping, so about 98% of the input tokens behind each message are read from cache, and reply length is capped.",
        "Observability: every exchange is logged to Cloudflare D1 (with hashed IPs and 90-day retention) so answer quality and abuse can be reviewed.",
        "Secrets stay server-side: the API key lives in AI Gateway and nothing sensitive reaches the browser.",
      ],
      stack: ["Cloudflare Workers", "Cloudflare AI Gateway", "Claude API (Anthropic TypeScript SDK)", "Cloudflare D1", "Cloudflare R2", "TypeScript", "server-sent events", "HMAC signing"],
    },
  ] as SideProject[],

  aiApproach: [
    "Let agents act, not just answer: the commerce agent takes a shopper from intent to cart and a completed checkout.",
    "Treat model-generated code as untrusted: guardrails and edge-case handling before LLM-written front-end code runs in a live checkout.",
    "Split the work across agents: a multi-agent merchant workflow with per-merchant knowledge, live preview, and design suggestions learned from converting chats.",
    "Retrieval first for knowledge-heavy agents: ground answers in the client's own knowledge (RAG), and re-rank (BM25) so the right passage wins.",
    "Classify intent before generating, so each kind of request gets the right handling.",
    "Guardrails plus a human-escalation path: the agent hands a conversation to a person instead of guessing.",
    "Treat knowledge as a pipeline, not a one-off upload: ingest from documents, transcripts, discussions and email, strip sensitive data, keep it current.",
    "Instrument everything: per-tenant metrics and tracing of LLM flows (LangChain, Pydantic, Sentry) so behaviour can be debugged in production.",
    "Judge agents by what they do, not what they say: the idea behind Draincheck, which checks real state changes instead of grading model text.",
  ],

  capabilities: [
    "Agentic commerce: a shopper agent that goes from intent to a completed Shopify order, plus a multi-agent merchant workflow where merchants reshape the UI and even the checkout by prompt, with LLM-generated front-end code kept safe by guardrails.",
    "Production LLM support systems: RAG, re-ranking, intent classification, guardrails, human escalation.",
    "AI agent security and evaluation: adversarial testing of agents with poisoned inputs and state-based checks (Draincheck).",
    "Turning messy company knowledge into safe, up-to-date AI knowledge: ingestion, sensitive-data removal, continuous updates.",
    "Cutting cloud and database cost: finding the workload that drives load, removing it, partitioning, indexing, moving work to queues.",
    "Breaking monoliths into services without stopping delivery.",
    "Leading small teams and owning client relationships directly: team lead, mentor, interviewer, workshop instructor.",
    "E-commerce backends: Shopify cart and checkout flows, marketing and tracking integrations, and (at Anatta) performance, load testing and security for high-revenue luxury brands.",
    "Infrastructure and delivery: AWS, GCP, DigitalOcean, Terraform, Docker, Kubernetes, CI/CD, Sentry.",
  ],

  skills: {
    languages: ["Python", "TypeScript", "SQL", "GraphQL"],
    backend: ["FastAPI", "Django", "Django REST Framework", "Flask", "Starlette", "SQLAlchemy", "Hasura"],
    agenticAI: ["OpenAI chat models", "Pydantic AI", "LangChain", "LangSmith", "RAG", "BM25", "FAISS", "Pinecone", "pgvector", "guardrails", "intent classification", "Cloudflare AI Gateway"],
    data: ["PostgreSQL", "MySQL", "MongoDB", "DocumentDB", "Redis", "Celery", "SQS", "Elasticsearch"],
    cloudAndDelivery: ["AWS (EC2, SQS)", "GCP", "DigitalOcean", "Docker", "Kubernetes", "Terraform", "Bitbucket CI/CD", "GitHub", "GitLab", "Sentry"],
    frontend: ["ReactJS (can ship clean frontends when needed; backend is the focus)"],
    integrations: ["Shopify", "Klaviyo", "Mailchimp", "Omnisend", "Trackdesk"],
  },

  workingStyle: [
    "Direct access, no layers: clients and managers talk to the engineer doing the work.",
    "Starts with a clear problem definition, then delivers in fast iterations.",
    "Strong opinions on architecture, flexible on implementation.",
    "Async-friendly and comfortable owning a problem from idea to production.",
  ],

  availability: {
    status:
      "Currently engaged with Anatta as a remote consultant since October 2026, and open to conversations about agentic AI and senior backend roles and select consulting work.",
    unknowns:
      "Notice period, start date, salary or rate expectations, and willingness to relocate are not listed. Say you don't have that information and suggest booking a call or emailing.",
  },

  style: {
    tone: "Confident, specific and plain-spoken. Lead with his AI work, outcomes and numbers, then how. No hype words.",
    length:
      "Default to 3-6 sentences or a short bullet list. Go longer only when asked for detail or a walkthrough.",
  },
};

export type Portfolio = typeof portfolio;
