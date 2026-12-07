"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/dal";
import { getDb, schema } from "@/lib/db";
import { CATEGORY_KEYS, type CategoryKey } from "@/lib/leads/categories";
import { findLeads } from "@/lib/leads/finder";

const { leads } = schema;

export type ActionState = { ok?: string; error?: string };

const uuid = z.string().uuid();

function errorMessage(err: unknown): string {
  if (err instanceof Error) {
    console.error(err);
    return err.message.startsWith("Invalid environment") ? "Server is missing configuration. Check .env.local." : err.message;
  }
  return "Something went wrong.";
}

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
    const already = result.withoutWebsite - result.added;
    return {
      ok:
        `Scanned ${result.scanned} businesses. ${result.withoutWebsite} had no website listed: ` +
        `${result.added} new${already > 0 ? `, ${already} already in your list` : ""}.`,
    };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

export async function setDismissed(leadId: string, dismissed: boolean): Promise<void> {
  await requireAdmin();
  uuid.parse(leadId);
  const db = await getDb();
  await db.update(leads).set({ dismissed }).where(eq(leads.id, leadId));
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

/** Deletes for good. A later search can add it again; dismiss instead to keep it out. */
export async function deleteLead(leadId: string): Promise<void> {
  await requireAdmin();
  uuid.parse(leadId);
  const db = await getDb();
  await db.delete(leads).where(eq(leads.id, leadId));
  redirect("/admin/leads");
}
