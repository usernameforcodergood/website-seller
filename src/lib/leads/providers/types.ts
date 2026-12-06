import type { CategoryKey } from "../categories";

/** A business found by a provider, normalised before it goes into the database. */
export type FoundBusiness = {
  source: "osm" | "google";
  externalId: string;
  name: string;
  category: CategoryKey;
  kind: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  instagram: string | null;
  facebook: string | null;
  openingHours: string | null;
  lat: number | null;
  lng: number | null;
  /** True if the source says the business already has a website. Those are dropped. */
  hasWebsite: boolean;
};

export type SearchParams = {
  area: string;
  category: CategoryKey;
  radiusMeters: number;
  limit: number;
};
