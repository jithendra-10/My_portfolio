import type { ReactNode } from "react";
import { Source_Serif_4 } from "next/font/google";
import { aiTools, lookingFor, personal, skillGroups } from "@/content/cv";
import { hiddenPhone, internshipStack, resumeCertificates, resumeProjects, resumeSkills, resumeSummary } from "@/content/resume";

const serif = Source_Serif_4({ subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="border-b border-current pb-[0.1em] text-[1.42em] leading-[1.2]">{title}</h2>
    <div className="mt-[0.45em] grid gap-[0.55em]">{children}</div>
  </section>
);

const Row = ({ left, right }: { left: ReactNode; right?: ReactNode }) => (
  <div className="flex flex-wrap items-baseline justify-between gap-x-[1em]">
    <span>{left}</span>
    {right && <span>{right}</span>}
  </div>
);

const list = "list-disc pl-[1.3em]";

/** One A4 page: the first thing on the Resume page, and all that prints or goes into the PDF. Sizes are in `em`, so it scales as one. */
export function OnePageResume() {
  const links = [{ label: "jithendra.dev", href: "https://jithendra.dev/" }, ...personal.profiles];
  const certificates = personal.certificates.filter((c) => resumeCertificates.some((t) => c.title.startsWith(t)));
  const tools = skillGroups.find((g) => g.name === aiTools)!.skills.join(", ");
  return (
    <article data-resume className={`sheet ${serif.className}`}>
      <h1 className="border-b border-current pb-[0.12em] text-center text-[2.3em] leading-[1.1]">Jithendra Gudidha</h1>
      <ul className="mt-[0.4em] flex flex-wrap justify-center gap-x-[1.1em]">
        <li>{personal.location}</li>
        <li><a href={`mailto:${personal.email}`}>{personal.email}</a></li>
        <li>{hiddenPhone}</li>
        {links.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}
      </ul>

      <div className="mt-[1em] grid gap-x-[2.4em] gap-y-[1em] sm:grid-cols-[1.56fr_1fr] print:grid-cols-[1.56fr_1fr]">
        <div className="grid content-start gap-[0.9em]">
          <Part title="Professional Summary"><p>{resumeSummary} {lookingFor}</p></Part>

          <Part title="Work Experience">
            {personal.experience.map((e) => {
              const [company, city] = e.place.split(/, (?=[^,]*$)/);
              return (
                <div key={e.title}>
                  <Row left={<b>{company}</b>} right={e.dates} />
                  <Row left={<i>{e.title}</i>} right={<i>{city}</i>} />
                  <ul className={`mt-[0.2em] ${list}`}>
                    <li><b>Skills:</b> {internshipStack}</li>
                    {e.points?.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
              );
            })}
          </Part>

          <Part title="Projects">
            {resumeProjects.map((p) => (
              <div key={p.name}>
                <Row left={<b><a href={p.href}>{p.name}</a> - {p.what}</b>} right={p.date} />
                <ul className={`mt-[0.1em] ${list}`}>
                  <li><b>Skills:</b> {p.stack}</li>
                  {p.points.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            ))}
          </Part>
        </div>

        <div className="grid content-start gap-[0.9em]">
          <Part title="Education">
            {personal.education.map((e) => (
              <div key={e.title}>
                <p><b>{e.place}</b></p>
                <p>{e.title}{!e.dates && `. ${e.note}`}</p>
                {e.dates && <><p><i>{e.dates}</i></p><p>{e.note}</p></>}
              </div>
            ))}
          </Part>

          <Part title="Achievements">
            <ul className={`grid gap-[0.35em] ${list}`}>
              {personal.hackathons.map((h) => <li key={h.title}><b>{h.title}</b>. {h.place}.</li>)}
            </ul>
          </Part>

          <Part title="Skills">
            <ul className={`grid gap-[0.35em] ${list}`}>
              {[...resumeSkills, [aiTools, tools]].map(([name, all]) => <li key={name}><b className="block">{name}</b>{all}</li>)}
            </ul>
          </Part>

          <Part title="Certifications">
            <ul className={`grid gap-[0.35em] ${list}`}>
              {certificates.map((c) => (
                <li key={c.title}>{c.href ? <a href={c.href}>{c.title}</a> : c.title} - <b>{c.place}</b></li>
              ))}
            </ul>
          </Part>
        </div>
      </div>
    </article>
  );
}
