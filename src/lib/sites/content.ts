import { z } from "zod";
import type { CategoryKey } from "@/lib/leads/categories";

export const THEMES = ["olive", "sea", "terracotta", "charcoal"] as const;
export type Theme = (typeof THEMES)[number];

export const siteContentSchema = z.object({
  businessName: z.string().trim().min(1).max(120),
  tagline: z.string().trim().max(160),
  about: z.string().trim().max(1500),
  services: z.array(z.string().trim().min(1).max(80)).max(8),
  hours: z.string().trim().max(300),
  address: z.string().trim().max(200),
  phone: z.string().trim().max(40),
  email: z.string().trim().max(120),
  ctaLabel: z.string().trim().min(1).max(40),
  theme: z.enum(THEMES),
  lang: z.enum(["el", "en"]),
});

export type SiteContent = z.infer<typeof siteContentSchema>;

const DEFAULTS: Record<CategoryKey, { theme: Theme; tagline: string; services: string[]; cta: string }> = {
  food: {
    theme: "terracotta",
    tagline: "Φρέσκο φαγητό και ζεστή φιλοξενία στη γειτονιά σας",
    services: ["Φαγητό στο μαγαζί", "Πακέτο", "Κρατήσεις για παρέες"],
    cta: "Κάντε κράτηση",
  },
  beauty: {
    theme: "charcoal",
    tagline: "Η φροντίδα που σας αξίζει",
    services: ["Κούρεμα", "Βαφή", "Περιποίηση"],
    cta: "Κλείστε ραντεβού",
  },
  retail: {
    theme: "olive",
    tagline: "Ποιοτικά προϊόντα με προσωπική εξυπηρέτηση",
    services: ["Προϊόντα στο κατάστημα", "Παραγγελίες τηλεφωνικά"],
    cta: "Επικοινωνήστε μαζί μας",
  },
  lodging: {
    theme: "sea",
    tagline: "Η βάση σας για ξεκούραστες διακοπές",
    services: ["Δωμάτια", "Wi‑Fi", "Πρωινό κατόπιν συνεννόησης"],
    cta: "Ελέγξτε διαθεσιμότητα",
  },
  trades: {
    theme: "charcoal",
    tagline: "Αξιόπιστη δουλειά, τίμιες τιμές",
    services: ["Επισκευές", "Συντήρηση", "Προσφορές"],
    cta: "Ζητήστε προσφορά",
  },
};

export function defaultSiteContent(lead: {
  name: string;
  category: CategoryKey;
  address: string | null;
  phone: string | null;
  email: string | null;
  openingHours: string | null;
}): SiteContent {
  const d = DEFAULTS[lead.category];
  return {
    businessName: lead.name,
    tagline: d.tagline,
    about: `Η επιχείρηση «${lead.name}» εξυπηρετεί την περιοχή με συνέπεια και μεράκι. Περάστε από το κατάστημα ή επικοινωνήστε μαζί μας.`,
    services: d.services,
    hours: lead.openingHours ?? "",
    address: lead.address ?? "",
    phone: lead.phone ?? "",
    email: lead.email ?? "",
    ctaLabel: d.cta,
    theme: d.theme,
    lang: "el",
  };
}

const GREEK_TO_LATIN: Record<string, string> = {
  α: "a", ά: "a", β: "v", γ: "g", δ: "d", ε: "e", έ: "e", ζ: "z", η: "i", ή: "i", θ: "th",
  ι: "i", ί: "i", ϊ: "i", ΐ: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "x", ο: "o", ό: "o",
  π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "y", ύ: "y", ϋ: "y", ΰ: "y", φ: "f", χ: "ch",
  ψ: "ps", ω: "o", ώ: "o",
};

/** URL-safe slug. Transliterates Greek so "Καφενείο Η Ωραία" becomes "kafeneio-i-oraia". */
export function slugify(input: string): string {
  const latin = [...input.toLowerCase().replace(/ο[υύ]/g, "ou").replace(/μπ/g, "b")]
    .map((ch) => GREEK_TO_LATIN[ch] ?? ch)
    .join("");
  return latin
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "site";
}

/** Slug with a random suffix so demo URLs can't be enumerated. */
export function demoSlug(name: string, random: () => string): string {
  return `${slugify(name)}-${random()}`;
}
