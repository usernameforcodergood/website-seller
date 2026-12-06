import { describe, expect, it } from "vitest";
import { defaultSiteContent, demoSlug, siteContentSchema, slugify } from "@/lib/sites/content";

describe("slugify", () => {
  it("transliterates Greek", () => {
    expect(slugify("Καφενείο Η Ωραία Θέα")).toBe("kafeneio-i-oraia-thea");
  });
  it("never returns an empty slug", () => {
    expect(slugify("!!!")).toBe("site");
  });
  it("adds the random suffix", () => {
    expect(demoSlug("Φούρνος", () => "ab12cd34")).toBe("fournos-ab12cd34");
  });
});

describe("defaultSiteContent", () => {
  it("produces valid content for every category", () => {
    for (const category of ["food", "beauty", "retail", "lodging", "trades"] as const) {
      const content = defaultSiteContent({
        name: "Test",
        category,
        address: null,
        phone: "2310000000",
        email: null,
        openingHours: "Mo-Fr 09:00-17:00",
      });
      expect(siteContentSchema.safeParse(content).success).toBe(true);
    }
  });
});
