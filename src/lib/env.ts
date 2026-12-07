import "server-only";
import { z } from "zod";

/**
 * Server environment, validated on first use (not at import time) so that
 * `next build` works without production secrets present.
 */
const schema = z.object({
  /** postgres://... in production. Leave unset locally to use the embedded PGlite database in ./.data */
  DATABASE_URL: z.string().optional(),
  /** At least 32 characters. Encrypts the admin session cookie. */
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  /** Output of `npm run hash-password`. */
  ADMIN_PASSWORD_HASH: z.string().regex(/^scrypt:/, "ADMIN_PASSWORD_HASH must come from npm run hash-password"),
  GOOGLE_PLACES_API_KEY: z.string().optional(),
  /** Identifies this app to OpenStreetMap's Nominatim/Overpass, as their usage policies require. */
  OSM_USER_AGENT: z.string().default("website-seller-lead-finder/0.1"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
      throw new Error(`Invalid environment configuration:\n${issues}`);
    }
    cached = parsed.data;
  }
  return cached;
}
