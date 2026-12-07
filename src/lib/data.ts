import "server-only";
import { count, desc, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/lib/db";
import type { LeadStatus } from "@/lib/db/schema";

const { leads, messages, sites } = schema;

export type PipelineCounts = { found: number; written: number; sent: number; replies: number; won: number };

/** The four dashboard counters. Each counts leads that reached at least that stage. */
export async function getPipelineCounts(): Promise<PipelineCounts> {
  const db = await getDb();
  const [row] = await db
    .select({
      found: count(),
      written: sql<number>`count(*) filter (where exists (select 1 from "messages" m where m.lead_id = "leads"."id"))`.mapWith(Number),
      sent: count(leads.sentAt),
      replies: count(leads.repliedAt),
      won: sql<number>`count(*) filter (where ${leads.status} = 'won')`.mapWith(Number),
    })
    .from(leads);
  return row ?? { found: 0, written: 0, sent: 0, replies: 0, won: 0 };
}

export async function listLeads(status?: LeadStatus, limit = 200) {
  const db = await getDb();
  return db
    .select({
      id: leads.id,
      name: leads.name,
      category: leads.category,
      kind: leads.kind,
      area: leads.area,
      phone: leads.phone,
      email: leads.email,
      status: leads.status,
      source: leads.source,
      createdAt: leads.createdAt,
      siteSlug: sites.slug,
    })
    .from(leads)
    .leftJoin(sites, eq(sites.leadId, leads.id))
    .where(status ? eq(leads.status, status) : undefined)
    .orderBy(desc(leads.createdAt))
    .limit(limit);
}

export async function getLeadDetail(id: string) {
  const db = await getDb();
  const lead = await db.query.leads.findFirst({ where: eq(leads.id, id) });
  if (!lead) return null;
  const [latestMessage, site] = await Promise.all([
    db.query.messages.findFirst({ where: eq(messages.leadId, id), orderBy: desc(messages.createdAt) }),
    db.query.sites.findFirst({ where: eq(sites.leadId, id) }),
  ]);
  return { lead, latestMessage: latestMessage ?? null, site: site ?? null };
}

export const siteTag = (slug: string) => `site:${slug}`;

/** Public demo page data. Cached per slug and invalidated with updateTag when edited. */
export async function getSiteBySlug(slug: string) {
  "use cache";
  cacheTag(siteTag(slug));
  cacheLife("hours");
  const db = await getDb();
  const site = await db.query.sites.findFirst({ where: eq(sites.slug, slug) });
  return site ? { content: site.content, published: site.published } : null;
}

