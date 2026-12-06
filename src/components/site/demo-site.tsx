import type { SiteContent, Theme } from "@/lib/sites/content";

const THEME_CLASSES: Record<Theme, { hero: string; accent: string; button: string; soft: string }> = {
  olive: {
    hero: "from-lime-900 via-stone-900 to-stone-950",
    accent: "text-lime-700",
    button: "bg-lime-700 hover:bg-lime-800 text-white",
    soft: "bg-lime-50",
  },
  sea: {
    hero: "from-sky-700 via-sky-900 to-slate-950",
    accent: "text-sky-700",
    button: "bg-sky-600 hover:bg-sky-700 text-white",
    soft: "bg-sky-50",
  },
  terracotta: {
    hero: "from-orange-800 via-red-900 to-stone-950",
    accent: "text-orange-700",
    button: "bg-orange-600 hover:bg-orange-700 text-white",
    soft: "bg-orange-50",
  },
  charcoal: {
    hero: "from-zinc-700 via-zinc-900 to-black",
    accent: "text-zinc-900",
    button: "bg-zinc-900 hover:bg-black text-white",
    soft: "bg-zinc-100",
  },
};

const LABELS = {
  el: { about: "Λίγα λόγια", services: "Τι προσφέρουμε", hours: "Ωράριο", contact: "Επικοινωνία", directions: "Οδηγίες", call: "Κλήση" },
  en: { about: "About us", services: "What we offer", hours: "Opening hours", contact: "Contact", directions: "Directions", call: "Call" },
} as const;

export function DemoSite({ content, demoBanner }: { content: SiteContent; demoBanner: string | null }) {
  const t = THEME_CLASSES[content.theme];
  const l = LABELS[content.lang];
  const tel = content.phone ? `tel:${content.phone.replace(/[^\d+]/g, "")}` : null;
  const directions = content.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${content.businessName} ${content.address}`)}`
    : null;
  const ctaHref = tel ?? (content.email ? `mailto:${content.email}` : directions);

  return (
    <div lang={content.lang} className="flex flex-1 flex-col bg-white text-zinc-900">
      {demoBanner && (
        <div className="bg-amber-300 px-4 py-2 text-center text-sm font-medium text-amber-950">{demoBanner}</div>
      )}

      <header className={`bg-gradient-to-br ${t.hero} text-white`}>
        <div className="mx-auto max-w-5xl px-6 py-24 sm:py-32">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{content.businessName}</h1>
          {content.tagline && <p className="mt-4 max-w-2xl text-lg text-white/80 sm:text-xl">{content.tagline}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            {ctaHref && (
              <a href={ctaHref} className="rounded-full bg-white px-6 py-3 font-semibold text-zinc-900 hover:bg-white/90">
                {content.ctaLabel}
              </a>
            )}
            {directions && (
              <a
                href={directions}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10"
              >
                {l.directions}
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {content.about && (
          <section className="mx-auto max-w-3xl px-6 py-16">
            <h2 className={`text-sm font-semibold uppercase tracking-widest ${t.accent}`}>{l.about}</h2>
            <p className="mt-4 text-lg leading-relaxed text-zinc-700">{content.about}</p>
          </section>
        )}

        {content.services.length > 0 && (
          <section className={t.soft}>
            <div className="mx-auto max-w-5xl px-6 py-16">
              <h2 className={`text-sm font-semibold uppercase tracking-widest ${t.accent}`}>{l.services}</h2>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {content.services.map((s) => (
                  <li key={s} className="rounded-2xl bg-white p-6 font-medium shadow-sm ring-1 ring-black/5">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section className="mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:grid-cols-2">
          {content.hours && (
            <div>
              <h2 className={`text-sm font-semibold uppercase tracking-widest ${t.accent}`}>{l.hours}</h2>
              <p className="mt-4 whitespace-pre-line text-zinc-700">{content.hours}</p>
            </div>
          )}
          <div>
            <h2 className={`text-sm font-semibold uppercase tracking-widest ${t.accent}`}>{l.contact}</h2>
            <ul className="mt-4 space-y-2 text-zinc-700">
              {content.address && <li>{content.address}</li>}
              {content.phone && tel && (
                <li>
                  <a href={tel} className="hover:underline">
                    {content.phone}
                  </a>
                </li>
              )}
              {content.email && (
                <li>
                  <a href={`mailto:${content.email}`} className="hover:underline">
                    {content.email}
                  </a>
                </li>
              )}
            </ul>
            {tel && (
              <a href={tel} className={`mt-6 inline-block rounded-full px-6 py-3 font-semibold ${t.button}`}>
                {l.call}
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 py-6 text-center text-sm text-zinc-500">© {content.businessName}</footer>
    </div>
  );
}
