import { CATEGORIES } from "../categories";
import type { FoundBusiness, SearchParams } from "./types";

const SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.websiteUri",
  "places.location",
  "places.primaryType",
].join(",");

export type GooglePlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  websiteUri?: string;
  location?: { latitude: number; longitude: number };
  primaryType?: string;
};

export function parseGooglePlace(place: GooglePlace, category: FoundBusiness["category"]): FoundBusiness | null {
  const name = place.displayName?.text?.trim();
  if (!name) return null;
  return {
    source: "google",
    externalId: place.id,
    name,
    category,
    kind: place.primaryType ?? null,
    address: place.formattedAddress ?? null,
    phone: place.nationalPhoneNumber ?? null,
    email: null,
    instagram: null,
    facebook: null,
    openingHours: null,
    lat: place.location?.latitude ?? null,
    lng: place.location?.longitude ?? null,
    hasWebsite: Boolean(place.websiteUri),
  };
}

/**
 * Google Places API (New) Text Search. Paid per request: set a budget alert in
 * Google Cloud. Read the Maps Platform terms on storing Places content before
 * keeping these records long term.
 */
export async function searchGoogle(params: SearchParams, apiKey: string): Promise<FoundBusiness[]> {
  const results: FoundBusiness[] = [];
  let pageToken: string | undefined;
  do {
    const res = await fetch(SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": `${FIELD_MASK},nextPageToken`,
      },
      body: JSON.stringify({
        textQuery: `${CATEGORIES[params.category].googleQuery} in ${params.area}`,
        languageCode: "el",
        pageSize: 20,
        pageToken,
      }),
    });
    if (!res.ok) throw new Error(`Google Places returned ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as { places?: GooglePlace[]; nextPageToken?: string };
    for (const place of data.places ?? []) {
      const parsed = parseGooglePlace(place, params.category);
      if (parsed) results.push(parsed);
    }
    pageToken = data.nextPageToken;
  } while (pageToken && results.length < params.limit * 3);
  return results;
}
