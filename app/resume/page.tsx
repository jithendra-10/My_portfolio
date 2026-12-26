import type { Metadata } from "next";
import Link from "next/link";
import { OnePageResume } from "@/components/one-page-resume";
import { PrintButton } from "@/components/print-button";
import { evidence, personal, skillGroups, summary, usedElsewhere } from "@/content/cv";
import { otherWork, projects } from "@/content/projects";
import { RESUME_FILE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Resume",
  alternates: { canonical: "/resume" },
  description: "Resume of Jithendra Gudidha, final-year AI student and former AI developer intern at ABB: experience, projects, skills and certificates.",
};

const small = "text-[16px] text-muted";
const h2 = "narrow text-[clamp(1.9rem,3vw,2.6rem)]";
const section = "grid gap-x-12 gap-y-6 border-t border-rule py-10 lg:grid-cols-[14rem_1fr]";

function History({ title, entries }: { title: string; entries: typeof personal.experience }) {
  if (!entries.length) return null;
  return (
    <section className={section}>
      <h2 className={h2}>{title}</h2>
      <ul className="grid gap-7">
        {entries.map((e) => (
          <li key={e.title} className="break-inside-avoid">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h3 className="max-w-[34rem] text-[22px] font-bold leading-tight">{e.title}</h3>
              {e.dates && <p className={small}>{e.dates}</p>}
            </div>
            <p className="mt-1 text-muted">{e.place}{e.note && `. ${e.note}`}
              {e.href && <>. <a className="link" href={e.href}>Verify<span className="sr-only">: {e.title}</span></a></>}
            </p>
            {e.points && (
              <ul className="mt-3 grid max-w-[42rem] list-disc gap-1.5 pl-6">
                {e.points.map((t) => <li key={t}>{t}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Where a skill was used: featured projects first, then anywhere else. */
const usedIn = (skill: string) =>
  [...projects.filter((p) => p.stack.includes(skill)).map((p) => p.name), usedElsewhere[skill]].filter(Boolean).join(", ");

export default function ResumePage() {
  return (
    <>
      <div className="shell flex flex-wrap items-center gap-6 pb-8 pt-10 print:hidden">
        <a className="button" href={RESUME_FILE} download>Download resume</a>
        <PrintButton />
      </div>
      <div className="shell print:contents"><OnePageResume /></div>
      <div data-details className="shell pb-28 pt-20 print:hidden">
        <header className="pb-12">
          <h2 className="wide text-[clamp(1.8rem,5vw,4.5rem)]">In more detail</h2>
          <p className="mt-6 max-w-[42rem]">{summary}</p>
        </header>

      <History title="Experience" entries={personal.experience} />

      <section className={section}>
        <h2 className={h2}>Projects</h2>
        <ul className="grid gap-8">
          {projects.map((p) => (
            <li key={p.slug} className="break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h3 className="text-[22px] font-bold">
                  <Link className="hover:text-accent" href={`/work/${p.slug}`}>{p.name}</Link>
                </h3>
                <p className={small}>{p.date}</p>
              </div>
              <p className="mt-2 max-w-[42rem]">{p.summary} {evidence[p.slug]}</p>
              <p className="mt-2 max-w-[42rem] text-[16px] text-muted">
                {p.credit}. {p.stack.join(", ")}.
              </p>
            </li>
          ))}
        </ul>
      </section>

      <History title="Hackathons" entries={personal.hackathons} />

      <section className={`${section} break-inside-avoid`}>
        <h2 className={h2}>Other work</h2>
        <ul className="grid gap-4">
          {otherWork.map((o) => (
            <li key={o.name} className="max-w-[42rem] break-inside-avoid">
              <a className="link font-semibold" href={o.href}>{o.name}</a>, {o.date}. {o.text}
            </li>
          ))}
        </ul>
      </section>

      <section id="skills" className={section}>
        <h2 className={h2}>Skills</h2>
        <div>
          <p className="text-muted print:hidden">Most skills are listed with where I used them.</p>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            {skillGroups.map((g) => (
              <div key={g.name} className="break-inside-avoid">
                <h3 className="text-[18px] font-bold">{g.name}</h3>
                <ul className="mt-2 grid gap-1">
                  {g.skills.map((skill) => (
                    <li key={skill}>
                      {skill}
                      <span className="text-[16px] text-muted print:hidden">
                        {usedIn(skill) && `: ${usedIn(skill)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <History title="Education" entries={personal.education} />
      <History title="Certificates" entries={personal.certificates} />
    </div>
    </>
  );
}
