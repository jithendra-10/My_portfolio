import { lookingFor, personal, skillGroups, summary } from "@/content/cv";
import { notes } from "@/content/notes";
import { otherWork, projects } from "@/content/projects";
import { RESUME_FILE, siteUrl } from "./site";

const link = (label: string, href: string, note?: string) => `- [${label}](${new URL(href, siteUrl).href})${note ? `: ${note}` : ""}`;

const intro = [`# Jithendra Gudidha`, `> ${summary}`, `${lookingFor} Based in ${personal.location}. Email: ${personal.email}`];

/** A short map of the site for AI agents, in the llmstxt.org format. */
export const llmsShort = () =>
  [
    ...intro,
    "## Projects",
    projects.map((p) => link(p.name, `/work/${p.slug}`, `${p.summary} ${p.credit}.`)).join("\n"),
    "## Notes",
    notes.map((n) => link(n.title, `/notes/${n.slug}`, n.summary)).join("\n"),
    "## About Jithendra",
    [
      link("Resume", "/resume", "experience, hackathons, education, certificates and skills"),
      link("One-page resume as a PDF", RESUME_FILE),
      link("All work", "/work", "every project with its status and who built it"),
      ...personal.profiles.map((p) => link(p.label, p.href)),
    ].join("\n"),
    "## Optional",
    link("Everything in one file", "/llms-full.txt", "the full text of every project and the resume"),
  ].join("\n\n") + "\n";

type Entry = (typeof personal.experience)[number];
const entries = (title: string, list: Entry[]) => [
  `## ${title}`,
  list.map((e) => [`- ${e.title}. ${[e.place, e.dates, e.note, e.href].filter(Boolean).join(". ")}`, ...(e.points ?? []).map((t) => `  - ${t}`)].join("\n")).join("\n"),
];

/** The same facts as the pages, as plain text. */
export const llmsFull = () =>
  [
    ...intro,
    ...entries("Experience", personal.experience),
    ...entries("Hackathons", personal.hackathons),
    ...entries("Education", personal.education),
    ...entries("Certificates", personal.certificates),
    "## Skills",
    skillGroups.map((g) => `- ${g.name}: ${g.skills.join(", ")}`).join("\n"),
    ...projects.flatMap((p) => [
      `## Project: ${p.name}`,
      `${p.summary} ${p.check}`,
      [`- Page: ${siteUrl}/work/${p.slug}`, `- Status: ${p.status}, ${p.date}`, `- Who built it: ${p.credit}`, `- Built with: ${p.stack.join(", ")}`, ...p.links.map((l) => link(l.label, l.href))].join("\n"),
      "### The problem",
      ...p.problem,
      "### How it works",
      p.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`).join("\n"),
      `### Decision: ${p.decision.title}`,
      ...p.decision.text,
      "### Proof",
      p.proof.map((x) => `- ${x.value} ${x.label} ([${x.source}](${new URL(x.href, siteUrl).href}))`).join("\n"),
      "### Limits",
      p.limits.map((t) => `- ${t}`).join("\n"),
    ]),
    ...notes.flatMap((n) => [
      `## Note: ${n.title}`,
      `${n.date}. ${n.summary}`,
      ...n.parts.flatMap((p) => [...(p.title ? [`### ${p.title}`] : []), ...p.text]),
      n.sources.map((s) => link(s.label, s.href)).join("\n"),
    ]),
    "## Other work",
    otherWork.map((o) => link(o.name, o.href, `${o.text} ${o.date}.${o.proof ? ` ${o.proof.text}` : ""}`)).join("\n"),
  ].join("\n\n") + "\n";
