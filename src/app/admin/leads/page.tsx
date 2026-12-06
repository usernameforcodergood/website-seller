import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/admin/status-badge";
import { requireAdmin } from "@/lib/auth/dal";
import { listLeads } from "@/lib/data";
import { leadStatus, type LeadStatus } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Leads" };

const FILTERS: Array<LeadStatus | "all"> = ["all", ...leadStatus.enumValues];

export default function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-900" />}>
      <Leads searchParams={searchParams} />
    </Suspense>
  );
}

async function Leads({ searchParams }: { searchParams: PageProps<"/admin/leads">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const status = leadStatus.enumValues.find((s) => s === raw);
  const rows = await listLeads(status);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = (f === "all" && !status) || f === status;
          return (
            <Link
              key={f}
              href={f === "all" ? "/admin/leads" : `/admin/leads?status=${f}`}
              className={`rounded-full px-3 py-1 text-sm ${active ? "bg-emerald-500 text-zinc-950" : "bg-zinc-900 text-zinc-400 hover:text-zinc-100"}`}
            >
              {f}
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <p className="mt-10 text-zinc-500">
          No leads here yet. <Link href="/admin" className="text-emerald-400 underline">Run a search</Link>.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">Business</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Demo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {rows.map((lead) => (
                <tr key={lead.id} className="hover:bg-zinc-900/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/leads/${lead.id}`} className="font-medium hover:text-emerald-400">
                      {lead.name}
                    </Link>
                    <div className="text-xs text-zinc-500">{lead.area}</div>
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{lead.kind ?? lead.category}</td>
                  <td className="px-4 py-3 text-zinc-400">{lead.phone ?? lead.email ?? "—"}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={lead.status} />
                  </td>
                  <td className="px-4 py-3">
                    {lead.siteSlug ? (
                      <a href={`/s/${lead.siteSlug}`} target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">
                        Open
                      </a>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
