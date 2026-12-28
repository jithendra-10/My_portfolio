import Image from "next/image";
import Link from "next/link";
import type { Project, Shot } from "@/content/projects";

type Props = { shot: Shot; sizes: string; open?: Project; /** Puts the caption above, at this end: the 3D blocks fly past below and on the other side. */ above?: "left" | "right" };

/** A real screen in a laptop, or in a terminal window for a tool with no app. With `open`, a click grows it into the project's page. */
export function Device({ shot, sizes, open, above }: Props) {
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
  const caption = (
    <figcaption className={`text-[16px] text-muted ${above ? `mb-20 lg:mb-24 lg:max-w-[48%] ${above === "right" ? "lg:ml-auto lg:text-right" : ""}` : "mt-5"}`}>{shot.caption}</figcaption>
  );
  return (
    <figure className="device" data-caption={above}>
      {above && caption}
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
      {!above && caption}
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
