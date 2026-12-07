/** Links that help you check and contact a lead. Pure, so the list, detail page and CSV agree. */

type LinkLead = { name: string; area: string | null; address: string | null; lat: number | null; lng: number | null };

export function mapUrl(lead: LinkLead): string | null {
  if (lead.lat != null && lead.lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.name}`)}%20${lead.lat},${lead.lng}`;
  }
  const where = [lead.name, lead.address ?? lead.area].filter(Boolean).join(" ");
  return where ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}` : null;
}

/** A web search to confirm the business really has no website before you contact it. */
export function websiteCheckUrl(lead: LinkLead): string {
  return `https://www.google.com/search?q=${encodeURIComponent([lead.name, lead.address ?? lead.area].filter(Boolean).join(" "))}`;
}
