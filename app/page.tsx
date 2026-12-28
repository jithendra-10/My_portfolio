import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Backdrop } from "@/components/room";
import { Blocks } from "@/components/blocks";
import { Checker } from "@/components/checker";
import { Device } from "@/components/device";
import { Intro } from "@/components/intro";
import { SectionGuide } from "@/components/section-guide";
import { Squeeze } from "@/components/squeeze";
import { Status } from "@/components/status";
import { ToolShelf } from "@/components/tool-mark";
import { Turnable } from "@/components/turnable";
import { aiTools, invitation, personal, skillGroups } from "@/content/cv";
import { otherWork, projects } from "@/content/projects";
import { notes } from "@/content/notes";
import { drawForm } from "@/lib/draw";
import { aboutSchema, jsonLd } from "@/lib/schema";

const approach = [
  {
    title: "Put rules in code, not in the prompt",
    text: "A prompt makes good behaviour likely. In Twiggy Genie the server refuses the order, whatever the model says.",
    slug: "twiggy-genie",
  },
  {
    title: "Measure it, then publish what lost",
    text: "Tribunal’s benchmark showed that one agent beat my multi-agent design. The table is in the README.",
    slug: "tribunal",
  },
  {
    title: "Show how sure the answer is",
    text: "Saans draws a weak answer as a guess, and lists every station behind it.",
    slug: "saans",
  },
];

/** The internship first, then the results, then the degree. */
const timeline = [...personal.experience, ...personal.hackathons, personal.education[0]];

export const metadata: Metadata = { alternates: { canonical: "/" } };

const guideStops = [
  { id: "intro", label: "Introduction" },
  ...projects.map((p) => ({ id: p.slug, label: p.name })),
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "approach", label: "Lessons and notes" },
  { id: "me", label: "Me" },
  { id: "contact", label: "Contact" },
];

