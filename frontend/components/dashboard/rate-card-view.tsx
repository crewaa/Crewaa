"use client"

import { Clock, FileText, IndianRupee, ShieldCheck, Zap } from "lucide-react"
import { RateCard, formatRatePrice, hasRateCardContent } from "@/lib/rate-card"

export default function RateCardView({
  rateCard,
  compact = false,
  title = "Commercial Rate Card",
  accent = "dark",
}: {
  rateCard?: RateCard | null
  compact?: boolean
  title?: string
  /** "dark" fits dark surfaces; "on-teal" fits bubbles with a bright teal background. */
  accent?: "dark" | "on-teal"
}) {
  if (!hasRateCardContent(rateCard) || !rateCard) return null

  const onTeal = accent === "on-teal"
  const cardBg = onTeal
    ? "border-black/15 bg-black/15 text-peacock-on-teal"
    : "border-peacock-teal/25 bg-peacock-deep/80 text-white"
  const rowBg = onTeal
    ? "border-black/10 bg-black/10"
    : "border-white/10 bg-white/[0.03]"
  const mutedText = onTeal ? "text-peacock-on-teal/80" : "text-gray-400"
  const priceText = onTeal ? "text-peacock-on-teal font-bold" : "text-emerald-300 font-semibold"

  return (
    <div className={`rounded-xl border ${compact ? "p-3" : "p-4"} ${cardBg}`}>
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <IndianRupee className={`h-4 w-4 ${onTeal ? "text-peacock-on-teal" : "text-peacock-teal"}`} />
          <span className="text-xs font-semibold uppercase tracking-wider">{title}</span>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            onTeal ? "bg-black/15 text-peacock-on-teal" : "bg-peacock-teal/15 text-peacock-teal"
          }`}
        >
          {rateCard.currency || "INR"}
        </span>
      </div>

      {rateCard.items && rateCard.items.length > 0 && (
        <div className="space-y-1.5">
          {rateCard.items.map((item, idx) => (
            <div
              key={item.id || `${item.deliverable}-${idx}`}
              className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 ${rowBg}`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      onTeal ? "bg-black/15 text-peacock-on-teal" : "bg-white/10 text-gray-300"
                    }`}
                  >
                    {item.platform}
                  </span>
                  <span className="text-sm font-medium">{item.deliverable}</span>
                </div>
                {(item.turnaround_days != null || item.notes) && (
                  <p className={`mt-1 text-xs flex flex-wrap items-center gap-2 ${mutedText}`}>
                    {item.turnaround_days != null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {item.turnaround_days}d delivery
                      </span>
                    )}
                    {item.notes && <span>• {item.notes}</span>}
                  </p>
                )}
              </div>
              <span className={`shrink-0 text-sm ${priceText}`}>
                {formatRatePrice(item.price, rateCard.currency)}
              </span>
            </div>
          ))}
        </div>
      )}

      {(rateCard.usage_rights_charge ||
        rateCard.exclusivity_charge ||
        rateCard.rush_fee ||
        rateCard.included_revisions != null ||
        rateCard.payment_terms) && (
        <div className={`mt-2.5 grid gap-1.5 ${compact ? "grid-cols-1" : "sm:grid-cols-2"} text-xs`}>
          {rateCard.usage_rights_charge && (
            <div className={`flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 ${rowBg}`}>
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-80" />
              <span>
                <strong>Usage rights:</strong> {rateCard.usage_rights_charge}
              </span>
            </div>
          )}
          {rateCard.exclusivity_charge && (
            <div className={`flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 ${rowBg}`}>
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-80" />
              <span>
                <strong>Exclusivity:</strong> {rateCard.exclusivity_charge}
              </span>
            </div>
          )}
          {rateCard.rush_fee && (
            <div className={`flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 ${rowBg}`}>
              <Zap className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-80" />
              <span>
                <strong>Rush fee:</strong> {rateCard.rush_fee}
              </span>
            </div>
          )}
          {rateCard.included_revisions != null && (
            <div className={`flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 ${rowBg}`}>
              <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-80" />
              <span>
                <strong>Included revisions:</strong> {rateCard.included_revisions}
              </span>
            </div>
          )}
          {rateCard.payment_terms && (
            <div className={`flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 ${rowBg} sm:col-span-2`}>
              <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-80" />
              <span>
                <strong>Payment terms:</strong> {rateCard.payment_terms}
              </span>
            </div>
          )}
        </div>
      )}

      {rateCard.additional_notes && (
        <p className={`mt-2 text-xs italic ${mutedText}`}>
          {rateCard.additional_notes}
        </p>
      )}
    </div>
  )
}
