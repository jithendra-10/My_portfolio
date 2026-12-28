import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Blocks } from "@/components/blocks";
import { personal } from "@/content/cv";
import { noteDate, notes } from "@/content/notes";
import { getProject } from "@/content/projects";
import { drawForm } from "@/lib/draw";
import { jsonLd, noteSchema } from "@/lib/schema";
import { shareCard } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => notes.map(({ slug }) => ({ slug }));

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  const note = notes.find((n) => n.slug === slug);
  const project = note && getProject(note.project);
  return note && project ? { note, project } : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await find(params);
  if (!found) return {};
  const { note, project } = found;
  return {
    title: note.title,
    description: note.summary,
    alternates: { canonical: `/notes/${note.slug}` },
    openGraph: { ...shareCard(project.slug, `${project.name}. ${project.summary}`), type: "article" },
  };
}

export default async function NotePage({ params }: Props) {
  const found = await find(params);
  if (!found) notFound();
  const { note, project } = found;
  const others = notes.filter((n) => n !== note);
  const reply = `mailto:${personal.email}?subject=${encodeURIComponent(`Your note: ${note.title}`)}`;

  return (
    <article data-page-room={note.project} className="shell pb-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(noteSchema(note))} />
      <header className="grid items-center gap-10 py-10 lg:grid-cols-[1.7fr_1fr] lg:gap-16 lg:py-16">
        <div>
          <p className="text-muted"><time dateTime={note.date}>{noteDate(note.date)}</time></p>
          <h1 className="narrow mt-4 text-[clamp(2.4rem,6vw,5.2rem)]">{note.title}</h1>
        </div>
        <Blocks drawing={drawForm(project.slug)} label={project.diagramAlt} className="mx-auto h-[min(56vw,20rem)] w-full" />
      </header>

      <div className="max-w-[40rem] text-[20px] leading-relaxed">
        {note.parts.map((part, i) => (
          <section key={part.title ?? i} className="mt-12 first:mt-4">
            {part.title && <h2 className="narrow mb-4 text-[clamp(1.6rem,3vw,2.2rem)]">{part.title}</h2>}
            {part.text.map((t) => <p key={t} className="mt-4 first:mt-0">{t}</p>)}
          </section>
        ))}
        <p className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-rule pt-6">
          {note.sources.map((s) => <a key={s.href} className="link" href={s.href}>{s.label}</a>)}
          <Link className="link" href={`/work/${project.slug}`}>How {project.name} works</Link>
        </p>
        <p className="mt-10"><a className="button" href={reply}>Reply by email</a></p>
      </div>

      <h2 className="narrow mt-24 text-[clamp(1.6rem,3vw,2.2rem)]">Other notes</h2>
      <ul className="mt-6 grid gap-8 lg:grid-cols-2">
        {others.map((n) => (
          <li key={n.slug}>
            <Link className="link font-semibold" href={`/notes/${n.slug}`}>{n.title}</Link>
            <p className="mt-1 text-muted">{n.summary}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}
