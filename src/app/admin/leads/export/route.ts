import { readSession } from "@/lib/auth/session";
import { listLeads, parseFilters } from "@/lib/data";
import { CATEGORIES, type CategoryKey } from "@/lib/leads/categories";
import { toCsv } from "@/lib/leads/csv";
import { mapUrl } from "@/lib/leads/links";

const HEADERS = [
  "Name",
  "Category",
  "Type",
  "Address",
  "Area",
  "Phone",
  "Email",
  "Instagram",
  "Facebook",
  "Opening hours",
  "Map",
  "Notes",
  "Source",
  "Added",
];

/** CSV of the leads matching the same filters as the list page. */
export async function GET(request: Request) {
  if (!(await readSession()).admin) return new Response("Unauthorized", { status: 401 });

  const url = new URL(request.url);
  const filters = parseFilters(Object.fromEntries(url.searchParams));
  const rows = await listLeads(filters, 10_000);

  const csv = toCsv(
    HEADERS,
    rows.map((l) => [
      l.name,
      CATEGORIES[l.category as CategoryKey]?.label ?? l.category,
      l.kind,
      l.address,
      l.area,
      l.phone,
      l.email,
      l.instagram,
      l.facebook,
      l.openingHours,
      mapUrl(l),
      l.notes,
      l.source,
      l.createdAt.toISOString().slice(0, 10),
    ]),
  );

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
