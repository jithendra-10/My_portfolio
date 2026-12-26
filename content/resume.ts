import { otherWork, projects } from "./projects";

/** Text used only by the one-page resume. Everything else on it comes from cv.ts, so the two always agree. */
/** Most digits are hidden on purpose: anyone can open this page. Never put the full number in this repo. */
export const hiddenPhone = "+91 93XXXXXX60";

export const resumeSummary =
  "Final-year AI student and former AI developer intern at ABB. I build LLM systems (retrieval with citations, agents, browser automation) and measure each one on its own benchmark.";

export const internshipStack = "Angular, TypeScript, .NET (C#), MySQL, React, REST APIs, Playwright, Docker, Azure DevOps";

const github = (name: string) =>
  projects.find((p) => p.name === name)?.links.find((l) => l.label === "View code")?.href ?? otherWork.find((o) => o.name === name)!.href;

/** Every number is in the project's public README or docs/results.md. */
export const resumeProjects = [
  {
    name: "VersionCite",
    what: "Version-Aware RAG Assistant",
    stack: "Python, PostgreSQL (pgvector), BGE-M3, BM25, FastAPI, Claude API, MCP",
    points: [
      "Raised Recall@5 from 0.782 to 0.929 and nDCG@5 from 0.710 to 0.850 by fusing dense and BM25 search (RRF) and adding a cross-encoder reranker.",
      "Cut wrong-release pages in the top five from 64% to 0% across four Kubernetes releases (27,099 chunks).",
    ],
  },
  {
    name: "Tribunal",
    what: "LLM Security Code Review",
    stack: "Python, LangGraph, Claude API, MCP, PostgreSQL, Semgrep, OpenTelemetry",
    points: [
      "Found all 46 planted weaknesses at 67.6% precision on my own 66-PR benchmark. Semgrep alone found 9.",
      "Showed that one agent beat every multi-agent design on precision, at 3.5 to 6.4 times lower cost.",
    ],
  },
  {
    name: "Self-Healing Store Agent",
    what: "Browser Automation",
    stack: "TypeScript, Node.js, Stagehand, Claude API, Zod, Vitest",
    points: [
      "Cut model calls on 10 tasks from 59 to 8, and median time per task from 6.2 s to 1.5 s, by replaying saved actions.",
      "Cut successful prompt injections from 7 of 7 to 0 of 7, tested with a stand-in model that always obeys.",
    ],
  },
  {
    name: "Twiggy Genie",
    what: "Safe Food Ordering over MCP",
    stack: "Next.js, TypeScript, MCP, Gemini, Groq",
    points: [
      "Enforced diet, allergy and budget rules on the server: no violations in 40 test conversations.",
      "Completed 36 of 40 test tasks correctly, checked by reading each transcript.",
    ],
  },
].map((p) => ({ ...p, href: github(p.name), date: "December 2026" }));

export const resumeSkills = [
  ["Languages", "Python, Java, SQL"],
  ["LLMs and agents", "RAG, multi-agent systems (LangGraph), Model Context Protocol (MCP), Claude API, LLM evaluation, LLM-as-a-judge, prompt-injection defence"],
  ["Retrieval", "BGE-M3 embeddings, BM25, hybrid search (RRF), cross-encoder reranking, pgvector"],
  ["Backend and web", "FastAPI, Node.js, REST APIs, .NET, PostgreSQL, MySQL, TypeScript, React, Next.js, Angular"],
  ["Testing and delivery", "pytest, Vitest, GitHub Actions, Docker, OpenTelemetry, Git"],
] as const;

/** The certificates that matter most for AI roles. The page lists them all. */
export const resumeCertificates = ["Supervised Machine Learning", "Fundamentals of AI Agents", "AWS Academy Graduate", "Building LLM Applications"];
