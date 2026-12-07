import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { setDismissed } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth/dal";
import { countLeads, listAreas, listLeads, parseFilters, type LeadFilters } from "@/lib/data";
import { CATEGORIES, CATEGORY_KEYS, type CategoryKey } from "@/lib/leads/categories";
import { mapUrl, websiteCheckUrl } from "@/lib/leads/links";

export const metadata: Metadata = { title: "Leads" };

const field = "rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500";

export default function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-900" />}>
      <Leads searchParams={searchParams} />
    </Suspense>
  );
}

function toQuery(f: LeadFilters): string {
  const p = new URLSearchParams();
  if (f.category) p.set("category", f.category);
  if (f.area) p.set("area", f.area);
  if (f.q) p.set("q", f.q);
  if (f.contact) p.set("contact", f.contact);
  if (f.dismissed) p.set("dismissed", "1");
  const s = p.toString();
  return s ? `?${s}` : "";
}

async function Leads({ searchParams }: { searchParams: PageProps<"/admin/leads">["searchParams"] }) {
  await requireAdmin();
  const filters = parseFilters(await searchParams);
  const [rows, total, areas] = await Promise.all([listLeads(filters), countLeads(filters), listAreas()]);
  const query = toQuery(filters);

  return (
    <div>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-zinc-400">
          Search
          <input name="q" defaultValue={filters.q} placeholder="Name, address, type" className={`mt-1 block ${field}`} />
        </label>
        <label className="text-xs text-zinc-400">
          Category
          <select name="category" defaultValue={filters.category ?? ""} className={`mt-1 block ${field}`}>
            <option value="">All</option>
            {CATEGORY_KEYS.map((k) => (
              <option key={k} value={k}>
                {CATEGORIES[k].label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-zinc-400">
          Area
          <select name="area" defaultValue={filters.area ?? ""} className={`mt-1 block ${field}`}>
            <option value="">All</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-zinc-400">
          Contact
          <select name="contact" defaultValue={filters.contact ?? ""} className={`mt-1 block ${field}`}>
            <option value="">Any or none</option>
            <option value="any">Has some contact</option>
            <option value="phone">Has phone</option>
            <option value="email">Has email</option>
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm text-zinc-400">
          <input type="checkbox" name="dismissed" value="1" defaultChecked={filters.dismissed} />
          Show dismissed
        </label>
        <button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-emerald-400">
          Filter
        </button>
        <Link href="/admin/leads" className="pb-2 text-sm text-zinc-400 hover:text-zinc-200">
          Clear
        </Link>
        <a
          href={`/admin/leads/export${query}`}
          className="ml-auto rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-zinc-500"
        >
          Export CSV ({total})
        </a>
      </form>

      <p className="mt-4 text-sm text-zinc-500">
        {total} {filters.dismissed ? "dismissed" : ""} lead{total === 1 ? "" : "s"}
        {rows.length < total ? `, showing the newest ${rows.length}` : ""}. Check each one really has no website before you
        contact it.
      </p>

      {rows.length === 0 ? (
        <p className="mt-10 text-zinc-500">
          Nothing matches.{" "}
          <Link href="/admin" className="text-emerald-400 underline">
            Run a search
          </Link>
          .
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">Business</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Address</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Check</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {rows.map((lead) => {
                const map = mapUrl(lead);
                return (
                  <tr key={lead.id} className="align-top hover:bg-zinc-900/60">
                    <td className="px-4 py-3">
                      <Link href={`/admin/leads/${lead.id}`} className="font-medium hover:text-emerald-400">
                        {lead.name}
                      </Link>
                      <div className="text-xs text-zinc-500">{lead.kind}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-400">
                      {CATEGORIES[lead.category as CategoryKey]?.label ?? lead.category}
                    </td>
                    <td className="px-4 py-3 text-zinc-400">{lead.address ?? <span className="text-zinc-600">{lead.area}</span>}</td>
                    <td className="space-y-0.5 px-4 py-3">
                      {lead.phone && (
                        <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className="block text-emerald-400 hover:underline">
                          {lead.phone}
                        </a>
                      )}
                      {lead.email && (
                        <a href={`mailto:${lead.email}`} className="block text-emerald-400 hover:underline">
                          {lead.email}
                        </a>
                      )}
                      {lead.instagram && <span className="block text-zinc-400">IG {lead.instagram}</span>}
                      {lead.facebook && <span className="block text-zinc-400">FB {lead.facebook}</span>}
                      {!lead.phone && !lead.email && !lead.instagram && !lead.facebook && <span className="text-zinc-600">—</span>}
                    </td>
                    <td className="space-x-3 whitespace-nowrap px-4 py-3">
                      {map && (
                        <a href={map} target="_blank" rel="noreferrer" className="text-zinc-300 hover:underline">
                          Map
                        </a>
                      )}
                      <a href={websiteCheckUrl(lead)} target="_blank" rel="noreferrer" className="text-zinc-300 hover:underline">
                        Search web
                      </a>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <form action={setDismissed.bind(null, lead.id, !lead.dismissed)}>
                        <button type="submit" className="text-xs text-zinc-500 hover:text-zinc-200">
                          {lead.dismissed ? "Restore" : "Dismiss"}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
