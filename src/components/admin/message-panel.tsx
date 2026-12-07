"use client";

import { useActionState, useState } from "react";
import { draftMessage, saveMessage, type ActionState } from "@/app/admin/actions";

type Props = {
  leadId: string;
  email: string | null;
  message: { id: string; subject: string | null; body: string; model: string | null } | null;
  aiEnabled: boolean;
};

const field = "mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-emerald-500";

export function MessagePanel({ leadId, email, message, aiEnabled }: Props) {
  const [draftState, draftAction, drafting] = useActionState<ActionState, FormData>(
    draftMessage.bind(null, leadId),
    {},
  );
  const [saveState, saveAction, saving] = useActionState<ActionState, FormData>(saveMessage.bind(null, leadId), {});
  const [copied, setCopied] = useState(false);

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
          {saveState.ok && <span className="text-sm text-emerald-400">{saveState.ok}</span>}
          {saveState.error && <span className="text-sm text-red-400">{saveState.error}</span>}
        </div>
        {message?.model && <p className="mt-3 text-xs text-zinc-500">Drafted by {message.model}. You send it yourself.</p>}
      </form>
    </section>
  );
}
