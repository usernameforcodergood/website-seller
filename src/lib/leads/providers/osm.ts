import { CATEGORIES, type CategoryKey } from "../categories";
import type { FoundBusiness, SearchParams } from "./types";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
/** Public Overpass instances, tried in order: the main one is often overloaded or down. */
export const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

type OsmElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const WEBSITE_TAGS = ["website", "contact:website", "url", "brand:website"];

export function buildOverpassQuery(
  category: CategoryKey,
  center: { lat: number; lng: number },
  radiusMeters: number,
  limit: number,
): string {
  const around = `(around:${Math.round(radiusMeters)},${center.lat},${center.lng})`;
  const filters = CATEGORIES[category].osm.map((f) => `  ${f}["name"]${around};`).join("\n");
  return `[out:json][timeout:60];\n(\n${filters}\n);\nout center tags ${Math.max(1, Math.floor(limit * 3))};`;
}

function first(tags: Record<string, string>, keys: string[]): string | null {
  for (const key of keys) {
    const value = tags[key]?.trim();
    if (value) return value;
  }
  return null;
}

function formatAddress(tags: Record<string, string>): string | null {
  const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
  const city = [tags["addr:postcode"], tags["addr:city"]].filter(Boolean).join(" ");
  const full = [street, city].filter(Boolean).join(", ");
  return full || tags["addr:full"] || null;
}

/** Normalises one Overpass element. Returns null for elements we can't use. */
export function parseOsmElement(el: OsmElement, category: CategoryKey): FoundBusiness | null {
  const tags = el.tags ?? {};
  const name = tags["name:el"] ?? tags.name;
  if (!name) return null;
  const lat = el.lat ?? el.center?.lat ?? null;
  const lng = el.lon ?? el.center?.lon ?? null;
  return {
    source: "osm",
    externalId: `${el.type}/${el.id}`,
    name: name.trim(),
    category,
    kind: tags.amenity ?? tags.shop ?? tags.tourism ?? tags.craft ?? null,
    address: formatAddress(tags),
    phone: first(tags, ["phone", "contact:phone", "mobile", "contact:mobile"]),
    email: first(tags, ["email", "contact:email"]),
    instagram: first(tags, ["contact:instagram", "instagram"]),
    facebook: first(tags, ["contact:facebook", "facebook"]),
    openingHours: tags.opening_hours ?? null,
    lat,
    lng,
    hasWebsite: WEBSITE_TAGS.some((k) => Boolean(tags[k]?.trim())),
  };
}

/** fetch() that turns network failures into a readable message. */
async function osmFetch(url: string | URL, init: RequestInit, service: string): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(70_000) });
  } catch {
    throw new Error(`Couldn't reach ${service}. Check your connection and try again.`);
  }
}

async function geocode(area: string, userAgent: string): Promise<{ lat: number; lng: number }> {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("q", area);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  const res = await osmFetch(url, { headers: { "User-Agent": userAgent, "Accept-Language": "el,en" } }, "OpenStreetMap search");
  if (!res.ok) throw new Error(`Nominatim returned ${res.status}`);
  const results = (await res.json()) as Array<{ lat: string; lon: string }>;
  const hit = results[0];
  if (!hit) throw new Error(`Couldn't find the area "${area}" on OpenStreetMap`);
  return { lat: Number(hit.lat), lng: Number(hit.lon) };
}

/**
 * Runs an Overpass query, moving on to the next instance when one is unreachable,
 * rate-limited (429) or failing (5xx). A 4xx other than 429 means the query is bad, so it stops.
 */
export async function queryOverpass(
  query: string,
  userAgent: string,
  urls: string[] = OVERPASS_URLS,
): Promise<{ elements?: OsmElement[] }> {
  const failures: string[] = [];
  for (const url of urls) {
    const host = new URL(url).host;
    let res: Response;
    try {
      res = await osmFetch(
        url,
        {
          method: "POST",
          headers: { "User-Agent": userAgent, "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ data: query }),
        },
        host,
      );
    } catch {
      failures.push(`${host} unreachable`);
      continue;
    }
    // Overpass reports some server-side errors as an HTML page with status 200.
    if (res.ok && res.headers.get("content-type")?.includes("json")) {
      return (await res.json()) as { elements?: OsmElement[] };
    }
    if (res.ok) {
      failures.push(`${host} sent an error page`);
      continue;
    }
    if (res.status !== 429 && res.status < 500) throw new Error(`Overpass (${host}) returned ${res.status}`);
    failures.push(`${host} returned ${res.status}`);
  }
  throw new Error(`All Overpass servers failed: ${failures.join(", ")}. Try again in a few minutes.`);
}

/**
 * Finds named businesses in a category around a place, using free OpenStreetMap data.
 * Coverage in Greece is uneven: a missing website tag doesn't prove the business has
 * no site, so the dashboard asks you to check before you pitch.
 */
export async function searchOsm(params: SearchParams, userAgent: string): Promise<FoundBusiness[]> {
  const center = await geocode(params.area, userAgent);
  const query = buildOverpassQuery(params.category, center, params.radiusMeters, params.limit);
  const data = await queryOverpass(query, userAgent);
  return (data.elements ?? [])
    .map((el) => parseOsmElement(el, params.category))
    .filter((b): b is FoundBusiness => b !== null);
}
