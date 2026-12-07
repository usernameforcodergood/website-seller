import "server-only";
import { and, asc, count, desc, eq, ilike, isNotNull, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { isCategoryKey, type CategoryKey } from "@/lib/leads/categories";

const { leads } = schema;

export type LeadFilters = {
  category?: CategoryKey;
  area?: string;
  /** Free-text match on name, address or type. */
  q?: string;
  contact?: "phone" | "email" | "any";
  dismissed?: boolean;
};

/** Reads filters from URL search params, ignoring anything unexpected. */
export function parseFilters(params: Record<string, string | string[] | undefined>): LeadFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const category = one("category");
  const contact = one("contact");
  return {
    category: category && isCategoryKey(category) ? category : undefined,
    area: one("area")?.slice(0, 100),
    q: one("q")?.slice(0, 100),
    contact: contact === "phone" || contact === "email" || contact === "any" ? contact : undefined,
    dismissed: one("dismissed") === "1",
  };
}

/** Escapes LIKE wildcards so user input is matched literally. */
function likePattern(input: string): string {
  return `%${input.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

function whereFor(f: LeadFilters): SQL | undefined {
  const conditions: SQL[] = [eq(leads.dismissed, f.dismissed ?? false)];
  if (f.category) conditions.push(eq(leads.category, f.category));
  if (f.area) conditions.push(eq(leads.area, f.area));
  if (f.q) {
    const p = likePattern(f.q);
    conditions.push(or(ilike(leads.name, p), ilike(leads.address, p), ilike(leads.kind, p))!);
  }
  if (f.contact === "phone") conditions.push(isNotNull(leads.phone));
  if (f.contact === "email") conditions.push(isNotNull(leads.email));
  if (f.contact === "any") {
    conditions.push(or(isNotNull(leads.phone), isNotNull(leads.email), isNotNull(leads.instagram), isNotNull(leads.facebook))!);
  }
  return and(...conditions);
}

export async function listLeads(filters: LeadFilters, limit = 500) {
  const db = await getDb();
  return db.select().from(leads).where(whereFor(filters)).orderBy(desc(leads.createdAt), asc(leads.name)).limit(limit);
}

export async function countLeads(filters: LeadFilters): Promise<number> {
  const db = await getDb();
  const [row] = await db.select({ n: count() }).from(leads).where(whereFor(filters));
  return row?.n ?? 0;
}

/** Areas that have been searched, for the filter dropdown. */
export async function listAreas(): Promise<string[]> {
  const db = await getDb();
  const rows = await db
    .selectDistinct({ area: leads.area })
    .from(leads)
    .where(isNotNull(leads.area))
    .orderBy(asc(leads.area));
  return rows.map((r) => r.area!).filter(Boolean);
}

export type Stats = { total: number; withPhone: number; withEmail: number; addedThisWeek: number };

export async function getStats(): Promise<Stats> {
  const db = await getDb();
  const [row] = await db
    .select({
      total: count(),
      withPhone: count(leads.phone),
      withEmail: count(leads.email),
      addedThisWeek: sql<number>`count(*) filter (where ${leads.createdAt} > now() - interval '7 days')`.mapWith(Number),
    })
    .from(leads)
    .where(eq(leads.dismissed, false));
  return row ?? { total: 0, withPhone: 0, withEmail: 0, addedThisWeek: 0 };
}

export async function getLead(id: string) {
  const db = await getDb();
  return (await db.query.leads.findFirst({ where: eq(leads.id, id) })) ?? null;
}
