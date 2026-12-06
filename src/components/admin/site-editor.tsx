"use client";

import { useActionState } from "react";
import { updateSite, type ActionState } from "@/app/admin/actions";
import { THEMES, type SiteContent } from "@/lib/sites/content";

const field = "mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-emerald-500";

export function SiteEditor({ leadId, content }: { leadId: string; content: SiteContent }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateSite.bind(null, leadId), {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm text-zinc-400 sm:col-span-2">
        Business name
        <input name="businessName" defaultValue={content.businessName} required className={field} />
      </label>
      <label className="text-sm text-zinc-400 sm:col-span-2">
        Tagline
        <input name="tagline" defaultValue={content.tagline} className={field} />
      </label>
      <label className="text-sm text-zinc-400 sm:col-span-2">
        About
        <textarea name="about" rows={4} defaultValue={content.about} className={field} />
      </label>
      <label className="text-sm text-zinc-400">
        Services (one per line)
        <textarea name="services" rows={5} defaultValue={content.services.join("\n")} className={field} />
      </label>
      <label className="text-sm text-zinc-400">
        Opening hours
        <textarea name="hours" rows={5} defaultValue={content.hours} className={field} />
      </label>
      <label className="text-sm text-zinc-400">
        Address
        <input name="address" defaultValue={content.address} className={field} />
      </label>
      <label className="text-sm text-zinc-400">
        Phone
        <input name="phone" defaultValue={content.phone} className={field} />
      </label>
      <label className="text-sm text-zinc-400">
        Email
        <input name="email" type="email" defaultValue={content.email} className={field} />
      </label>
      <label className="text-sm text-zinc-400">
        Button label
        <input name="ctaLabel" defaultValue={content.ctaLabel} required className={field} />
      </label>
      <label className="text-sm text-zinc-400">
        Theme
        <select name="theme" defaultValue={content.theme} className={field}>
          {THEMES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-zinc-400">
        Language
        <select name="lang" defaultValue={content.lang} className={field}>
          <option value="el">Ελληνικά</option>
          <option value="en">English</option>
        </select>
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save site"}
        </button>
        <span aria-live="polite" className="text-sm">
          {state.ok && <span className="text-emerald-400">{state.ok}</span>}
          {state.error && <span className="text-red-400">{state.error}</span>}
        </span>
      </div>
    </form>
  );
}
