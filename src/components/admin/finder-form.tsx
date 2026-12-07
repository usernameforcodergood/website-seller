"use client";

import Link from "next/link";
import { useActionState } from "react";
import { runFinder, type ActionState } from "@/app/admin/actions";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/leads/categories";

const field = "mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-emerald-500";

export function FinderForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(runFinder, {});
  return (
    <form action={action} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
      <h2 className="text-lg font-semibold">Find shops without a website</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-zinc-400 sm:col-span-2">
          Area
          <input name="area" required placeholder="Κέντρο, Θεσσαλονίκη" className={field} />
        </label>
        <label className="text-sm text-zinc-400">
          Category
          <select name="category" className={field} defaultValue="food">
            {CATEGORY_KEYS.map((key) => (
              <option key={key} value={key}>
                {CATEGORIES[key].label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-zinc-400">
          Source
          <select name="provider" className={field} defaultValue="osm">
            <option value="osm">OpenStreetMap (free)</option>
            <option value="google" disabled={!googleEnabled}>
              Google Places{googleEnabled ? " (paid)" : " (no API key)"}
            </option>
          </select>
        </label>
        <label className="text-sm text-zinc-400">
          Radius (km)
          <input name="radiusKm" type="number" min={0.2} max={20} step={0.1} defaultValue={1.5} className={field} />
        </label>
        <label className="text-sm text-zinc-400">
          Max new leads
          <input name="limit" type="number" min={1} max={100} defaultValue={30} className={field} />
        </label>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="mt-6 rounded-lg bg-emerald-500 px-5 py-2.5 font-medium text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
      >
        {pending ? "Searching…" : "▶ Start"}
      </button>
      <p aria-live="polite" className="mt-3 text-sm">
        {state.ok && (
          <span className="text-emerald-400">
            {state.ok}{" "}
            <Link href="/admin/leads" className="underline">
              See the list
            </Link>
          </span>
        )}
        {state.error && <span className="text-red-400">{state.error}</span>}
      </p>
      <p className="mt-2 text-xs text-zinc-500">
        Map data can be out of date. Check that a business really has no website before you pitch it.
      </p>
    </form>
  );
}
