/**
 * Applies the SQL migrations in ./drizzle to DATABASE_URL, or to the local PGlite
 * database in ./.data when DATABASE_URL is unset.
 */
import { mkdirSync } from "node:fs";

const url = process.env.DATABASE_URL;

if (url) {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  const sql = postgres(url, { max: 1 });
  await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
  await sql.end();
} else {
  mkdirSync("./.data", { recursive: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite("./.data/pglite");
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  await client.close();
}

console.log("Migrations applied.");
