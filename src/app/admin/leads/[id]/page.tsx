import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteLead, saveNotes, setDismissed } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth/dal";
import { getLead } from "@/lib/data";
import { CATEGORIES, type CategoryKey } from "@/lib/leads/categories";
import { mapUrl, websiteCheckUrl } from "@/lib/leads/links";

const button = "rounded-lg border border-zinc-700 px-3 py-1.5 text-sm hover:border-zinc-500";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-900" />}>
      <Lead params={params} />
    </Suspense>
  );
}

async function Lead({ params }: { params: PageProps<"/admin/leads/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const lead = await getLead(id);
  if (!lead) notFound();
  const map = mapUrl(lead);

  const facts: Array<[string, React.ReactNode]> = [
    ["Category", CATEGORIES[lead.category as CategoryKey]?.label ?? lead.category],
    ["Type", lead.kind],
    ["Address", lead.address],
    ["Area searched", lead.area],
    ["Phone", lead.phone && <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className="text-emerald-400 hover:underline">{lead.phone}</a>],
    ["Email", lead.email && <a href={`mailto:${lead.email}`} className="text-emerald-400 hover:underline">{lead.email}</a>],
    ["Instagram", lead.instagram],
    ["Facebook", lead.facebook],
    ["Opening hours", lead.openingHours],
    ["Source", `${lead.source === "osm" ? "OpenStreetMap" : lead.source === "google" ? "Google Places" : "Manual"}${lead.externalId ? ` (${lead.externalId})` : ""}`],
    ["Added", lead.createdAt.toLocaleDateString("el-GR")],
  ];

  return (
    <div className="grid gap-6">
      <div>
        <Link href="/admin/leads" className="text-sm text-zinc-500 hover:text-zinc-300">
          ← Leads
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{lead.name}</h1>
          {lead.dismissed && <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-400">dismissed</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          {map && (
            <a href={map} target="_blank" rel="noreferrer" className={button}>
              Open map
            </a>
          )}
          <a href={websiteCheckUrl(lead)} target="_blank" rel="noreferrer" className={button}>
            Check they really have no website
          </a>
          <form action={setDismissed.bind(null, lead.id, !lead.dismissed)}>
            <button type="submit" className={button}>
              {lead.dismissed ? "Restore" : "Dismiss (has a site / not relevant)"}
            </button>
          </form>
        </div>
      </div>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
          {facts
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-zinc-500">{k}</dt>
                <dd className="text-zinc-200">{v}</dd>
              </div>
            ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-lg font-semibold">Notes</h2>
        <form action={saveNotes.bind(null, lead.id)} className="mt-3">
          <textarea
            name="notes"
            rows={3}
            defaultValue={lead.notes ?? ""}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-emerald-500"
          />
          <button type="submit" className={`${button} mt-2`}>
            Save notes
          </button>
        </form>
      </section>

      <form action={deleteLead.bind(null, lead.id)}>
        <button type="submit" className="text-sm text-red-400 hover:text-red-300">
          Delete lead (a later search may add it again; dismiss to keep it out)
        </button>
      </form>
    </div>
  );
}
