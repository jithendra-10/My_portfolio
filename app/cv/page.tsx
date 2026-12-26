import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { evidence, lookingFor, personal, skillGroups, summary, usedElsewhere } from "@/content/cv";
import { otherWork, projects } from "@/content/projects";
import { CV_FILE } from "@/lib/site";

export const metadata: Metadata = {
  title: "CV",
  alternates: { canonical: "/cv" },
  description: "CV of Jithendra Gudidha, final-year AI student and former AI developer intern at ABB: experience, projects, skills and certificates.",
};

const small = "text-[16px] text-muted print:text-[11.5px]";
const h2 = "narrow text-[clamp(1.9rem,3vw,2.6rem)] print:text-[17px] print:leading-[1.3]";
const section = "grid gap-x-12 gap-y-6 border-t border-rule py-10 lg:grid-cols-[14rem_1fr] print:grid-cols-[8.5rem_1fr] print:gap-x-6 print:py-3";

function History({ title, entries }: { title: string; entries: typeof personal.experience }) {
  if (!entries.length) return null;
  return (
    <section className={section}>
      <h2 className={h2}>{title}</h2>
      <ul className="grid gap-7 print:gap-2">
        {entries.map((e) => (
          <li key={e.title} className="break-inside-avoid">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h3 className="max-w-[34rem] text-[22px] font-bold leading-tight print:max-w-none print:text-[14px]">{e.title}</h3>
              {e.dates && <p className={small}>{e.dates}</p>}
            </div>
            <p className="mt-1 text-muted print:mt-0">{e.place}{e.note && `. ${e.note}`}
              {e.href && <>. <a className="link" href={e.href}>Verify<span className="sr-only">: {e.title}</span></a></>}
            </p>
            {e.points && (
              <ul className="mt-3 grid max-w-[42rem] list-disc gap-1.5 pl-6 print:mt-1 print:max-w-none print:gap-0.5 print:pl-4">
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

export default function CV() {
  return (
    <div className="shell pb-28 print:pb-0">
      <header className="pb-12 pt-10 print:pb-4 print:pt-0">
        <h1 className="wide text-[clamp(2.2rem,8.4vw,8rem)] print:text-[30px]">Jithendra Gudidha</h1>
        <p className="mt-6 max-w-[42rem] print:mt-2 print:max-w-none">{summary} {lookingFor}</p>
        <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 print:mt-2">
          <span>{personal.location}</span>
          <a className="link" href={`mailto:${personal.email}`}>{personal.email}</a>
          {personal.profiles.map((x) => (
            <a key={x.href} className="link" href={x.href}>
              <span className="print:hidden">{x.label}</span>
              <span className="hidden print:inline">{x.href.replace(/^https:\/\/(www\.)?|\/$/g, "")}</span>
            </a>
          ))}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-6 print:hidden">
          <a className="button" href={CV_FILE} download>Download as PDF</a>
          <PrintButton />
        </div>
      </header>

      <History title="Experience" entries={personal.experience} />

      <section className={section}>
        <h2 className={h2}>Projects</h2>
        <ul className="grid gap-8 print:gap-2.5">
          {projects.map((p) => (
            <li key={p.slug} className="break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h3 className="text-[22px] font-bold print:text-[14px]">
                  <Link className="hover:text-accent" href={`/work/${p.slug}`}>{p.name}</Link>
                </h3>
                <p className={small}>{p.date}</p>
              </div>
              <p className="mt-2 max-w-[42rem] print:mt-0.5 print:max-w-none">{p.summary} {evidence[p.slug]}</p>
              <p className="mt-2 max-w-[42rem] text-[16px] text-muted print:mt-0.5 print:max-w-none print:text-[11px]">
                {p.credit}. {p.stack.join(", ")}.
              </p>
            </li>
          ))}
        </ul>
      </section>

      <History title="Hackathons" entries={personal.hackathons} />

      <section className={`${section} break-inside-avoid`}>
        <h2 className={h2}>Other work</h2>
        <ul className="grid gap-4 print:gap-1">
          {otherWork.map((o) => (
            <li key={o.name} className="max-w-[42rem] break-inside-avoid print:max-w-none">
              <a className="link font-semibold" href={o.href}>{o.name}</a>, {o.date}. {o.text}
            </li>
          ))}
        </ul>
      </section>

      <section id="skills" className={section}>
        <h2 className={h2}>Skills</h2>
        <div>
          <p className="text-muted print:hidden">Most skills are listed with where I used them.</p>
          <div className="mt-6 grid gap-8 md:grid-cols-2 print:mt-0 print:grid-cols-1 print:gap-1">
            {skillGroups.map((g) => (
              <div key={g.name} className="break-inside-avoid print:flex print:gap-2">
                <h3 className="text-[18px] font-bold print:min-w-[10rem] print:text-[12px]">{g.name}</h3>
                <ul className="mt-2 grid gap-1 print:mt-0 print:block">
                  {g.skills.map((skill) => (
                    <li key={skill} className="print:inline print:after:content-[',_'] print:last:after:content-['']">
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
  );
}
