import Link from "next/link";
import { Suspense } from "react";
import { FinderForm } from "@/components/admin/finder-form";
import { requireAdmin } from "@/lib/auth/dal";
import { getStats } from "@/lib/data";

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-zinc-900" />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await requireAdmin();
  const stats = await getStats();
  const tiles = [
    { label: "Leads", hint: "No website listed", value: stats.total, href: "/admin/leads" },
    { label: "With phone", hint: "Ready to call", value: stats.withPhone, href: "/admin/leads?contact=phone" },
    { label: "With email", hint: "Listed on the map", value: stats.withEmail, href: "/admin/leads?contact=email" },
    { label: "This week", hint: "Added in 7 days", value: stats.addedThisWeek, href: "/admin/leads" },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <section aria-label="Totals" className="grid grid-cols-2 gap-3 self-start">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 hover:border-emerald-800">
            <span className="block text-3xl font-bold tabular-nums">{t.value}</span>
            <span className="mt-1 block font-medium">{t.label}</span>
            <span className="block text-xs text-zinc-500">{t.hint}</span>
          </Link>
        ))}
      </section>
      <FinderForm googleEnabled={Boolean(process.env.GOOGLE_PLACES_API_KEY)} />
    </div>
  );
}
