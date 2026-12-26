import Image from "next/image";
import Link from "next/link";
import type { Project, Shot } from "@/content/projects";

type Props = { shot: Shot; sizes: string; open?: Project };

/** A real screen in a laptop, or in a terminal window for a tool with no app. With `open`, a click grows it into the project's page. */
export function Device({ shot, sizes, open }: Props) {
  const picture = (
    <Image src={shot.src} alt={shot.alt} width={1600} height={1000} sizes={sizes} className="aspect-[8/5] h-auto w-full object-cover object-top" />
  );
  const face = open ? (
    <Link href={`/work/${open.slug}`} data-open={open.slug} className="face">
      <span className="sr-only">Open {open.name}. </span>
      {picture}
    </Link>
  ) : (
    <div className="face">{picture}</div>
  );
  return (
    <figure className="device">
      <div className={shot.terminal ? "terminal" : "laptop"}>
        <div className="lid">
          {shot.terminal && (
            <p className="terminal-bar" aria-hidden="true">
              <i /><i /><i />
              {shot.terminal}
            </p>
          )}
          {face}
        </div>
      </div>
      <figcaption className="mt-5 w-fit bg-bg text-[16px] text-muted">{shot.caption}</figcaption>
    </figure>
  );
}

/** Three phones that open like a hand of cards as you reach them. */
export function Phones({ shots, caption }: { shots: Project["phones"]; caption?: string }) {
  if (!shots) return null;
  return (
    <figure>
      <div className="phones">
        {shots.map((s) => (
          <div key={s.src} className="phone">
            <Image src={s.src} alt={s.alt} width={585} height={1266} sizes="(min-width: 64rem) 22rem, 46vw" className="h-auto w-full" />
          </div>
        ))}
      </div>
      <figcaption className="mt-5 text-[16px] text-muted">{caption}</figcaption>
    </figure>
  );
}
