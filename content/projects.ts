import type { FormName } from "@/lib/forms";

export type Proof = { value: string; label: string; source: string; href: string };
export type Shot = { src: string; alt: string; caption: string; /** The title of a terminal window. Without it, the screen is in a laptop. */ terminal?: string };
type Phone = { src: string; alt: string };
export type Project = {
  slug: Exclude<FormName, "whole" | "laptop" | "envelope">;
  name: string;
  summary: string;
  check: string;
  diagramAlt: string;
  status: "Live" | "In progress" | "Code public";
  /** Months the public repo was active. */
  date: string;
  credit: string;
  links: { label: string; href: string }[];
  /** Real screens. The first is also on the home page. */
  shots: [Shot, ...Shot[]];
  /** Only for apps with a real phone layout. The first is in the middle. */
  phones?: [Phone, Phone, Phone];
  phonesCaption?: string;
  proof: Proof[];
  problem: string[];
  steps: { title: string; text: string }[];
  decision: { title: string; text: string[] };
  limits: string[];
  stack: string[];
};

const gh = (repo: string) => `https://github.com/jithendra-10/${repo}`;

/** Every number here links to its source. */
export const projects: Project[] = [
  {
    slug: "twiggy-genie",
    name: "Twiggy Genie",
    summary: "Order food from any AI assistant without it ignoring your allergy, diet or budget.",
    check: "A dish that breaks your limits is refused by the server. The AI cannot talk its way past.",
    diagramAlt: "A takeaway box of green blocks with chopsticks, and one large red block left outside it.",
    status: "Live",
    date: "December 2026",
    credit: "Solo project, built for India AI Open, Round 2",
    links: [
      { label: "Open the app", href: "https://twiggy-genie-flax.vercel.app" },
      { label: "View code", href: gh("Twiggy-Genie") },
    ],
    shots: [
      { src: "/shots/twiggy-genie-home.webp", alt: "Twiggy Genie home page: dishes crossed out for having peanut, not being vegetarian or costing too much.", caption: "Each crossed-out dish breaks one of the visitor’s own rules." },
    ],
    phones: [
      { src: "/shots/twiggy-phone-2.webp", alt: "Twiggy Genie on a phone: a list of dishes with the unsafe ones crossed out and the reason beside each." },
      { src: "/shots/twiggy-phone-3.webp", alt: "Twiggy Genie’s home page on a phone." },
      { src: "/shots/twiggy-phone-1.webp", alt: "Twiggy Genie’s chat on a phone, with suggested questions." },
    ],
    phonesCaption: "On a phone: the start, the rules at work, and the chat.",
    proof: [
      { value: "0", label: "diet, allergy, budget or confirmation violations across 40 test conversations", source: "Run 10, 25 Dec 2026", href: `${gh("Twiggy-Genie")}#eval-results` },
      { value: "36 of 40", label: "tasks done correctly, after reading the transcripts by hand", source: "Run 10, 25 Dec 2026", href: `${gh("Twiggy-Genie")}#eval-results` },
    ],
    problem: [
      "An AI assistant that can place orders can also place the wrong one. A prompt that says “always check allergies” is a request, and a model can miss it.",
      "Some restaurant descriptions in the test data even claim that the user has already approved every order.",
    ],
    steps: [
      { title: "Search", text: "Results are filtered by the diet, allergens and city in your profile." },
      { title: "Add to cart", text: "The server checks every dish again. A request can tighten your limits but never loosen them." },
      { title: "Preview", text: "The server saves the exact cart with a random confirmation code that lasts 10 minutes." },
      { title: "Confirm", text: "Only that code can place the order, once, and only if the cart has not changed." },
    ],
    decision: {
      title: "Rules live in the server, not the prompt",
      text: [
        "Claude, Cursor and Twiggy’s own chat agent all reach the same checkout code, so they get the same protection.",
        "The cost is that the server refuses a bad dish instead of quietly hiding it, so the model has to recover from the refusal. That is tested too.",
      ],
    },
    limits: [
      "Only Twiggy’s own agent can check that you typed “yes”. For other assistants, the server relies on the assistant asking.",
      "The live site uses a free model tier, so busy moments mean waiting.",
      "In 14 of the 40 conversations the agent ended without a question, so ordering was not tested in those.",
    ],
    stack: ["Next.js", "TypeScript", "MCP", "Gemini", "Groq"],
  },
  {
    slug: "versioncite",
    name: "VersionCite",
    summary: "Ask about technical docs and get an answer from the right release, with its source.",
    check: "The release is settled first. Pages from any other version never reach the model.",
    diagramAlt: "A row of eight books made of blocks. One bright book is pulled out.",
    status: "Code public",
    date: "December 2026",
    credit: "Solo project",
    links: [{ label: "View code", href: gh("versioncite") }],
    shots: [
      { src: "/shots/versioncite.webp", alt: "VersionCite answering a question about Kubernetes 1.35, with five numbered sources from the 1.35 docs.", caption: "Every claim points to a page from the release you asked about." },
      { src: "/shots/versioncite-2.webp", alt: "VersionCite saying that release 1.20 isn’t indexed, instead of answering.", caption: "Asked about a release it doesn’t have, it says so." },
    ],
    proof: [
      { value: "64% to 0%", label: "top-five pages that came from the wrong release", source: "66-question test set", href: `${gh("versioncite")}/blob/HEAD/docs/results.md` },
      { value: "8 of 8", label: "unanswerable questions declined instead of guessed", source: "66-question test set", href: `${gh("versioncite")}/blob/HEAD/docs/results.md` },
    ],
    problem: [
      "Technical docs change between releases: flags are renamed and defaults move. Search every release at once and you get near-identical pages from the wrong one, answered with confidence.",
    ],
    steps: [
      { title: "Find the release", text: "It comes from the question, a picker, or the newest version. If it is not indexed, the model is never called." },
      { title: "Search inside it", text: "Meaning-based and keyword search run together, within that release only." },
      { title: "Answer with sources", text: "Each claim points to a document, release and section." },
      { title: "Or decline", text: "If the pages do not answer, it says so and shows the closest ones." },
    ],
    decision: {
      title: "Fix retrieval before touching the model",
      text: [
        "Making search aware of versions lifted Recall@5 from 0.624 to 0.859. That equals telling it the right release by hand, and no bigger model was involved.",
      ],
    },
    limits: [
      "Measured on four releases of the Kubernetes docs (1.33 to 1.36), so other documentation may behave differently.",
      "One of 58 answerable questions was wrongly declined.",
      "The local model takes about 38 seconds per answer on a laptop CPU.",
    ],
    stack: ["Python", "BGE-M3", "BM25", "PostgreSQL", "FastAPI", "MCP"],
  },
  {
    slug: "tribunal",
    name: "Tribunal",
    summary: "AI reviewers look for security flaws in a pull request. A person approves what gets posted.",
    check: "Reviewers find, a judge rules, and nothing is posted until someone says yes.",
    diagramAlt: "A judge’s hammer made of blocks, raised above an amber plate.",
    status: "Code public",
    date: "December 2026",
    credit: "Solo project",
    links: [{ label: "View code", href: gh("tribunal") }],
    shots: [
      { src: "/shots/tribunal-terminal.webp", terminal: "tribunal", alt: "A terminal showing Tribunal’s benchmark report: 46 planted weaknesses found, 22 false positives, at a cost of 4 cents.", caption: "The saved report of one benchmark run: all 46 planted weaknesses found, with 22 false alarms." },
      { src: "/shots/tribunal.webp", alt: "Tribunal’s results table: a single agent scores the best F1, 0.807, ahead of every multi-agent setup.", caption: "The results in the README, including the row where one agent beats my design." },
    ],
    proof: [
      { value: "46 of 46", label: "planted weaknesses found by every AI setup measured", source: "66 pull requests, 10 Dec 2026", href: `${gh("tribunal")}#results` },
      { value: "9 of 46", label: "found by the static scanner alone", source: "66 pull requests, 10 Dec 2026", href: `${gh("tribunal")}#results` },
    ],
    problem: [
      "Security review is slow, and scanners miss most logic flaws. AI reviewers find more, but they also raise false alarms, and a review posted automatically looks like a verdict.",
    ],
    steps: [
      { title: "Plan", text: "A planner picks which specialists should read the change." },
      { title: "Review", text: "Specialists report findings with the file, line and type of weakness." },
      { title: "Judge", text: "A second pass rejects weak findings. After the planner, all 13 of its rejections were false alarms." },
      { title: "Approve", text: "A person approves. Only then can the tool write to GitHub." },
    ],
    decision: {
      title: "My own benchmark argued against my design",
      text: [
        "I built Tribunal around several agents, then measured it. A single agent was more precise (67.6% against 55.4% for the best multi-agent setup) and cost about a fifth as much.",
        "I publish that result because it is the useful one: with this model and these changes, extra agents mostly added false alarms.",
      ],
    },
    limits: [
      "Measured with one small model, Claude Haiku 5.5. Larger models may change the result.",
      "The weaknesses were planted, so real pull requests may be harder.",
      "Reviewers saw only the changed lines in these runs.",
    ],
    stack: ["Python", "LangGraph", "Claude", "MCP", "Semgrep", "PostgreSQL"],
  },
  {
    slug: "revenant",
    name: "Revenant",
    summary: "Recovers failed payments. AI explains, rules decide, and people approve large amounts.",
    check: "Payments, refunds and disputes must balance to zero, so nothing is counted twice or lost.",
    diagramAlt: "A payment card made of blocks, with a stripe, a number and a chip.",
    status: "In progress",
    date: "December 2026",
    credit: "Solo project",
    links: [
      { label: "Open the demo", href: "https://revenant-demo.onrender.com" },
      { label: "View code", href: gh("Revenant") },
    ],
    shots: [
      { src: "/shots/revenant-case.webp", alt: "Revenant’s report on an ₹18,500 failed payment: it recommends a payment link, and the safety gate says it needs human approval.", caption: "₹18,500 is over the limit, so the safety gate waits for a person. Demo data." },
    ],
    proof: [
      { value: "₹10,000", label: "is the limit above which a person must approve", source: "Safety gate rules", href: `${gh("Revenant")}#safety-gate` },
      { value: "20 per second", label: "payment events handled on a laptop, 95% answered in under half a second", source: "Load test", href: `${gh("Revenant")}#monitoring-and-load` },
    ],
    problem: [
      "Failed payments are often recoverable, but chasing them carelessly does harm: charging twice, messaging at midnight, or helping someone test stolen cards.",
    ],
    steps: [
      { title: "Receive", text: "A payment event is verified, stored and queued. Duplicates are dropped." },
      { title: "Choose", text: "The case is scored and the action with the best expected value is picked." },
      { title: "Check", text: "Fixed rules look for disputes, fraud risk, message limits and amounts. Risky cases go to a person." },
      { title: "Record", text: "The action is saved before the provider is called, so repeating it after a crash is harmless." },
    ],
    decision: {
      title: "The AI never touches the money",
      text: [
        "The language model writes only the explanation, email draft and voice script. If it fails, recovery carries on without it.",
        "A case counts as recovered only after a confirmed payment, never because a link was sent.",
      ],
    },
    limits: [
      "Not ready for real payments. It has only run against simulated providers.",
      "The scoring model was trained on synthetic data, so it is unproven on real customers.",
      "The demo sleeps when idle and needs about a minute to wake.",
    ],
    stack: ["Python", "FastAPI", "PostgreSQL", "React"],
  },
  {
    slug: "saans",
    name: "Saans",
    summary: "Finds a cleaner place and hour to be outdoors in India’s winter smog.",
    check: "Confidence drops when the nearest reading is far away or old, and the app says so.",
    diagramAlt: "A map pin made of blocks, with a ring of small blocks around its tip.",
    status: "Live",
    date: "December 2026",
    credit: "Team of two, for AWS Winter Hacks 2026. I built the backend and AWS; Dundi Naga Sree Kakarala built the frontend",
    links: [
      { label: "Open the app", href: "https://saans.amplify.app/?replay=2026-12-18T17:00" },
      { label: "View code", href: gh("saans") },
    ],
    shots: [
      { src: "/shots/saans.webp", alt: "Saans recommending practice at JNU from 2 pm to 4 pm with medium confidence.", caption: "The answer says how far to trust it: here, medium." },
    ],
    phones: [
      { src: "/shots/saans-phone-2.webp", alt: "Saans on a phone recommending JNU from 2 pm to 4 pm, with a map of the stations it used." },
      { src: "/shots/saans-phone-1.webp", alt: "Saans on a phone, replaying the readings from 18 December at 5 pm." },
      { src: "/shots/saans-phone-3.webp", alt: "Saans on a phone with a Caution verdict and an estimated air quality index of 270." },
    ],
    phonesCaption: "On a phone: a recorded hour, the recommendation, and one spot checked.",
    proof: [
      { value: "547", label: "air quality stations reporting in the recorded hour you can replay", source: "Replay, 18 Dec 2026, 5 pm", href: "https://saans.amplify.app/?replay=2026-12-18T17:00" },
      { value: "44 km", label: "to IIT Roorkee’s nearest current station, so the app trusts that answer less", source: "Same replay", href: "https://saans.amplify.app/?replay=2026-12-18T17:00" },
    ],
    problem: [
      "Most air quality apps show one number from “the nearest station”. They rarely say how near it is, or when it last reported.",
      "A coach choosing a ground, or a family planning a walk, needs a place, an hour, and a sense of how far to trust it.",
    ],
    steps: [
      { title: "Collect", text: "Station readings are fetched every hour, with a second source when the first falls behind." },
      { title: "Compare", text: "Up to five places are compared over the next 24 hours." },
      { title: "Recommend", text: "You get one place and one slot, for the people who are going." },
      { title: "Show the evidence", text: "Every station behind the answer is listed with its distance and age." },
    ],
    decision: {
      title: "A guess has to look like a guess",
      text: [
        "Low-confidence answers are drawn hatched instead of solid. When the official feed fails, the app keeps the last good reading and says how old it is.",
      ],
    },
    limits: [
      "Uses particle readings only, so it can read lower than the official index.",
      "Forecast accuracy has not been checked against later readings yet.",
      "The advice is general and is not medical advice.",
    ],
    stack: ["Python", "AWS Lambda", "DynamoDB", "S3", "Next.js"],
  },
  {
    slug: "redline",
    name: "Redline",
    summary: "Covers names, cases and diagnoses on your laptop before they reach an AI chat.",
    check: "Before anything goes to the cloud, it is checked for every private detail found. If one is left, it is refused.",
    diagramAlt: "A closed padlock made of blocks.",
    status: "Live",
    date: "November to December 2026",
    credit: "Team of two, for BuildHybridAI 2026. I built the extension and redaction; Dundi Naga Sree Kakarala wrote core tests and docs",
    links: [
      { label: "Try it", href: "https://redline-hybrid.web.app" },
      { label: "View code", href: gh("redline") },
    ],
    shots: [
      { src: "/shots/redline-2.webp", alt: "Redline’s card over Gemini, with names, amounts and contact details replaced by placeholders before sending.", caption: "Redline stops the message inside Gemini and shows what would be sent. The client is made up." },
      { src: "/shots/redline.webp", alt: "Redline’s playground with a sample legal email ready to redact.", caption: "The public playground, which needs no install." },
    ],
    proof: [
      { value: "95.6 to 99.3%", label: "of sensitive details removed across three runs", source: "30 samples, 137 details", href: `${gh("redline")}#accuracy` },
      { value: "35.8%", label: "removed by fixed patterns alone", source: "Same samples", href: `${gh("redline")}#accuracy` },
    ],
    problem: [
      "People paste client emails and case notes into AI chats every day. Banning the tools does not work, and cloud scanners must see the secret in order to find it.",
    ],
    steps: [
      { title: "Catch", text: "Large pastes and messages are held before they are sent." },
      { title: "Cover", text: "Patterns and an on-device model replace private details with safe placeholders." },
      { title: "Check", text: "Before a cloud call, the text is compared with every detail that was found. If any remains, it is refused." },
      { title: "Restore", text: "Real names go back into the AI’s reply, in your tab only." },
    ],
    decision: {
      title: "When something breaks, nothing is sent",
      text: [
        "If the on-device step fails or times out, the message is blocked instead of passed through.",
        "The audit log can hold only counts and categories. Its rules reject any field that could carry text.",
      ],
    },
    limits: [
      "The full version needs Gemini Nano in Chrome. Without it, only patterns work and the app warns you.",
      "Detection takes about 5.5 seconds, so it runs while you type.",
      "Some details still get through: recall was not 100% in any run.",
    ],
    stack: ["TypeScript", "Chrome extension", "Gemini Nano", "Firebase"],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export const otherWork: { name: string; text: string; href: string; date: string; proof?: { text: string; source: string; href: string } }[] = [
  {
    name: "ConfidenceOS",
    text: "A control-room screen that scores how far each sensor can be trusted and groups related alarms. A team project.",
    href: "https://github.com/Kar6677thik/ConfidenceOS",
    date: "June 2026",
    proof: { text: "Won the ABB Accelerator Student Hackathon 2026.", source: "Details on my resume", href: "/resume" },
  },
  {
    name: "Self-Healing Store Agent",
    text: "A browser agent that learns a website once, replays it cheaply and repairs itself when the site changes.",
    href: gh("browser-agent"),
    date: "December 2026",
    proof: {
      text: "Replaying learned clicks cut model calls from 59 to 8 across 10 tasks.",
      source: "One run, 10 Dec 2026",
      href: `${gh("browser-agent")}/blob/HEAD/docs/results.md`,
    },
  },
  {
    name: "Vital CLI",
    text: "A terminal coding assistant that shows you the exact change before writing it.",
    href: gh("Vital-CLI"),
    date: "March 2026",
    proof: { text: "Published as a Python package.", source: "vital-cli on PyPI", href: "https://pypi.org/project/vital-cli/" },
  },
  {
    name: "ChimeraForge",
    text: "An AI creature you build by attaching its eye, brain and mouth as separate parts.",
    href: gh("ChimeraForge"),
    date: "December 2025",
  },
];
