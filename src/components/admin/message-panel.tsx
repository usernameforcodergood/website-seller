"use client";

import { useActionState, useState } from "react";
import { draftMessage, saveMessage, sendEmail, type ActionState } from "@/app/admin/actions";

type Props = {
  leadId: string;
  email: string | null;
  message: { id: string; subject: string | null; body: string; model: string | null } | null;
  aiEnabled: boolean;
  sending: {
    enabled: boolean;
    sentLast24h: number;
    dailyLimit: number;
    alreadySent: boolean;
    doNotContact: boolean;
  };
};

const field = "mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-emerald-500";

export function MessagePanel({ leadId, email, message, aiEnabled, sending }: Props) {
  const [draftState, draftAction, drafting] = useActionState<ActionState, FormData>(
    draftMessage.bind(null, leadId),
    {},
  );
  const [saveState, saveAction, saving] = useActionState<ActionState, FormData>(saveMessage.bind(null, leadId), {});
  const [sendState, sendAction, isSending] = useActionState<ActionState, FormData>(sendEmail.bind(null, leadId), {});
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);

  const sendBlockedReason = !sending.enabled
    ? "Set SMTP_HOST, SMTP_USER, SMTP_PASS and MAIL_FROM to send from here"
    : sending.doNotContact
      ? "Marked do not contact"
      : !email
        ? "No email address for this lead"
        : sending.alreadySent
          ? "Already sent"
          : sending.sentLast24h >= sending.dailyLimit
            ? "Daily limit reached"
            : null;

  async function copy() {
    if (!message) return;
    await navigator.clipboard.writeText(message.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const mailto =
    email && message
      ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(message.subject ?? "")}&body=${encodeURIComponent(message.body)}`
      : null;

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Message</h2>
        <form action={draftAction} className="flex items-center gap-2">
          <select name="language" defaultValue="el" className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm">
            <option value="el">Ελληνικά</option>
            <option value="en">English</option>
          </select>
          <button
            type="submit"
            disabled={drafting || !aiEnabled}
            title={aiEnabled ? undefined : "Set ANTHROPIC_API_KEY to enable AI drafts"}
            className="rounded-lg bg-sky-500 px-3 py-1.5 text-sm font-medium text-zinc-950 hover:bg-sky-400 disabled:opacity-50"
          >
            {drafting ? "Writing…" : message ? "Redraft with AI" : "Draft with AI"}
          </button>
        </form>
      </div>
      <p aria-live="polite" className="mt-2 text-sm">
        {draftState.ok && <span className="text-emerald-400">{draftState.ok}</span>}
        {draftState.error && <span className="text-red-400">{draftState.error}</span>}
      </p>

      <form key={message?.id ?? "new"} action={saveAction} className="mt-4">
        <label className="block text-sm text-zinc-400">
          Subject (for email)
          <input name="subject" defaultValue={message?.subject ?? ""} className={field} />
        </label>
        <label className="mt-4 block text-sm text-zinc-400">
          Message
          <textarea name="body" rows={10} required defaultValue={message?.body ?? ""} className={field} />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-zinc-500 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save edits"}
          </button>
          {message && (
            <button type="button" onClick={copy} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-zinc-500">
              {copied ? "Copied" : "Copy text"}
            </button>
          )}
          {mailto && (
            <a href={mailto} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-zinc-500">
              Open in email app
            </a>
          )}
          {email &&
            (confirming && !sendBlockedReason ? (
              <span className="flex items-center gap-2">
                <button
                  type="submit"
                  formAction={sendAction}
                  disabled={isSending}
                  onClick={() => setTimeout(() => setConfirming(false), 0)}
                  className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-amber-300 disabled:opacity-60"
                >
                  {isSending ? "Sending…" : `Confirm: send to ${email}`}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="text-sm text-zinc-400 hover:text-zinc-200">
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                disabled={Boolean(sendBlockedReason) || isSending}
                title={sendBlockedReason ?? undefined}
                onClick={() => setConfirming(true)}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
              >
                {isSending ? "Sending…" : "Send email"}
              </button>
            ))}
          {saveState.ok && <span className="text-sm text-emerald-400">{saveState.ok}</span>}
          {saveState.error && <span className="text-sm text-red-400">{saveState.error}</span>}
        </div>
        <p aria-live="polite" className="mt-3 text-sm">
          {sendState.ok && <span className="text-emerald-400">{sendState.ok}</span>}
          {sendState.error && <span className="text-red-400">{sendState.error}</span>}
        </p>
        <p className="mt-2 text-xs text-zinc-500">
          {message?.model && <>Drafted by {message.model}. </>}
          {sending.enabled && (
            <>
              Sent {sending.sentLast24h} of {sending.dailyLimit} emails in the last 24 hours.
              {sendBlockedReason && email ? ` ${sendBlockedReason}.` : ""}
            </>
          )}
        </p>
      </form>
    </section>
  );
}
