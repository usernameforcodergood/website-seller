/** Pure checks for one-click sending, kept separate so they can be unit tested. */

const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

export function isValidEmail(value: string | null | undefined): value is string {
  return typeof value === "string" && value.length <= 254 && EMAIL.test(value.trim());
}

/** Pulls the bare address out of `Name <addr@x.gr>` or returns the input. */
export function addressOf(from: string): string {
  const m = from.match(/<([^>]+)>/);
  return (m?.[1] ?? from).trim();
}

export type SendBlocker = "no_email" | "do_not_contact" | "already_sent" | "no_message" | "no_subject" | "daily_limit";

export const BLOCKER_TEXT: Record<SendBlocker, string> = {
  no_email: "This lead has no valid email address.",
  do_not_contact: "This business asked not to be contacted.",
  already_sent: "Already sent. Use Reset first if you really mean to send again.",
  no_message: "Write or draft a message first.",
  no_subject: "Add a subject line first.",
  daily_limit: "Daily sending limit reached. Try again tomorrow.",
};

export function sendBlocker(input: {
  email: string | null;
  doNotContact: boolean;
  sentAt: Date | null;
  message: { subject: string | null; body: string } | null;
  sentLast24h: number;
  dailyLimit: number;
}): SendBlocker | null {
  if (input.doNotContact) return "do_not_contact";
  if (!isValidEmail(input.email)) return "no_email";
  if (input.sentAt) return "already_sent";
  if (!input.message || !input.message.body.trim()) return "no_message";
  if (!input.message.subject?.trim()) return "no_subject";
  if (input.sentLast24h >= input.dailyLimit) return "daily_limit";
  return null;
}
