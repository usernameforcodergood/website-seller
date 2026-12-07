import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createDemoSite, deleteLead, saveNotes, setDoNotContact, setPublished, updateStatus } from "@/app/admin/actions";
import { MessagePanel } from "@/components/admin/message-panel";
import { SiteEditor } from "@/components/admin/site-editor";
import { StatusBadge } from "@/components/admin/status-badge";
import { requireAdmin } from "@/lib/auth/dal";
import { getLeadDetail } from "@/lib/data";
import { contactChannel } from "@/lib/db/schema";
import { emailConfigured, recentSendsForLead, sentInLast24h } from "@/lib/email/send";
import { env } from "@/lib/env";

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
  const detail = await getLeadDetail(id);
  if (!detail) notFound();
  const { lead, latestMessage, site } = detail;
  const canEmail = emailConfigured();
  const [sentLast24h, sends] = await Promise.all([
    canEmail ? sentInLast24h() : Promise.resolve(0),
    recentSendsForLead(lead.id),
  ]);

  const mapsUrl =
    lead.lat != null && lead.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.name} ${lead.lat},${lead.lng}`)}`
      : null;
  const webSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(`${lead.name} ${lead.area ?? ""}`)}`;

  return (
    <div className="grid gap-6">
      <div>
        <Link href="/admin/leads" className="text-sm text-zinc-500 hover:text-zinc-300">
          ← Leads
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{lead.name}</h1>
          <StatusBadge status={lead.status} />
        </div>
        <p className="mt-1 text-sm text-zinc-400">
          {[lead.kind, lead.address, lead.area].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          {lead.phone && <a href={`tel:${lead.phone}`} className="text-emerald-400 hover:underline">{lead.phone}</a>}
          {lead.email && <a href={`mailto:${lead.email}`} className="text-emerald-400 hover:underline">{lead.email}</a>}
          {lead.instagram && <span className="text-zinc-300">IG: {lead.instagram}</span>}
          {lead.facebook && <span className="text-zinc-300">FB: {lead.facebook}</span>}
          {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="text-zinc-400 hover:underline">Map</a>}
          <a href={webSearchUrl} target="_blank" rel="noreferrer" className="text-zinc-400 hover:underline">
            Check they really have no website
          </a>
        </div>
      </div>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-lg font-semibold">Pipeline</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <form action={updateStatus.bind(null, lead.id)} className="flex items-center gap-2">
            <input type="hidden" name="action" value="sent" />
            <select name="channel" defaultValue={lead.sentVia ?? "phone"} className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm">
              {contactChannel.enumValues.map((c) => (
                <option key={c} value={c}>
                  {c.replace("_", " ")}
                </option>
              ))}
            </select>
            <button type="submit" className={button}>Mark sent</button>
          </form>
          <form action={setDoNotContact.bind(null, lead.id, !lead.doNotContact)}>
            <button type="submit" className={`${button} ${lead.doNotContact ? "border-red-800 text-red-300" : ""}`}>
              {lead.doNotContact ? "Do not contact ✓ (undo)" : "Do not contact"}
            </button>
          </form>
          {(["replied", "won", "lost", "reset"] as const).map((action) => (
            <form key={action} action={updateStatus.bind(null, lead.id)}>
              <input type="hidden" name="action" value={action} />
              <button type="submit" className={button}>
                {action === "replied" ? "They replied" : action === "won" ? "Won" : action === "lost" ? "Lost" : "Reset"}
              </button>
            </form>
          ))}
        </div>
        <p className="mt-3 text-xs text-zinc-500">
          {lead.sentAt && <>Sent {lead.sentAt.toLocaleDateString("el-GR")} via {lead.sentVia?.replace("_", " ")}. </>}
          {lead.repliedAt && <>Replied {lead.repliedAt.toLocaleDateString("el-GR")}.</>}
        </p>
      </section>

      <MessagePanel
        leadId={lead.id}
        email={lead.email}
        message={latestMessage}
        aiEnabled={Boolean(process.env.ANTHROPIC_API_KEY)}
        sending={{
          enabled: canEmail,
          sentLast24h,
          dailyLimit: env().DAILY_SEND_LIMIT,
          alreadySent: Boolean(lead.sentAt),
          doNotContact: lead.doNotContact,
        }}
      />

      {sends.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-lg font-semibold">Email log</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {sends.map((s) => (
              <li key={s.id} className="flex flex-wrap gap-x-3 text-zinc-400">
                <span>{s.createdAt.toLocaleString("el-GR")}</span>
                <span className={s.status === "sent" ? "text-emerald-400" : s.status === "failed" ? "text-red-400" : "text-amber-300"}>
                  {s.status}
                </span>
                <span>to {s.toAddress}</span>
                <span className="text-zinc-500">“{s.subject}”</span>
                {s.error && <span className="w-full text-red-400/80">{s.error}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Demo site</h2>
          {site && (
            <div className="flex items-center gap-3 text-sm">
              <a href={`/s/${site.slug}`} target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">
                Open /s/{site.slug}
              </a>
              <form action={setPublished.bind(null, lead.id, !site.published)}>
                <button type="submit" className={button}>
                  {site.published ? "Unpublish" : "Publish (paid customer)"}
                </button>
              </form>
            </div>
          )}
        </div>
        {site ? (
          <div className="mt-4">
            <SiteEditor key={`${site.id}:${latestMessage?.id ?? ""}`} leadId={lead.id} content={site.content} />
          </div>
        ) : (
          <form action={createDemoSite.bind(null, lead.id)} className="mt-4">
            <p className="text-sm text-zinc-400">
              Drafting a message creates the demo automatically. You can also create it now and edit it by hand.
            </p>
            <button type="submit" className={`${button} mt-3`}>Create demo site</button>
          </form>
        )}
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
          <button type="submit" className={`${button} mt-2`}>Save notes</button>
        </form>
      </section>

      <form action={deleteLead.bind(null, lead.id)}>
        <button type="submit" className="text-sm text-red-400 hover:text-red-300">
          Delete lead and its demo site
        </button>
      </form>
    </div>
  );
}
