import type { Drawing } from "@/lib/draw";

export function Blocks({ drawing, label, className = "" }: { drawing: Drawing; label?: string; className?: string }) {
  return (
    <svg
      viewBox={drawing.viewBox}
      className={`blocks ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {drawing.blocks.map((b, i) => (
        <g key={i} className={`t-${b.tone}`}>
          {b.faces.map((f) => (
            <polygon key={f.side} className={f.side} points={f.points} />
          ))}
        </g>
      ))}
    </svg>
  );
}
