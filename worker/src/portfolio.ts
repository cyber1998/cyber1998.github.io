// Everything the assistant knows about Cyber. It may only state what is here.
// Sources: Cyber's resume (Aug 2026) and the current role listed on the site.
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

export const portfolio = {
  profile: {
    name: "Cyber Naskar",
    headline: "Senior Backend Engineer | Agentic AI",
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
    "Backend engineer with 8+ years building production services, and since 2023 production agentic AI products: an AI support bot serving 50+ client businesses and a context-aware shopping assistant with Shopify checkout.",
    "Owns system design and delivery end to end and works directly with clients: led a 4-person team and supported 5+ enterprise clients directly at Alleyway Capital.",
    "Cares about cost and reliability as much as features: removed a sync job behind 60% of daily database transactions (allowing a database downgrade from XL to L tier) and saved $1,500+ per month through SQL and codebase work.",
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
          stack: ["OpenAI chat models", "RAG", "BM25", "FAISS", "LangChain", "Pydantic AI"],
        },
        {
          name: "Knowledge pipeline for the support bot",
          problem:
            "The bot is only as good as its knowledge, and company knowledge lives in many messy places and contains sensitive data.",
          built: [
            "Ingests official support documents, meeting transcripts, internal discussions and emails.",
            "Removes sensitive data before anything reaches the bot.",
            "Keeps the bot's knowledge updating over time instead of being a one-off import.",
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
          results: ["Running in production for merchants as one of the two AI products Cyber led."],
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

  capabilities: [
    "Designing and shipping production LLM products: RAG, re-ranking, intent classification, guardrails, human escalation.",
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
    agenticAI: ["OpenAI chat models", "Pydantic AI", "LangChain", "RAG", "BM25", "FAISS", "guardrails", "intent classification"],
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
      "Currently engaged with Anatta as a remote consultant since October 2026, and open to conversations about senior backend or agentic-AI roles and select consulting work.",
    unknowns:
      "Notice period, start date, salary or rate expectations, and willingness to relocate are not listed. Say you don't have that information and suggest booking a call or emailing.",
  },

  style: {
    tone: "Confident, specific and plain-spoken. Lead with outcomes and numbers, then how. No hype words.",
    length:
      "Default to 3-6 sentences or a short bullet list. Go longer only when asked for detail or a walkthrough.",
  },
};

export type Portfolio = typeof portfolio;
