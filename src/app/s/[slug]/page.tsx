import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DemoSite } from "@/components/site/demo-site";
import { getSiteBySlug } from "@/lib/data";

const SLUG = /^[a-z0-9-]{1,64}$/;

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const site = SLUG.test(slug) ? await getSiteBySlug(slug) : null;
  if (!site) return { robots: { index: false } };
  return {
    title: { absolute: site.content.businessName },
    description: site.content.tagline || undefined,
    // Unpaid demos stay out of search engines.
    robots: site.published ? undefined : { index: false, follow: false },
  };
}

export default function DemoPage({ params }: PageProps<"/s/[slug]">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-white" />}>
      <Demo params={params} />
    </Suspense>
  );
}

async function Demo({ params }: { params: PageProps<"/s/[slug]">["params"] }) {
  const { slug } = await params;
  if (!SLUG.test(slug)) notFound();
  const site = await getSiteBySlug(slug);
  if (!site) notFound();
  const seller = process.env.SELLER_NAME || "Website Seller";
  const banner = site.published
    ? null
    : site.content.lang === "el"
      ? `Δείγμα ιστοσελίδας από ${seller}. Δεν είναι ακόμα δημοσιευμένη.`
      : `Demo website by ${seller}. Not published yet.`;
  return <DemoSite content={site.content} demoBanner={banner} />;
}
