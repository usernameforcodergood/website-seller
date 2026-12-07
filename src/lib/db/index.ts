import "server-only";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __db?: Promise<Db> };

async function createDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // `prepare: false` keeps this compatible with transaction-mode poolers (Supabase, Neon pooler).
    return drizzlePostgres(postgres(url, { prepare: false, max: 5 }), { schema });
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is required in production");
  }
  // Local development: embedded Postgres (PGlite) persisted to ./.data, no install needed.
  // The query API is identical, so we expose it through the same type.
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
  const client = new PGlite("./.data/pglite");
  return drizzlePglite(client, { schema }) as unknown as Db;
}

/** Shared database handle. Cached on globalThis so dev hot reloads don't open new connections. */
export function getDb(): Promise<Db> {
  globalForDb.__db ??= createDb();
  return globalForDb.__db;
}

export { schema };
