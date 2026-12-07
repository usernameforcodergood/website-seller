import Link from "next/link";
import type { PipelineCounts } from "@/lib/data";

const STAGES = [
  { key: "found", label: "Found", hint: "Shops, no website", href: "/admin/leads?status=found" },
  { key: "written", label: "Written", hint: "One message each", href: "/admin/leads?status=written" },
  { key: "sent", label: "Sent", hint: "Pitched by you", href: "/admin/leads?status=sent" },
  { key: "replies", label: "Replies", hint: "Answered", href: "/admin/leads?status=replied" },
] as const;

export function Pipeline({ counts }: { counts: PipelineCounts }) {
  return (
    <section aria-label="Pipeline" className="rounded-2xl border border-emerald-900/60 bg-zinc-900 p-2">
      <ul className="divide-y divide-zinc-800">
        {STAGES.map((stage) => (
          <li key={stage.key}>
            <Link
              href={stage.href}
              className="flex items-center justify-between rounded-xl px-4 py-3 hover:bg-zinc-800/60"
            >
              <span>
                <span className="block font-semibold uppercase tracking-wide">{stage.label}</span>
                <span className="block text-xs text-zinc-500">{stage.hint}</span>
              </span>
              <span className="text-3xl font-bold tabular-nums">{counts[stage.key]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="px-4 pb-2 pt-3 text-xs text-zinc-500">
        Won so far: <span className="font-semibold text-emerald-400">{counts.won}</span>
      </p>
    </section>
  );
}
