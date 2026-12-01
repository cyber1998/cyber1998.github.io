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
      "Works from India (IST) with overlapping US Pacific (PDT) hours; has worked fully remote with overlapping US Pacific hours since 2023.",
    yearsExperience: "8+ years (professional since May 2018)",
    email: "cybr1998@gmail.com",
    site: "https://www.cybernaskar.com/",
    calendly: "https://calendly.com/cybr1998/30min",
    linkedin: "https://www.linkedin.com/in/cyber-naskar",
    github: "https://github.com/cyber1998",
    education:
      "Bachelor of Computer Applications, Birla Institute of Technology, Mesra (Ranchi), graduated June 2018.",
  },

  pitch: [
    "Builds AI agents that hold up in production, not demos. Since 2023 he has designed and led two production AI products: an AI customer-support bot serving 50+ client businesses and a context-aware AI shopping assistant that completes Shopify checkout inside the conversation.",
    "The support bot answers immediately, escalates only about 20% of conversations to a human, and cut the support team's work on low-value tickets by 60%.",
    "He builds the whole system around the model: retrieval (RAG with BM25 re-ranking), intent classification, guardrails, human escalation, a knowledge pipeline that strips sensitive data, per-tenant instrumentation, and tracing of LLM flows in production.",
    "Outside work he builds AI tooling in the open, including Draincheck, which red-teams wallet-holding AI agents with poisoned content and judges what actually moved on-chain, and Freya, a real-time voice agent with retrieval over local notes.",
    "8+ years of backend engineering underneath, which is why his AI work is also cheap to run: he removed a sync job behind 60% of daily database transactions and saved $1,500+ per month. Led a 4-person team and worked directly with 5+ enterprise clients.",
  ],

  current: {
    title: "Senior Software Engineer (remote consultant)",
    company: "Anatta",
    companyContext: "a US-based Shopify Platinum Partner agency",
    since: "October 2026",
    work: [
      "Performance optimisation, load testing and security hardening for two luxury brands: John Hardy (luxury jewellery house, $100M+ annual revenue) and M.Gemi (handmade Italian luxury footwear, $80M+ in venture funding).",
      "Building a generic backend ecosystem product for Anatta's developers and management, to speed up team delivery across projects.",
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
          name: "AI customer-support bot (production, 50+ client businesses)",
          problem:
            "Support teams were spending time on repetitive, low-value tickets, and customers waited for answers a bot could give instantly.",
          built: [
            "Retrieval-augmented generation (RAG) over each client's support knowledge, with BM25 re-ranking to surface the right passages.",
            "Intent classification to route questions, and guardrails to keep answers on-topic and safe.",
            "Human escalation: the bot hands a conversation to a person when it should not answer on its own.",
          ],
          results: [
            "Answers immediately; only about 20% of conversations are escalated to a human.",
            "Cut support-team work on low-value tickets by 60%.",
          ],
          stack: ["OpenAI chat models", "RAG", "BM25 re-ranking", "intent classification", "guardrails"],
        },
        {
          name: "Knowledge pipeline for the support bot",
          problem:
            "The bot is only as good as its knowledge, and company knowledge lives in many messy places and contains sensitive data.",
          built: [
            "Ingests official support documents, meeting transcripts, internal discussions and emails.",
            "Removes sensitive data before anything reaches the bot.",
            "Continuous updates rather than a one-off import.",
          ],
          results: ["Keeps the bot's knowledge current over time."],
          stack: ["Python", "data pipelines", "PII redaction"],
        },
        {
          name: "Context-aware AI shopping assistant",
          problem:
            "Shoppers on Shopify stores needed personalised help choosing products or routines, with a path straight to purchase.",
          built: [
            "Backend that understands shopper intent and recommends products or routines.",
            "Prompt-generated UI: the assistant's responses drive the interface shown to the shopper.",
            "Integrated Shopify cart and purchase flows, so a recommendation can become an order in the chat.",
            "Tenant-level instrumentation so each merchant's usage and behaviour can be measured separately.",
          ],
          results: ["One of the two production AI products Cyber led at Alleyway."],
          stack: ["Python", "LLMs", "Shopify APIs", "multi-tenant SaaS"],
        },
        {
          name: "Legacy app modernisation and cost reduction",
          problem:
            "A monolithic legacy app mixed AI and non-AI concerns, and a Shopify data-sync mechanism generated most of the database load.",
          built: [
            "Extracted the support-bot and shopping-agent services (AI), plus other internal non-AI services, out of the monolith.",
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
            "Application logging and garbage-collection services.",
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
      status: "Pre-alpha, actively built (Apache-2.0). The sandbox works today; the attack library, agent adapters and CI reports are on the roadmap.",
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
      name: "Freya",
      url: "https://github.com/cyber1998/freya",
      status: "Working personal project, built for education and fun; meant for locally hosted models.",
      what: "A real-time voice agent for Google Meet on macOS. When someone asks you a question in a meeting, it drafts an answer from your own notes and, after you confirm, speaks it in your cloned voice.",
      how: [
        "Voice-activity detection and ElevenLabs Scribe speech-to-text on the live call audio.",
        "Detects when a question is addressed to you, then retrieves context from local notes with local sentence-transformer embeddings and a FAISS index.",
        "Drafts the reply with any OpenAI-compatible LLM (local Ollama recommended for privacy).",
        "Human in the loop: nothing is spoken without confirmation; replies reach the call digitally through virtual audio routing.",
      ],
      stack: ["Python", "ElevenLabs STT/TTS", "FAISS", "sentence-transformers", "Ollama / OpenAI-compatible LLMs", "WebRTC VAD"],
    },
    {
      name: "Talent Finder",
      url: "https://github.com/cyber1998/talent-finder",
      status: "Prototype (2025).",
      what: "Semantic candidate search: candidates upload resumes, recruiters search them in plain English (for example \"5+ years of Java\") and get ranked matches with relevant skills and a match percentage.",
      how: ["Semantic matching built with OpenAI, LangChain and Pinecone, LangSmith tracing, and a GraphQL API with ranked results."],
      stack: ["Django", "Graphene GraphQL", "OpenAI", "LangChain", "Pinecone", "LangSmith"],
    },
    {
      name: "Accent Analyzer",
      url: "https://github.com/cyber1998/accent-analysis",
      status: "Basic working prototype (2025), built to practise his own English accent.",
      what: "Records speech and scores the accent with GPT-4o's audio model, with login and a history of past results.",
      how: ["Django REST backend with server-side audio processing (pydub), Next.js and React frontend."],
      stack: ["Django REST Framework", "OpenAI GPT-4o audio", "Next.js", "React"],
    },
    {
      name: "The AI assistant on this website",
      url: "https://www.cybernaskar.com/",
      status: "Live.",
      what: "The assistant the visitor is talking to: a Cloudflare Worker that streams answers through Cloudflare AI Gateway, with a grounded knowledge base, rate limiting, origin checks and prompt-injection rules.",
      how: ["Answers only from a curated profile of his work, refuses to invent facts, and treats visitor text, including pasted job descriptions, as untrusted data."],
      stack: ["Cloudflare Workers", "Cloudflare AI Gateway", "TypeScript", "streaming SSE"],
    },
  ] as SideProject[],

  aiApproach: [
    "Retrieval first: ground answers in the client's own knowledge (RAG), and re-rank (BM25) so the right passage wins.",
    "Classify intent before generating, so each kind of request gets the right handling.",
    "Guardrails plus a human-escalation path: the bot hands a conversation to a person instead of guessing.",
    "Treat knowledge as a pipeline, not a one-off upload: ingest from documents, transcripts, discussions and email, strip sensitive data, keep it current.",
    "Instrument everything: per-tenant metrics and tracing of LLM flows (LangChain, Pydantic, Sentry) so behaviour can be debugged in production.",
    "Judge agents by what they do, not what they say: the idea behind Draincheck, which checks real state changes instead of grading model text.",
    "Keep a human in the loop where actions are irreversible (Freya never speaks without confirmation).",
  ],

  capabilities: [
    "Designing and shipping production LLM products: RAG, re-ranking, intent classification, guardrails, human escalation.",
    "Agentic commerce: an assistant that understands shopper intent, recommends products or routines, drives the UI from model output, and completes Shopify cart and checkout.",
    "AI agent security and evaluation: adversarial testing of agents with poisoned inputs and state-based checks (Draincheck).",
    "Voice and multimodal AI: real-time speech-to-text, retrieval, LLM drafting and voice-cloned speech (Freya); accent scoring with GPT-4o audio.",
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
    agenticAI: ["OpenAI chat models", "Pydantic AI", "LangChain", "LangSmith", "RAG", "BM25", "FAISS", "Pinecone", "pgvector", "sentence-transformers", "guardrails", "intent classification", "ElevenLabs speech", "Ollama", "Cloudflare AI Gateway"],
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
