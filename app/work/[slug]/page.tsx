import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Blocks } from "@/components/blocks";
import { Device, Phones } from "@/components/device";
import { Status } from "@/components/status";
import { getProject, projects } from "@/content/projects";
import { drawForm } from "@/lib/draw";
import { jsonLd, projectSchema } from "@/lib/schema";
import { shareCard } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.summary} ${p.check}`,
    alternates: { canonical: `/work/${p.slug}` },
    openGraph: shareCard(p.slug, `${p.name}. ${p.summary}`),
  };
}

const h2 = "narrow text-[clamp(2rem,4vw,3.2rem)]";

export default async function CaseStudy({ params }: Props) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];

  return (
    <article data-page-room={p.slug}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(projectSchema(p))} />
      <div className="shell pb-28">
      <header className="grid items-center gap-10 py-10 lg:min-h-[78svh] lg:grid-cols-[1.3fr_1fr] lg:gap-16">
        <div>
          <h1 className="wide text-[clamp(1.8rem,8vw,7rem)]">{p.name}</h1>
          <p className="mt-7 max-w-[34rem] text-[24px] font-medium leading-snug">{p.summary}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Status status={p.status} />
            {p.links.map((l) => (
              <a key={l.href} className="link" href={l.href}>{l.label}</a>
            ))}
          </div>
          <p className="mt-6 max-w-[34rem] text-[16px] text-muted">{p.credit}.</p>
        </div>
        <figure>
          <Blocks drawing={drawForm(p.slug)} label={p.diagramAlt} className="mx-auto h-[min(70vw,28rem)] w-full" />
          <figcaption className="mx-auto mt-6 max-w-[28rem] text-center text-[16px] text-muted">{p.check}</figcaption>
        </figure>
      </header>

      <div className="mx-auto max-w-[62rem]"><Device shot={p.shots[0]} sizes="(min-width: 64rem) 56rem, 100vw" /></div>

      <div className="mx-auto mt-24 grid max-w-[46rem] gap-20">
        <section>
          <h2 className={h2}>The problem</h2>
          {p.problem.map((t) => <p key={t} className="mt-5">{t}</p>)}
        </section>

        <section>
          <h2 className={h2}>How a request moves through it</h2>
          <ol className="mt-8 border-l-4 border-accent">
            {p.steps.map((s) => (
              <li key={s.title} className="pb-7 pl-7 last:pb-0">
                <h3 className="text-[22px] font-bold">{s.title}</h3>
                <p className="mt-1">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className={h2}>{p.decision.title}</h2>
          {p.decision.text.map((t) => <p key={t} className="mt-5">{t}</p>)}
        </section>

        {p.shots.slice(1).map((s) => (
          <div key={s.src} className="lg:-mx-24"><Device shot={s} sizes="(min-width: 64rem) 56rem, 100vw" /></div>
        ))}
        {p.phones && <div className="lg:-mx-24"><Phones shots={p.phones} caption={p.phonesCaption} /></div>}

        <section>
          <h2 className={h2}>Proof</h2>
          <dl className="mt-8 grid gap-8 sm:grid-cols-2">
            {p.proof.map((x) => (
              <div key={x.value}>
                <dt className="narrow font-display text-[2.8rem] leading-none text-accent">{x.value}</dt>
                <dd className="mt-2">{x.label}</dd>
                <dd className="mt-1 text-[16px]"><a className="link" href={x.href}>{x.source}</a></dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className={h2}>What it can’t do yet</h2>
          <ul className="mt-5 grid list-disc gap-3 pl-6">
            {p.limits.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <p className="mt-10 text-[16px] text-muted">Built with {p.stack.join(", ")}.</p>
        </section>

      </div>
      </div>

      <nav aria-label="Next project" data-room={next.slug} className="bg-bg text-text">
        <Link href={`/work/${next.slug}`} className="shell group flex flex-wrap items-center justify-between gap-8 py-16 lg:py-20">
          <span>
            <span className="text-muted">Next project</span>
            <span className="wide mt-3 block font-display text-[clamp(1.8rem,8vw,7rem)] leading-none group-hover:text-accent">{next.name}</span>
          </span>
          <Blocks drawing={drawForm(next.slug)} className="h-36 w-44 lg:h-52 lg:w-64" />
        </Link>
      </nav>
    </article>
  );
}
