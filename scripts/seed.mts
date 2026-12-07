/**
 * Adds three obviously fake sample leads to the LOCAL PGlite database so you can
 * click through the dashboard without calling any map API. Refuses to run
 * against DATABASE_URL so it never touches a real database.
 */
if (process.env.DATABASE_URL) {
  console.error("Refusing to seed: DATABASE_URL is set. The seed is for the local PGlite database only.");
  process.exit(1);
}

const { PGlite } = await import("@electric-sql/pglite");
const { drizzle } = await import("drizzle-orm/pglite");
const { leads } = await import("../src/lib/db/schema");

const client = new PGlite("./.data/pglite");
const db = drizzle(client);

await db
  .insert(leads)
  .values([
    { source: "manual", name: "Καφενείο Δείγμα", category: "food", kind: "cafe", area: "Sample area", address: "Οδός Δείγματος 1", phone: "+30 2310 000001", openingHours: "Mo-Su 08:00-23:00" },
    { source: "manual", name: "Κομμωτήριο Δείγμα", category: "beauty", kind: "hairdresser", area: "Sample area", phone: "+30 2310 000002" },
    { source: "manual", name: "Δωμάτια Δείγμα", category: "lodging", kind: "guest_house", area: "Sample area", email: "sample@example.com" },
  ]);

await client.close();
console.log("Added 3 sample leads.");
