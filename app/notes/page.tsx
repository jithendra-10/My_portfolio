import type { Metadata } from "next";
import Link from "next/link";
import { noteDate, notes } from "@/content/notes";

export const metadata: Metadata = {
  title: "Notes",
  alternates: { canonical: "/notes" },
  description: "Short notes on what went wrong when I tested my AI projects, and what I changed.",
};

export default function Notes() {
  return (
    <div className="shell pb-28">
      <h1 className="wide pt-8 text-[clamp(2.4rem,9vw,8.5rem)]">Notes</h1>
      <p className="mt-6 max-w-[34rem] text-[22px] leading-normal">What went wrong when I tested my own projects, and what I changed.</p>
      <ul className="mt-14 grid gap-14">
        {notes.map((n) => (
          <li key={n.slug} className="grid gap-x-16 gap-y-2 lg:grid-cols-[14rem_1fr]">
            <p className="text-muted lg:pt-2">{noteDate(n.date)}</p>
            <div>
              <h2 className="narrow max-w-[44rem] text-[clamp(1.8rem,3.6vw,3rem)]">
                <Link href={`/notes/${n.slug}`} className="hover:text-accent">{n.title}</Link>
              </h2>
              <p className="mt-3 max-w-[34rem]">{n.summary}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
