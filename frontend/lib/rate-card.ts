import { api } from "./axios"

export interface RateCardItem {
  id?: string | null
  platform: string
  deliverable: string
  price: number
  turnaround_days?: number | null
  notes?: string | null
}

export interface RateCard {
  currency: string
  items: RateCardItem[]
  usage_rights_charge?: string | null
  exclusivity_charge?: string | null
  rush_fee?: string | null
  included_revisions?: number | null
  payment_terms?: string | null
  additional_notes?: string | null
}

export const EMPTY_RATE_CARD: RateCard = {
  currency: "INR",
  items: [],
  usage_rights_charge: "",
  exclusivity_charge: "",
  rush_fee: "",
  included_revisions: 2,
  payment_terms: "",
  additional_notes: "",
}

export const RATE_CARD_PRESETS: Array<{ platform: string; deliverable: string }> = [
  { platform: "Instagram", deliverable: "Instagram Reel (60s)" },
  { platform: "Instagram", deliverable: "Instagram Story Set (3 frames)" },
  { platform: "Instagram", deliverable: "Instagram Carousel Post" },
  { platform: "YouTube", deliverable: "YouTube Dedicated Video" },
  { platform: "YouTube", deliverable: "YouTube 60s Integration" },
  { platform: "YouTube", deliverable: "YouTube Short" },
  { platform: "Bundle", deliverable: "IG Reel + Story + YT Short Combo" },
]

export function currencySymbol(currency?: string | null): string {
  switch ((currency || "INR").toUpperCase()) {
    case "INR":
      return "₹"
    case "USD":
      return "$"
    case "EUR":
      return "€"
    case "GBP":
      return "£"
    default:
      return `${currency} `
  }
}

export function formatRatePrice(price: number, currency?: string | null): string {
  const sym = currencySymbol(currency)
  const formatted = Number.isFinite(price) ? Number(price).toLocaleString() : "0"
  return `${sym}${formatted}`
}

export function hasRateCardContent(rc?: RateCard | null): boolean {
  if (!rc) return false
  return Boolean(
    (rc.items && rc.items.length > 0) ||
      rc.usage_rights_charge?.trim() ||
      rc.exclusivity_charge?.trim() ||
      rc.rush_fee?.trim() ||
      rc.payment_terms?.trim() ||
      rc.additional_notes?.trim()
  )
}

export function normalizeRateCardPayload(rc: RateCard): RateCard {
  return {
    currency: rc.currency || "INR",
    items: (rc.items || [])
      .filter((i) => i.deliverable.trim().length > 0)
      .map((i, idx) => ({
        id: i.id || `item-${idx + 1}`,
        platform: i.platform || "Instagram",
        deliverable: i.deliverable.trim(),
        price: Math.max(0, Number(i.price) || 0),
        turnaround_days:
          i.turnaround_days != null && Number(i.turnaround_days) >= 0
            ? Number(i.turnaround_days)
            : null,
        notes: i.notes?.trim() || null,
      })),
    usage_rights_charge: rc.usage_rights_charge?.trim() || null,
    exclusivity_charge: rc.exclusivity_charge?.trim() || null,
    rush_fee: rc.rush_fee?.trim() || null,
    included_revisions:
      rc.included_revisions != null && Number(rc.included_revisions) >= 0
        ? Number(rc.included_revisions)
        : null,
    payment_terms: rc.payment_terms?.trim() || null,
    additional_notes: rc.additional_notes?.trim() || null,
  }
}

export async function getCreatorRateCard(): Promise<RateCard> {
  const res = await api.get<RateCard>("/users/creator-profile/rate-card")
  return res.data
}

export async function updateCreatorRateCard(rateCard: RateCard): Promise<RateCard> {
  const res = await api.put<RateCard>(
    "/users/creator-profile/rate-card",
    normalizeRateCardPayload(rateCard)
  )
  return res.data
}
