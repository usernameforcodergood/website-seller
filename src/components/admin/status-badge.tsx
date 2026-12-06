import type { LeadStatus } from "@/lib/db/schema";

const STYLES: Record<LeadStatus, string> = {
  found: "bg-zinc-800 text-zinc-300",
  written: "bg-sky-950 text-sky-300",
  sent: "bg-amber-950 text-amber-300",
  replied: "bg-violet-950 text-violet-300",
  won: "bg-emerald-950 text-emerald-300",
  lost: "bg-red-950 text-red-300",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status]}`}>{status}</span>;
}