export default function Home() {
  return (
    <div className="relative isolate overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(aboutSchema)} />
      <Checker />
      <Intro />

      {/* Nothing but the name. The header waits at the top of the next screen. */}
      <section data-room="wine" data-name-screen className="relative">
        <Backdrop />
        <h1 className="name-screen @container">
          <span className="name-row block text-[min(19cqw,44svh)]">
            <Squeeze
              word="Jithendra"
              dot={
                <span data-stop="whole" data-dot className="name-dot">
                  <Blocks drawing={drawForm("whole")} className="block h-auto w-full" />
                </span>
              }
            />
          </span>{" "}
          <span className="name-row block text-[min(24.4cqw,57svh)] text-accent"><Squeeze word="Gudidha" /></span>
        </h1>
      </section>

      <section id="intro" aria-label="Introduction" data-room="wine" className="relative">
        <Backdrop />
        <div className="shell grid content-center items-center gap-12 pb-24 pt-24 lg:min-h-svh lg:grid-cols-[1.35fr_1fr] lg:pb-32 lg:pt-28">
          <div>
            <p className="narrow max-w-[40rem] font-display text-[clamp(2.5rem,5.6vw,5rem)] leading-none">I build AI that gets checked before it acts.</p>
            <p className="mt-7 max-w-[33rem] text-[20px] leading-normal lg:text-[22px]">
              I’m a final-year AI student in Hyderabad. I was an AI developer intern at ABB, and my team won its 2026
              student hackathon against more than 1,000 others.
            </p>
            <p className="mt-5 max-w-[33rem] text-[20px] font-bold leading-normal text-accent lg:text-[22px]">{invitation}</p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <a href="#work" className="button">See the work</a>
              <Link href="/resume" className="link">Read my resume</Link>
              <a href={`mailto:${personal.email}`} className="link">Email me</a>
            </div>
          </div>
          <div data-stop="laptop" className="mx-auto w-full max-w-[20rem] max-lg:order-first md:max-w-[28rem] lg:max-w-[32rem]">
            <Turnable />
          </div>
        </div>
      </section>

      <section id="work" aria-labelledby="work-title">
        <h2 id="work-title" className="sr-only">Work</h2>
        {projects.map((p, i) => (
          <article key={p.slug} id={p.slug} data-room={p.slug} className="relative text-text">
            <Backdrop />
            <div className="shell grid items-center gap-10 py-24 lg:min-h-svh lg:grid-cols-2 lg:gap-20 lg:py-36">
              <div data-stop={p.slug} className={i % 2 ? "lg:order-2" : ""}>
                <Blocks drawing={drawForm(p.slug)} label={p.diagramAlt} className="mx-auto h-[min(72vw,30rem)] w-full" />
              </div>
              <div className="@container">
                <h3 className="text-[clamp(1.5rem,13.6cqw,6rem)]">
                  <Link href={`/work/${p.slug}`} aria-label={p.name} className="hover:text-accent">
                    {p.name.split(" ").map((w) => <span key={w} className="passes block">{w}</span>)}
                  </Link>
                </h3>
                <p className="mt-7 max-w-[32rem] text-[24px] font-medium leading-snug">{p.summary}</p>
                <p className="mt-4 max-w-[32rem] text-muted">{p.check}</p>
                <p className="mt-8 grid max-w-[32rem] gap-1">
                  <strong className="narrow font-display text-[clamp(2.4rem,9cqw,3.6rem)] leading-none text-accent">{p.proof[0].value}</strong>
                  <span>{p.proof[0].label}. <a className="link" href={p.proof[0].href}>{p.proof[0].source}</a></span>
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link className="button" href={`/work/${p.slug}`}>How {p.name} works</Link>
                  <a className="link" href={p.links[0].href}>
                    {p.links[0].label}
                    <span className="sr-only">: {p.name}</span>
                  </a>
                  <Status status={p.status} />
                </div>
              </div>
              {/* On the text's side, so the blocks have a free column to leave by. */}
              <div className={`lg:order-3 lg:col-span-2 lg:mt-6 lg:w-[62%] ${i % 2 ? "" : "lg:ml-auto"}`}>
                <Device shot={p.shots[0]} sizes="(min-width: 64rem) 48rem, 100vw" open={p} above={i % 2 ? "left" : "right"} />
              </div>
            </div>
          </article>
        ))}
      </section>

      <section id="experience" data-room="wine" aria-labelledby="experience-title" className="relative text-text">
        <Backdrop />
        <div className="shell relative py-24 pl-6 lg:py-36 lg:pl-0">
          <h2 id="experience-title" className="passes text-[10.4vw] lg:pl-[20rem] lg:text-[min(8vw,7.4rem)]">Experience</h2>
          <div className="relative mt-16 lg:mt-24">
          {/* The line is the timeline. It is drawn as you read down it. */}
          <span aria-hidden="true" className="absolute bottom-0 left-[calc(8px-2.75rem)] top-3 w-0.5 -translate-x-1/2 bg-rule lg:left-[17rem]" />
          <span aria-hidden="true" className="timeline-line absolute bottom-0 left-[calc(8px-2.75rem)] top-3 w-[5px] -translate-x-1/2 bg-accent lg:left-[17rem]" />
          <ol className="grid gap-14 lg:gap-20">
            {timeline.map((e, i) => (
              <li key={e.title} className="relative grid gap-x-24 gap-y-3 lg:grid-cols-[14rem_1fr]">
                <span
                  aria-hidden="true"
                  className={`absolute left-[calc(8px-2.75rem)] top-1 -translate-x-1/2 bg-accent lg:left-[17rem] ${i ? "size-4" : "size-6"}`}
                />
                <p className="text-muted lg:pt-1 lg:text-right">{e.dates}</p>
                <div>
                  <h3 className={i ? "narrow text-[clamp(1.6rem,3vw,2.3rem)]" : "wide text-[clamp(1.6rem,4vw,3.4rem)]"}>{e.title}</h3>
                  <p className="mt-3 text-muted">{e.place}{e.note && `. ${e.note}`}</p>
                  {e.points && (
                    <ul className="mt-8 grid gap-x-12 gap-y-6 md:grid-cols-2">
                      {e.points.map((t) => <li key={t} className="border-t border-rule pt-4">{t}</li>)}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </section>

      <section id="skills" data-room="blush" aria-labelledby="skills-title" className="relative text-text">
        <Backdrop />
        <div className="shell py-24 lg:py-36">
          <h2 id="skills-title" className="passes text-[10.4vw] lg:pl-[20rem] lg:text-[min(8vw,7.4rem)]">Skills</h2>
          <dl className="mt-14 grid gap-10 lg:mt-20">
            {skillGroups.map((g) => (
              <div key={g.name} className="grid gap-x-24 gap-y-2 lg:grid-cols-[14rem_1fr]">
                <dt className="text-muted lg:pt-1 lg:text-right">{g.name}</dt>
                <dd>
                  {g.name === aiTools ? <ToolShelf /> : <ul className="narrow flex flex-wrap gap-x-7 gap-y-1 font-display text-[clamp(1.7rem,3.2vw,2.7rem)] leading-tight">
                    {g.skills.map((s) => <li key={s}>{s}</li>)}
                  </ul>}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 lg:pl-[20rem]"><Link className="link" href="/resume#skills">See where I used them</Link></p>

          <h2 className="narrow mt-24 text-[clamp(2.4rem,5vw,4.2rem)] lg:pl-[20rem]">Certificates</h2>
          <ul className="mt-10 grid gap-8">
            {personal.certificates.filter((c) => c.href).map((c) => (
              <li key={c.title} className="grid gap-x-24 gap-y-1 lg:grid-cols-[14rem_1fr]">
                <p className="text-muted lg:text-right">{c.dates}</p>
                <div>
                  <h3 className="text-[22px] font-bold leading-tight">{c.title}</h3>
                  <p className="mt-1">{c.place}. <a className="link" href={c.href}>Verify<span className="sr-only">: {c.title}</span></a></p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="approach" data-room="wine" aria-labelledby="approach-title" className="relative text-text">
        <Backdrop />
        <div className="shell py-24 lg:py-32">
          <h2 id="approach-title" className="narrow text-[clamp(2.4rem,5vw,4.2rem)] lg:w-[60%]">What I’ve learned to do</h2>
          <div className="mt-12 grid gap-10 lg:grid-cols-3">
            {approach.map((a) => (
              <div key={a.slug}>
                <h3 className="text-[24px] font-bold leading-tight">{a.title}</h3>
                <p className="mt-3">{a.text}</p>
                <Link className="link mt-3 inline-block" href={`/work/${a.slug}`}>
                  Read about {projects.find((p) => p.slug === a.slug)?.name}
                </Link>
              </div>
            ))}
          </div>
          <h2 id="notes" className="narrow mt-24 text-[clamp(1.8rem,3vw,2.6rem)]">Notes</h2>
          <ul className="mt-6 grid gap-8 lg:grid-cols-3">
            {notes.map((n) => (
              <li key={n.slug}>
                <Link className="link font-semibold" href={`/notes/${n.slug}`}>{n.title}</Link>
                <p className="mt-1 text-muted">{n.summary}</p>
              </li>
            ))}
          </ul>
          <h2 className="narrow mt-24 text-[clamp(1.8rem,3vw,2.6rem)]">Other work</h2>
          <ul className="mt-6 grid gap-8 lg:grid-cols-3">
            {otherWork.map((o) => (
              <li key={o.name}>
                <a className="link font-semibold" href={o.href}>{o.name}</a>
                <p className="mt-1 text-muted">{o.text}</p>
              </li>
            ))}
          </ul>
          <Link className="link mt-10 inline-block" href="/work">See all work in one list</Link>
        </div>
      </section>

      <section id="me" data-room="portrait" aria-labelledby="me-title" className="relative overflow-x-clip text-text">
        <Backdrop />
        <div className="shell grid items-center gap-12 py-24 lg:min-h-svh lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-28">
          <div className="lg:order-2">
            <h2 id="me-title" className="wide text-[clamp(2.2rem,6vw,5.4rem)]">And this is me</h2>
            <p className="mt-6 max-w-[30rem] text-[22px] leading-normal">
              You have followed the same blocks down this whole page. I’m the one who put them together.
            </p>
          </div>
          <Image
            data-portrait
            src="/portrait-cubes.png"
            width={112}
            height={130}
            unoptimized
            alt="Portrait of Jithendra, looking up, built from small cubes"
            className="portrait-still mx-auto h-auto w-[min(76vw,21rem)] lg:w-[min(34rem,68svh)]"
          />
        </div>
      </section>

      <section id="contact" data-room="persimmon" aria-labelledby="contact-title" className="relative text-text">
        <Backdrop />
        <div className="shell grid items-center gap-10 py-24 lg:min-h-[80svh] lg:grid-cols-[1fr_1.5fr]">
          <div data-stop="envelope">
            <Blocks drawing={drawForm("envelope")} className="mx-auto h-[min(60vw,22rem)] w-full" />
          </div>
          <div>
            <h2 id="contact-title" className="wide text-[clamp(2.2rem,6vw,5.4rem)]">Talk to me, or read the code</h2>
            <p className="mt-6 max-w-[32rem] text-[22px] leading-normal">
              Email is the best way to reach me. The six projects are on my GitHub, with the results that did not go my way.
            </p>
            <p className="mt-4 max-w-[32rem] text-[22px] font-bold leading-normal">{invitation}</p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <a className="button" href={`mailto:${personal.email}`}>Email me</a>
              {personal.profiles.slice(0, 2).map((p) => (
                <a key={p.href} className="link" href={p.href}>{p.label}</a>
              ))}
              <Link className="link" href="/resume">Read my resume</Link>
            </div>
          </div>
        </div>
      </section>
      <SectionGuide stops={guideStops} />
    </div>
  );
}
