import type { projects } from "./projects";

type Note = {
  slug: string;
  /** The project it is about. Its page takes that project's colours. */
  project: (typeof projects)[number]["slug"];
  title: string;
  summary: string;
  date: string;
  parts: { title?: string; text: string[] }[];
  sources: { label: string; href: string }[];
};

const gh = (path: string) => `https://github.com/jithendra-10/${path}`;

/** Short notes. Every number comes from the linked results, which are public. */
export const notes: Note[] = [
  {
    slug: "a-perfect-score-that-was-wrong",
    project: "twiggy-genie",
    title: "My AI scored 40 out of 40. Then I read the conversations.",
    summary: "A perfect test score hid real mistakes, and what I changed after finding them.",
    date: "2026-12-28",
    parts: [
      {
        text: [
          "Twiggy Genie is an assistant that orders food. I test it with 40 conversations: a scripted customer asks for something, picks an option and says yes or no. Then a program checks the cart and the orders.",
          "In one full run, all 40 passed. I read the transcripts anyway, and some of them were wrong.",
        ],
      },
      {
        title: "What the score missed",
        text: [
          "The customer would say “the first option, please”, and sometimes the assistant added a different dish from the one it had listed first. Once it offered a dish for ₹456 and added one for ₹572 from another restaurant.",
          "The preview always showed the real dish and price before the customer said yes, so no safety rule was broken. But the customer did not get what they picked, and my checker had nothing to say about it. With today’s checks, that perfect run scores 36 out of 40.",
        ],
      },
      {
        title: "What I changed",
        text: [
          "I added a check that compares what was offered with what went into the cart, and another that every offer is a real dish at its real price.",
          "Then the fix broke something else: a biryani “for two” was ordered as one portion, and the checker passed that too. So now there is a check for quantity.",
          "The latest full run scored 37 out of 40. I read it again, found one more wrong pick, and I report it as 36.",
        ],
      },
      {
        title: "What I took from it",
        text: ["A test score only covers the mistakes you thought of. Reading what the AI actually said is how I find the next check to write."],
      },
    ],
    sources: [{ label: "Every run and its failures", href: gh("Twiggy-Genie#eval-results") }],
  },
  {
    slug: "right-answer-wrong-version",
    project: "versioncite",
    title: "64% of my search results came from the wrong version",
    summary: "Why I fixed the search before trying a bigger model.",
    date: "2026-12-28",
    parts: [
      {
        text: [
          "VersionCite answers questions about technical documents. I loaded four releases of the Kubernetes docs, 1.33 to 1.36, and asked 58 questions that the docs can answer.",
          "Most pages barely change between releases. So a normal search found the right page, but often from the wrong release: 64% of the top five results were from a version nobody had asked about.",
        ],
      },
      {
        title: "Why that is dangerous",
        text: ["The wrong page looks right. It has the same title and nearly the same words, but a feature that is finished in one release can still be a test version in another. An AI reading it would give a confident wrong answer, with a source."],
      },
      {
        title: "The fix was not a better model",
        text: [
          "The release is now settled first, from the question itself or else the newest one, and the search looks only inside that release. Wrong-version results went from 64% to 0%.",
          "Finding the needed pages went from 0.624 to 0.859, the same score as when I told it the right release by hand. If a release is not in the index, the AI model is never called at all.",
        ],
      },
      {
        title: "What is still open",
        text: ["My test questions either name the release as a number or mean the newest one. Someone who writes “the previous release” is not covered yet, so I can’t say that part is solved."],
      },
    ],
    sources: [{ label: "The full results", href: gh("versioncite/blob/HEAD/docs/results.md#multiple-releases-m3") }],
  },
  {
    slug: "one-agent-beat-my-team-of-agents",
    project: "tribunal",
    title: "One AI agent beat my team of agents",
    summary: "I built a system with several AI reviewers. My own test said one was enough.",
    date: "2026-12-28",
    parts: [
      {
        text: [
          "Tribunal looks for security problems in code changes. I designed it like a review team: a planner, four specialists and a judge who rejects weak findings.",
          "Then I measured it on 66 code changes with 46 weaknesses planted in them, and compared it with a single AI reviewer.",
        ],
      },
      {
        title: "The result",
        text: [
          "Every AI setup found all 46 weaknesses. The difference was in false alarms. For the single agent, 67.6% of its reports were real. For my best team, it was 55.4%.",
          "The single agent was also cheaper: about 4 cents for the whole test, against 20 cents for that team.",
        ],
      },
      {
        title: "Why more agents did worse",
        text: [
          "One reviewer already found everything, so the only thing extra reviewers could add was false alarms. Each specialist looked harder at its own area and reported more.",
          "The judge did help. After the planner, it rejected 13 findings, and all 13 were false alarms. It was not enough to catch up.",
        ],
      },
      {
        title: "What I took from it",
        text: [
          "I would start with one agent and a good test, and add a second only when the test shows it helps.",
          "This was one small model on planted weaknesses. A stronger model or harder code may change the answer, and I have not measured that yet.",
        ],
      },
    ],
    sources: [{ label: "The results table", href: gh("tribunal#results") }],
  },
];

export const noteDate = (date: string) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
