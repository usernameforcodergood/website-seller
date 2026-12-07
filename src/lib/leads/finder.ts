import "server-only";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { searchGoogle } from "./providers/google";
import { searchOsm } from "./providers/osm";
import type { FoundBusiness, SearchParams } from "./providers/types";

export type FinderResult = {
  scanned: number;
  withoutWebsite: number;
  added: number;
};

export type Provider = "osm" | "google";

/** Keeps businesses with no website, de-duplicated by source id, capped at `limit`. */
export function selectLeads(found: FoundBusiness[], limit: number): FoundBusiness[] {
  const seen = new Set<string>();
  const out: FoundBusiness[] = [];
  for (const b of found) {
    if (b.hasWebsite || seen.has(b.externalId)) continue;
    seen.add(b.externalId);
    out.push(b);
    if (out.length >= limit) break;
  }
  return out;
}

export async function findLeads(provider: Provider, params: SearchParams): Promise<FinderResult> {
  const config = env();
  let found: FoundBusiness[];
  if (provider === "google") {
    if (!config.GOOGLE_PLACES_API_KEY) throw new Error("GOOGLE_PLACES_API_KEY is not set");
    found = await searchGoogle(params, config.GOOGLE_PLACES_API_KEY);
  } else {
    found = await searchOsm(params, config.OSM_USER_AGENT);
  }

  const candidates = selectLeads(found, params.limit);
  let added = 0;
  if (candidates.length > 0) {
    const db = await getDb();
    const inserted = await db
      .insert(schema.leads)
      .values(
        candidates.map((b) => ({
          source: b.source,
          externalId: b.externalId,
          name: b.name,
          category: b.category,
          kind: b.kind,
          address: b.address,
          phone: b.phone,
          email: b.email,
          instagram: b.instagram,
          facebook: b.facebook,
          openingHours: b.openingHours,
          lat: b.lat,
          lng: b.lng,
          area: params.area,
        })),
      )
      .onConflictDoNothing()
      .returning({ id: schema.leads.id });
    added = inserted.length;
  }

  return {
    scanned: found.length,
    withoutWebsite: candidates.length,
    added,
  };
}
