import type { Metadata } from "next";
import Link from "next/link";
import { Blocks } from "@/components/blocks";
import { Status } from "@/components/status";
import { otherWork, projects } from "@/content/projects";
import { drawForm } from "@/lib/draw";

export const metadata: Metadata = {
  title: "Work",
  alternates: { canonical: "/work" },
  description: "Every project in one list, with its status, who built it and a link to the code.",
};

export default function Work() {
  return (
    <div className="pb-28">
      <h1 className="shell wide pb-14 pt-8 text-[clamp(2.4rem,9vw,8.5rem)]">All the work</h1>

      <h2 className="sr-only">Main projects</h2>
      <ul>
        {projects.map((p) => (
          <li key={p.slug} data-room={p.slug} className="bg-bg text-text">
            <div className="shell grid items-center gap-x-12 gap-y-6 py-12 sm:grid-cols-[9rem_1fr] lg:grid-cols-[14rem_1.5fr_1fr] lg:py-14">
              <Blocks drawing={drawForm(p.slug)} className="h-32 w-36 sm:row-span-2 sm:w-full lg:row-span-1 lg:h-44" />
              <div>
                <h3 className="wide text-[clamp(1.9rem,4.4vw,3.6rem)]">
                  <Link href={`/work/${p.slug}`} className="hover:text-accent">{p.name}</Link>
                </h3>
                <p className="mt-4 max-w-[34rem]">{p.summary}</p>
                <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                  {p.links.map((l) => (
                    <a key={l.href} className="link" href={l.href}>
                      {l.label}
                      <span className="sr-only">: {p.name}</span>
                    </a>
                  ))}
                </p>
              </div>
              <div className="grid content-start gap-1 text-[16px] text-muted sm:col-start-2 lg:col-start-3">
                <p className="text-text"><Status status={p.status} /></p>
                <p>{p.date}</p>
                <p>{p.credit}.</p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="shell">
      <h2 className="narrow pt-20 text-[clamp(1.9rem,4vw,3.2rem)]">Other work</h2>
      <ul className="mt-8 grid gap-10 sm:grid-cols-2">
        {otherWork.map((o) => (
          <li key={o.name} className="max-w-[34rem]">
            <h3 className="text-[22px] font-bold"><a className="link" href={o.href}>{o.name}</a></h3>
            <p className="mt-3">{o.text}</p>
            {o.proof && (
              <p className="mt-3">
                {o.proof.text} <a className="link" href={o.proof.href}>{o.proof.source}</a>
              </p>
            )}
            <p className="mt-3 text-[16px] text-muted">{o.date}</p>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}
