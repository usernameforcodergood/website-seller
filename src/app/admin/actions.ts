"use server";

import { randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { draftPitch, PitchError } from "@/lib/ai/pitch";
import { requireAdmin } from "@/lib/auth/dal";
import { siteTag } from "@/lib/data";
import { getDb, schema } from "@/lib/db";
import { contactChannel } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { CATEGORY_KEYS } from "@/lib/leads/categories";
import { sendLeadEmail } from "@/lib/email/send";
import { findLeads } from "@/lib/leads/finder";
import { defaultSiteContent, demoSlug, siteContentSchema } from "@/lib/sites/content";
import type { CategoryKey } from "@/lib/leads/categories";

const { leads, messages, sites } = schema;

export type ActionState = { ok?: string; error?: string };

const uuid = z.string().uuid();

function errorMessage(err: unknown): string {
  if (err instanceof PitchError) return err.message;
  if (err instanceof Error) {
    console.error(err);
    return err.message.startsWith("Invalid environment") ? "Server is missing configuration. Check .env.local." : err.message;
  }
  return "Something went wrong.";
}

/* ----------------------------- Finder ----------------------------- */

const finderSchema = z.object({
  provider: z.enum(["osm", "google"]),
  area: z.string().trim().min(2).max(100),
  category: z.enum(CATEGORY_KEYS as [CategoryKey, ...CategoryKey[]]),
  radiusKm: z.coerce.number().min(0.2).max(20),
  limit: z.coerce.number().int().min(1).max(100),
});

export async function runFinder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = finderSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Check the search fields." };
  const { provider, area, category, radiusKm, limit } = parsed.data;
  try {
    const result = await findLeads(provider, { area, category, radiusMeters: radiusKm * 1000, limit });
    refresh();
    return {
      ok: `Scanned ${result.scanned} businesses, ${result.withoutWebsite} had no website listed, ${result.added} new leads added.`,
    };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

/* ----------------------------- Sites ----------------------------- */

async function ensureSite(leadId: string) {
  const db = await getDb();
  const existing = await db.query.sites.findFirst({ where: eq(sites.leadId, leadId) });
  if (existing) return existing;
  const lead = await db.query.leads.findFirst({ where: eq(leads.id, leadId) });
  if (!lead) throw new Error("Lead not found");
  const [created] = await db
    .insert(sites)
    .values({
      leadId,
      slug: demoSlug(lead.name, () => randomBytes(4).toString("hex")),
      content: defaultSiteContent({ ...lead, category: lead.category as CategoryKey }),
    })
    .returning();
  return created!;
}

export async function createDemoSite(leadId: string): Promise<void> {
  await requireAdmin();
  uuid.parse(leadId);
  await ensureSite(leadId);
  refresh();
}

export async function updateSite(leadId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  uuid.parse(leadId);
  const raw = Object.fromEntries(formData);
  const parsed = siteContentSchema.safeParse({
    ...raw,
    services: String(raw.services ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }
  const db = await getDb();
  const [site] = await db.update(sites).set({ content: parsed.data }).where(eq(sites.leadId, leadId)).returning();
  if (!site) return { error: "Create the demo site first." };
  updateTag(siteTag(site.slug));
  return { ok: "Saved." };
}

export async function setPublished(leadId: string, published: boolean): Promise<void> {
  await requireAdmin();
  uuid.parse(leadId);
  const db = await getDb();
  const [site] = await db.update(sites).set({ published }).where(eq(sites.leadId, leadId)).returning();
  if (site) updateTag(siteTag(site.slug));
}

/* ----------------------------- Messages ----------------------------- */

export async function draftMessage(leadId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  uuid.parse(leadId);
  const language = formData.get("language") === "en" ? "en" : "el";
  try {
    const db = await getDb();
    const site = await ensureSite(leadId);
    const lead = await db.query.leads.findFirst({ where: eq(leads.id, leadId) });
    if (!lead) return { error: "Lead not found." };

    const demoUrl = new URL(`/s/${site.slug}`, env().PUBLIC_BASE_URL).toString();
    const draft = await draftPitch(lead, demoUrl, language);

    await db.insert(messages).values({ leadId, subject: draft.subject, body: draft.message, model: draft.model });
    await db
      .update(sites)
      .set({
        content: {
          ...site.content,
          tagline: draft.tagline.slice(0, 160),
          about: draft.about.slice(0, 1500),
          services: draft.services.map((s) => s.slice(0, 80)),
          lang: language,
        },
      })
      .where(eq(sites.id, site.id));
    if (lead.status === "found") await db.update(leads).set({ status: "written" }).where(eq(leads.id, leadId));
    updateTag(siteTag(site.slug));
    return { ok: "Draft written. Read it before you send it." };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

const messageSchema = z.object({
  subject: z.string().trim().max(200),
  body: z.string().trim().min(1).max(5000),
});

export async function saveMessage(leadId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  uuid.parse(leadId);
  const parsed = messageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "The message can't be empty." };
  await storeMessage(leadId, parsed.data.subject, parsed.data.body);
  refresh();
  return { ok: "Saved." };
}

/** Saves a new version of the message if it changed, and moves a fresh lead to "written". */
async function storeMessage(leadId: string, subject: string, body: string) {
  const db = await getDb();
  const latest = await db.query.messages.findFirst({
    where: eq(messages.leadId, leadId),
    orderBy: desc(messages.createdAt),
  });
  if (!latest || latest.body !== body || (latest.subject ?? "") !== subject) {
    await db.insert(messages).values({ leadId, subject: subject || null, body, model: null });
  }
  await db
    .update(leads)
    .set({ status: "written" })
    .where(and(eq(leads.id, leadId), eq(leads.status, "found")));
}

/** One-click send of what's in the editor right now. Saves edits first so the log matches what went out. */
export async function sendEmail(leadId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  uuid.parse(leadId);
  const parsed = messageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "The message can't be empty." };
  try {
    await storeMessage(leadId, parsed.data.subject, parsed.data.body);
    const result = await sendLeadEmail(leadId);
    refresh();
    return result.ok ? { ok: `Sent to ${result.to}.` } : { error: result.error };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

export async function setDoNotContact(leadId: string, value: boolean): Promise<void> {
  await requireAdmin();
  uuid.parse(leadId);
  const db = await getDb();
  await db
    .update(leads)
    .set(value ? { doNotContact: true, status: "lost" } : { doNotContact: false })
    .where(eq(leads.id, leadId));
  refresh();
}

/* ----------------------------- Pipeline ----------------------------- */

const statusSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sent"), channel: z.enum(contactChannel.enumValues) }),
  z.object({ action: z.literal("replied") }),
  z.object({ action: z.literal("won") }),
  z.object({ action: z.literal("lost") }),
  z.object({ action: z.literal("reset") }),
]);

export async function updateStatus(leadId: string, formData: FormData): Promise<void> {
  await requireAdmin();
  uuid.parse(leadId);
  const input = statusSchema.parse(Object.fromEntries(formData));
  const db = await getDb();
  const now = new Date();
  switch (input.action) {
    case "sent":
      await db.update(leads).set({ status: "sent", sentAt: now, sentVia: input.channel }).where(eq(leads.id, leadId));
      break;
    case "replied":
      await db.update(leads).set({ status: "replied", repliedAt: now }).where(eq(leads.id, leadId));
      break;
    case "won":
    case "lost":
      await db.update(leads).set({ status: input.action }).where(eq(leads.id, leadId));
      break;
    case "reset":
      await db
        .update(leads)
        .set({ status: "found", sentAt: null, sentVia: null, repliedAt: null })
        .where(eq(leads.id, leadId));
      break;
  }
  refresh();
}

export async function saveNotes(leadId: string, formData: FormData): Promise<void> {
  await requireAdmin();
  uuid.parse(leadId);
  const notes = z.string().max(5000).parse(formData.get("notes") ?? "");
  const db = await getDb();
  await db.update(leads).set({ notes: notes || null }).where(eq(leads.id, leadId));
  refresh();
}

export async function deleteLead(leadId: string): Promise<void> {
  await requireAdmin();
  uuid.parse(leadId);
  const db = await getDb();
  const site = await db.query.sites.findFirst({ where: eq(sites.leadId, leadId) });
  await db.delete(leads).where(eq(leads.id, leadId));
  if (site) updateTag(siteTag(site.slug));
  redirect("/admin/leads");
}

