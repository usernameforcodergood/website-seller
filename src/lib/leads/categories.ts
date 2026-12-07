/**
 * Business categories the finder can search. Each maps to OpenStreetMap tag
 * filters (Overpass QL) and a Google Places text query.
 */
export const CATEGORIES = {
  food: {
    label: "Food & drink",
    osm: ['nwr["amenity"~"^(restaurant|cafe|bar|pub|fast_food|ice_cream)$"]'],
    googleQuery: "restaurants and cafes",
  },
  beauty: {
    label: "Hair & beauty",
    osm: ['nwr["shop"~"^(hairdresser|beauty|cosmetics|massage|tattoo)$"]'],
    googleQuery: "hair salons and beauty salons",
  },
  retail: {
    label: "Shops",
    osm: ['nwr["shop"]["shop"!~"^(hairdresser|beauty|cosmetics|massage|tattoo|vacant)$"]'],
    googleQuery: "local shops",
  },
  lodging: {
    label: "Rooms & guesthouses",
    osm: ['nwr["tourism"~"^(guest_house|hotel|apartment|hostel|chalet)$"]'],
    googleQuery: "guest houses and rooms to let",
  },
  trades: {
    label: "Trades & workshops",
    osm: ['nwr["craft"]', 'nwr["shop"~"^(car_repair|bicycle|tyres|motorcycle)$"]'],
    googleQuery: "workshops and repair shops",
  },
} as const satisfies Record<string, { label: string; osm: string[]; googleQuery: string }>;

export type CategoryKey = keyof typeof CATEGORIES;

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[];

export function isCategoryKey(value: string): value is CategoryKey {
  return value in CATEGORIES;
}
