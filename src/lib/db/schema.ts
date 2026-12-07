import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const leadSource = pgEnum("lead_source", ["osm", "google", "manual"]);

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: leadSource("source").notNull(),
    /** Id in the source system (OSM "node/123", Google place id). Null for manual leads. */
    externalId: text("external_id"),
    name: text("name").notNull(),
    /** Our category preset key, e.g. "food", "beauty". */
    category: text("category").notNull(),
    /** Raw type from the source, e.g. "cafe", "hairdresser". */
    kind: text("kind"),
    address: text("address"),
    /** The area that was searched when this lead was found. */
    area: text("area"),
    phone: text("phone"),
    email: text("email"),
    instagram: text("instagram"),
    facebook: text("facebook"),
    openingHours: text("opening_hours"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    notes: text("notes"),
    /**
     * Hidden from the list (it has a website after all, closed down, not relevant).
     * Kept rather than deleted so the next search doesn't add it again.
     */
    dismissed: boolean("dismissed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex("leads_source_external_id_uq")
      .on(t.source, t.externalId)
      .where(sql`${t.externalId} is not null`),
    index("leads_category_idx").on(t.category),
    index("leads_created_at_idx").on(t.createdAt),
  ],
);

export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
