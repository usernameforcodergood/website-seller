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
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-opus-5-5"),
  GOOGLE_PLACES_API_KEY: z.string().optional(),
  /** Identifies this app to OpenStreetMap's Nominatim/Overpass, as their usage policies require. */
  OSM_USER_AGENT: z.string().default("website-seller-lead-finder/0.1"),
  /** Who the pitch is signed by and how the demo footer credits you. */
  SELLER_NAME: z.string().default("Website Seller"),
  SELLER_CONTACT: z.string().optional(),
  /** SMTP server for one-click sending (Resend, Brevo, Zoho, Gmail app password...). Sending is off unless all are set. */
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  /** Refuse to send without STARTTLS on non-465 ports. Only turn off for a local test server. */
  SMTP_REQUIRE_TLS: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
  /** e.g. "Nikos Web <nikos@yourdomain.gr>". Use a domain you control with SPF/DKIM set up. */
  MAIL_FROM: z.string().optional(),
  /** Where replies go, if not MAIL_FROM. */
  MAIL_REPLY_TO: z.string().optional(),
  /** Max emails the app will send in any rolling 24 hours. */
  DAILY_SEND_LIMIT: z.coerce.number().int().min(1).max(500).default(20),
  /** Public base URL used in pitch messages, e.g. https://demo.example.gr */
  PUBLIC_BASE_URL: z.string().url().default("http://localhost:3000"),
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
