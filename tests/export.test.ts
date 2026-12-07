import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/leads/csv";
import { mapUrl, websiteCheckUrl } from "@/lib/leads/links";

describe("csv", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvCell('Τσιμισκή 10, "Κέντρο"')).toBe('"Τσιμισκή 10, ""Κέντρο"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
    expect(csvCell(null)).toBe("");
  });
  it("neutralises formula injection", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });
  it("adds a BOM and CRLF line endings", () => {
    const csv = toCsv(["Name", "Phone"], [["Φούρνος", "2310 000000"]]);
    expect(csv.startsWith("﻿Name,Phone\r\n")).toBe(true);
    expect(csv.endsWith("Φούρνος,2310 000000\r\n")).toBe(true);
  });
});

describe("links", () => {
  const lead = { name: "Φούρνος", area: "Κέντρο", address: null, lat: 40.6, lng: 22.9 };
  it("builds a map link from coordinates", () => {
    expect(mapUrl(lead)).toContain("40.6,22.9");
  });
  it("falls back to name and area without coordinates", () => {
    expect(mapUrl({ ...lead, lat: null, lng: null })).toContain(encodeURIComponent("Φούρνος Κέντρο"));
    expect(mapUrl({ name: "", area: null, address: null, lat: null, lng: null })).toBeNull();
  });
  it("searches the web for the business", () => {
    expect(websiteCheckUrl(lead)).toBe(`https://www.google.com/search?q=${encodeURIComponent("Φούρνος Κέντρο")}`);
  });
});
