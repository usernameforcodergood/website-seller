import { describe, expect, it } from "vitest";
import { buildOverpassQuery, parseOsmElement } from "@/lib/leads/providers/osm";
import { parseGooglePlace } from "@/lib/leads/providers/google";
import { selectLeads } from "@/lib/leads/finder";

describe("buildOverpassQuery", () => {
  it("filters named businesses around the centre", () => {
    const q = buildOverpassQuery("food", { lat: 40.63, lng: 22.94 }, 1500, 30);
    expect(q).toContain('["name"](around:1500,40.63,22.94)');
    expect(q).toContain("amenity");
    expect(q).toMatch(/out center tags 90;$/);
  });
});

describe("parseOsmElement", () => {
  it("normalises tags and flags existing websites", () => {
    const b = parseOsmElement(
      {
        type: "way",
        id: 42,
        center: { lat: 1, lon: 2 },
        tags: {
          name: "Kafeneio",
          "name:el": "Καφενείο",
          amenity: "cafe",
          "addr:street": "Τσιμισκή",
          "addr:housenumber": "10",
          "addr:city": "Θεσσαλονίκη",
          "contact:phone": "+30 2310 000000",
          "contact:website": "https://example.gr",
        },
      },
      "food",
    );
    expect(b).toMatchObject({
      externalId: "way/42",
      name: "Καφενείο",
      kind: "cafe",
      address: "Τσιμισκή 10, Θεσσαλονίκη",
      phone: "+30 2310 000000",
      lat: 1,
      lng: 2,
      hasWebsite: true,
    });
  });

  it("drops unnamed elements", () => {
    expect(parseOsmElement({ type: "node", id: 1, tags: { amenity: "cafe" } }, "food")).toBeNull();
  });
});

describe("parseGooglePlace", () => {
  it("maps fields and website presence", () => {
    const b = parseGooglePlace({ id: "abc", displayName: { text: "Φούρνος" }, websiteUri: undefined }, "retail");
    expect(b).toMatchObject({ source: "google", externalId: "abc", name: "Φούρνος", hasWebsite: false });
  });
});

describe("selectLeads", () => {
  const base = parseOsmElement({ type: "node", id: 1, tags: { name: "A" } }, "food")!;
  it("keeps only businesses without a website, de-duplicated and capped", () => {
    const found = [
      { ...base, externalId: "node/1" },
      { ...base, externalId: "node/1" },
      { ...base, externalId: "node/2", hasWebsite: true },
      { ...base, externalId: "node/3" },
      { ...base, externalId: "node/4" },
    ];
    expect(selectLeads(found, 2).map((b) => b.externalId)).toEqual(["node/1", "node/3"]);
  });
});
