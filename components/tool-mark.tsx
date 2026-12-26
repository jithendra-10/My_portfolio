import tools from "@/content/tools.json";

/** Colours from each maker's own logo. The rest are single-colour marks, so they take the text colour. */
const fills: Record<string, { stops: [number, string][]; angle: [number, number, number, number] } | string> = {
  "claude-code": "#d97757",
  codex: { stops: [[0, "#b1a7ff"], [0.5, "#7a9dff"], [1, "#3941ff"]], angle: [0, 0, 0, 1] },
  antigravity: { stops: [[0, "#3186ff"], [0.3, "#00b95c"], [0.5, "#fbbc04"], [0.72, "#fc413d"], [1, "#3186ff"]], angle: [0, 0.6, 1, 0.4] },
};

/** The flat logo. The 3D scene stands a solid one in its place. */
function Mark({ id, path }: { id: string; path: string }) {
  const fill = fills[id] ?? "currentColor";
  const gradient = typeof fill === "object";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" data-tool={id} className="aspect-square w-full">
      {gradient && (
        <linearGradient id={`fill-${id}`} x1={fill.angle[0]} y1={fill.angle[1]} x2={fill.angle[2]} y2={fill.angle[3]}>
          {fill.stops.map(([at, colour]) => <stop key={at} offset={at} stopColor={colour} />)}
        </linearGradient>
      )}
      <path d={path} fill={gradient ? `url(#fill-${id})` : fill} fillRule="evenodd" />
    </svg>
  );
}

/** The AI coding tools, with room for their logos to stand up in 3D. */
export function ToolShelf() {
  return (
    <ul data-shelf className="grid grid-cols-3 gap-x-6 gap-y-8 sm:grid-cols-5 lg:gap-x-10">
      {tools.map((t) => (
        <li key={t.id} className="text-center">
          <div className="mx-auto max-w-[8rem] p-2"><Mark {...t} /></div>
          <p className="mt-3 text-[16px] font-semibold leading-tight sm:text-[18px]">{t.name}</p>
        </li>
      ))}
    </ul>
  );
}
