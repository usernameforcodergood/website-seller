import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { SiteContent } from "@/lib/sites/content";

export const leadSource = pgEnum("lead_source", ["osm", "google", "manual"]);

/**
 * Pipeline stage. Mirrors the dashboard: found -> written -> sent -> replied,
 * plus the two outcomes once a conversation has happened.
 */
export const leadStatus = pgEnum("lead_status", [
  "found",
  "written",
  "sent",
  "replied",
  "won",
  "lost",
]);

export const contactChannel = pgEnum("contact_channel", [
  "email",
  "phone",
  "in_person",
  "instagram",
  "facebook",
  "other",
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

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
    area: text("area"),
    phone: text("phone"),
    email: text("email"),
    instagram: text("instagram"),
    facebook: text("facebook"),
    openingHours: text("opening_hours"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    status: leadStatus("status").notNull().default("found"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    sentVia: contactChannel("sent_via"),
    repliedAt: timestamp("replied_at", { withTimezone: true }),
    notes: text("notes"),
    /** Set when the business asked not to be contacted. Blocks sending for good. */
    doNotContact: boolean("do_not_contact").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("leads_source_external_id_uq")
      .on(t.source, t.externalId)
      .where(sql`${t.externalId} is not null`),
    index("leads_status_idx").on(t.status),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    subject: text("subject"),
    body: text("body").notNull(),
    /** Model id that drafted it, or null if written by hand. */
    model: text("model"),
    ...timestamps,
  },
  (t) => [index("messages_lead_id_idx").on(t.leadId)],
);

export const sites = pgTable("sites", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .unique()
    .references(() => leads.id, { onDelete: "cascade" }),
  /** Public path segment: /s/<slug>. Contains a random suffix so demos aren't guessable. */
  slug: text("slug").notNull().unique(),
  content: jsonb("content").$type<SiteContent>().notNull(),
  /** Demos are hidden from search engines until the customer has paid. */
  published: boolean("published").notNull().default(false),
  ...timestamps,
});

export const emailSendStatus = pgEnum("email_send_status", ["sending", "sent", "failed"]);

/** One row per email the app tried to send. Also the source for the daily cap. */
export const emailSends = pgTable(
  "email_sends",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "set null" }),
    toAddress: text("to_address").notNull(),
    subject: text("subject").notNull(),
    status: emailSendStatus("status").notNull().default("sending"),
    /** Message-ID returned by the SMTP server. */
    providerMessageId: text("provider_message_id"),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("email_sends_created_at_idx").on(t.createdAt), index("email_sends_lead_id_idx").on(t.leadId)],
);

export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type Site = typeof sites.$inferSelect;
export type LeadStatus = (typeof leadStatus.enumValues)[number];
export type ContactChannel = (typeof contactChannel.enumValues)[number];
export type EmailSend = typeof emailSends.$inferSelect;
