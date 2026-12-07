import { Suspense } from "react";
import { FinderForm } from "@/components/admin/finder-form";
import { Pipeline } from "@/components/admin/pipeline";
import { requireAdmin } from "@/lib/auth/dal";
import { getPipelineCounts } from "@/lib/data";

export default function DashboardPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-zinc-900" />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

async function Dashboard() {
  await requireAdmin();
  const counts = await getPipelineCounts();
  return (
    <>
      <Pipeline counts={counts} />
      <FinderForm googleEnabled={Boolean(process.env.GOOGLE_PLACES_API_KEY)} />
    </>
  );
}
