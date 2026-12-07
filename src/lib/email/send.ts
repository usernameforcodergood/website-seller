import "server-only";
import { and, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import nodemailer, { type Transporter } from "nodemailer";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { addressOf, BLOCKER_TEXT, sendBlocker } from "./rules";

const { leads, messages, emailSends } = schema;

export function emailConfigured(): boolean {
  const e = env();
  return Boolean(e.SMTP_HOST && e.SMTP_USER && e.SMTP_PASS && e.MAIL_FROM);
}

let transporter: Transporter | undefined;
function getTransporter(): Transporter {
  const e = env();
  transporter ??= nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: e.SMTP_PORT,
    secure: e.SMTP_PORT === 465,
    requireTLS: e.SMTP_PORT !== 465 && e.SMTP_REQUIRE_TLS,
    auth: { user: e.SMTP_USER, pass: e.SMTP_PASS },
  });
  return transporter;
}

/** Emails sent or in flight in the last rolling 24 hours. */
export async function sentInLast24h(): Promise<number> {
  const db = await getDb();
  const [row] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(emailSends)
    .where(
      and(inArray(emailSends.status, ["sending", "sent"]), gt(emailSends.createdAt, sql`now() - interval '24 hours'`)),
    );
  return row?.n ?? 0;
}

export type SendResult = { ok: true; to: string } | { ok: false; error: string };

/**
 * Sends the lead's latest message by email. One lead per call, always triggered by
 * the admin pressing Send: there is no bulk or scheduled path.
 */
export async function sendLeadEmail(leadId: string): Promise<SendResult> {
  if (!emailConfigured()) {
    return { ok: false, error: "Email sending isn't set up. Add the SMTP_* and MAIL_FROM settings." };
  }
  const e = env();
  const db = await getDb();

  const lead = await db.query.leads.findFirst({ where: eq(leads.id, leadId) });
  if (!lead) return { ok: false, error: "Lead not found." };
  const message = await db.query.messages.findFirst({
    where: eq(messages.leadId, leadId),
    orderBy: desc(messages.createdAt),
  });

  const blocker = sendBlocker({
    email: lead.email,
    doNotContact: lead.doNotContact,
    sentAt: lead.sentAt,
    message: message ?? null,
    sentLast24h: await sentInLast24h(),
    dailyLimit: e.DAILY_SEND_LIMIT,
  });
  if (blocker || !message?.subject || !lead.email) return { ok: false, error: BLOCKER_TEXT[blocker ?? "no_message"] };
  const to = lead.email.trim();

  // Claim the lead atomically so a double click can't send twice.
  const claimed = await db
    .update(leads)
    .set({ status: "sent", sentAt: new Date(), sentVia: "email" })
    .where(and(eq(leads.id, leadId), isNull(leads.sentAt), eq(leads.doNotContact, false)))
    .returning({ id: leads.id });
  if (claimed.length === 0) return { ok: false, error: BLOCKER_TEXT.already_sent };

  const [log] = await db
    .insert(emailSends)
    .values({ leadId, messageId: message.id, toAddress: to, subject: message.subject })
    .returning({ id: emailSends.id });

  const replyTo = e.MAIL_REPLY_TO || e.MAIL_FROM!;
  try {
    const info = await getTransporter().sendMail({
      from: e.MAIL_FROM,
      to,
      replyTo,
      subject: message.subject,
      text: message.body,
      headers: { "List-Unsubscribe": `<mailto:${addressOf(replyTo)}?subject=unsubscribe>` },
    });
    await db
      .update(emailSends)
      .set({ status: "sent", providerMessageId: info.messageId ?? null })
      .where(eq(emailSends.id, log!.id));
    return { ok: true, to };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error("Email send failed:", reason);
    await db.update(emailSends).set({ status: "failed", error: reason.slice(0, 1000) }).where(eq(emailSends.id, log!.id));
    // Put the lead back where it was so it can be retried.
    await db.update(leads).set({ status: lead.status, sentAt: null, sentVia: null }).where(eq(leads.id, leadId));
    return { ok: false, error: `The mail server refused it: ${reason.slice(0, 200)}` };
  }
}

export async function recentSendsForLead(leadId: string) {
  const db = await getDb();
  return db
    .select()
    .from(emailSends)
    .where(eq(emailSends.leadId, leadId))
    .orderBy(desc(emailSends.createdAt))
    .limit(5);
}
