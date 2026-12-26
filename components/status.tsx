import type { Project } from "@/content/projects";

const colour = { Live: "bg-passed", "In progress": "bg-held", "Code public": "bg-accent" } as const;

export function Status({ status }: { status: Project["status"] }) {
  return (
    <span className="inline-flex items-center gap-2 text-[16px] font-semibold">
      <span aria-hidden="true" className={`size-3 rounded-[2px] ${colour[status]}`} />
      {status}
    </span>
  );
}
