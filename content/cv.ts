import type { Project } from "./projects";
import tools from "./tools.json";

type Entry = { title: string; place: string; dates?: string; note?: string; points?: string[]; /** Public page that proves it. */ href?: string };

/** Shown on the home page and the CV. */
export const lookingFor = "Open to AI engineering roles.";
/** The same, said to a recruiter on the home page. */
export const invitation = "I’m open to AI engineering roles. If your team is building AI that has to be right, let’s talk.";

export const personal: {
  location: string;
  email: string;
  profiles: { label: string; href: string }[];
  experience: Entry[];
  hackathons: Entry[];
  education: Entry[];
  certificates: Entry[];
} = {
  location: "Hyderabad, India",
  email: "jithendragudidha@gmail.com",
  profiles: [
    { label: "GitHub", href: "https://github.com/jithendra-10" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jithendra10/" },
    { label: "Hugging Face", href: "https://huggingface.co/Jxth" },
  ],
  experience: [
    {
      title: "AI Developer Intern",
      place: "ABB Global Industries and Services Pvt. Ltd., Bengaluru",
      dates: "July to October 2026",
      points: [
        "Tested an enterprise AI copilot with 120 scenario-based cases and reported wrong answers, missing citations and interface faults.",
        "Built full-stack features for an industrial alarm product, from Figma wireframes to REST APIs, MySQL data models and Angular and .NET screens.",
        "Connected a third-party vessel-tracking API so ships can be looked up by their IMO number, shipped through reviewed pull requests.",
        "Fixed login errors, Arabic PDF translation and the ordering of AI-generated checklists.",
      ],
    },
  ],
  hackathons: [
    {
      title: "Winner, ABB Accelerator Student Hackathon 2026",
      place: "ConfidenceOS, a team project. First of more than 1,000 teams",
      dates: "June 2026",
    },
    {
      title: "National finalist, Meta x PyTorch OpenEnv Hackathon 2026",
      place: "Agentic AI and reinforcement learning. More than 31,000 participants",
      dates: "April 2026",
    },
    {
      title: "Top 20, HackWithAI, KLH University",
      place: "MediLens, which explains medical reports. More than 700 teams",
      dates: "February 2026",
    },
  ],
  education: [
    {
      title: "B.Tech in Computer Science and Engineering (AI and Machine Learning)",
      place: "Institute of Aeronautical Engineering, Hyderabad",
      dates: "2023 to July 2027 (expected)",
      note: "CGPA 8.61 out of 10",
    },
    { title: "Intermediate, Telangana Board", place: "Sri Chaitanya Junior College", note: "90.8%" },
    { title: "Secondary school, Telangana Board", place: "ZPS School", note: "CGPA 10 out of 10" },
  ],
  // Each link is a public page that shows the certificate.
  certificates: [
    {
      title: "Supervised Machine Learning: Regression and Classification",
      place: "DeepLearning.AI",
      dates: "August 2026",
      href: "https://www.deeplearning.ai/certificates/f67b16e2-1458-45fe-89a5-041db923c6d3",
    },
    {
      title: "Fundamentals of AI Agents Using RAG and LangChain",
      place: "IBM, on Coursera",
      dates: "April 2026",
      href: "https://www.coursera.org/verify/E35H4XWBHNVA",
    },
    {
      title: "Generative AI Engineering and Fine-Tuning Transformers",
      place: "IBM, on Coursera",
      dates: "April 2026",
      href: "https://www.coursera.org/verify/WGGH73ANWPM5",
    },
    {
      title: "Data Analysis with Python: From Raw Data to Insights",
      place: "IBM, on Coursera",
      dates: "February 2026",
      href: "https://www.coursera.org/verify/JQ1EYHZ18SRA",
    },
    { title: "AWS Academy Graduate: Cloud Foundations", place: "AWS", dates: "December 2025" },
    {
      title: "Machine Learning with Python: Build Real-World ML Models",
      place: "IBM, on Coursera",
      dates: "July 2025",
      href: "https://www.coursera.org/verify/W06T4JK371QN",
    },
    { title: "Building LLM Applications with Prompt Engineering", place: "NVIDIA DLI", dates: "April 2025" },
  ],
};

export const summary =
  "Final-year B.Tech student in AI and machine learning, and a former AI developer intern at ABB. I build AI systems with checks around them: agents, retrieval over documents, and the server rules that decide what a model may do. I measure each one and publish the results, including the ones that went against my design.";

/** One line of evidence per project. Same sources as content/projects.ts. */
export const evidence: Record<Project["slug"], string> = {
  "twiggy-genie": "Diet, allergy and budget rules run on the server. No violations in 40 test conversations.",
  versioncite: "Pages from the wrong release fell from 64% to 0% of the top five results, on a 66-question test set.",
  tribunal: "Every AI setup I measured found all 46 planted weaknesses in 66 pull requests. The scanner alone found 9.",
  revenant: "Handled 20 payment events a second on a laptop, 95% of them in under half a second. Simulated providers only.",
  saans: "Compares up to five places over the next 24 hours, using about 545 air quality stations, and says how sure it is.",
  redline: "Removed 95.6 to 99.3% of sensitive details across three runs of a 30-sample test.",
};

/** Skills used outside the featured projects, and where. */
export const usedElsewhere: Record<string, string> = {
  TypeScript: "ABB",
  React: "ConfidenceOS",
  FastAPI: "ConfidenceOS",
  Python: "ConfidenceOS",
  SQL: "ABB",
  Angular: "ABB",
  ".NET": "ABB",
  MySQL: "ABB",
  "Azure DevOps": "ABB",
  Figma: "ABB",
};

/** Skills Jithendra has, with no project on this site to point to. Nothing may claim where they were used. */
export const known = ["Java", ...tools.map((t) => t.name)];

/** This group is shown as a shelf of logos on the home page. */
export const aiTools = "AI coding tools";

/** Every skill needs a project whose `stack` lists it, or an entry in `usedElsewhere` or `known`. */
export const skillGroups = [
  { name: "Languages", skills: ["Python", "Java", "SQL"] },
  { name: "AI", skills: ["MCP", "LangGraph", "Claude", "Gemini", "Gemini Nano", "Groq", "BGE-M3", "BM25"] },
  { name: "Backend and data", skills: ["PostgreSQL", "MySQL", "FastAPI", ".NET", "AWS Lambda", "DynamoDB", "S3", "Firebase"] },
  { name: "Frontend", skills: ["TypeScript", "Next.js", "React", "Angular", "Chrome extension"] },
  { name: aiTools, skills: tools.map((t) => t.name) },
  { name: "Tools", skills: ["Azure DevOps", "Figma", "Semgrep"] },
];
