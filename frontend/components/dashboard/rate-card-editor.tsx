"use client"

import { Plus, Trash2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  RATE_CARD_PRESETS,
  RateCard,
  RateCardItem,
} from "@/lib/rate-card"

const PLATFORMS = ["Instagram", "YouTube", "Bundle", "Other"]
const CURRENCIES = ["INR", "USD", "EUR", "GBP"]

export default function RateCardEditor({
  value,
  onChange,
  compact = false,
}: {
  value: RateCard
  onChange: (next: RateCard) => void
  compact?: boolean
}) {
  function updateItem(index: number, patch: Partial<RateCardItem>) {
    const nextItems = value.items.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    )
    onChange({ ...value, items: nextItems })
  }

  function addItem(preset?: { platform: string; deliverable: string }) {
    const newItem: RateCardItem = {
      id: `rc-${Date.now()}-${value.items.length + 1}`,
      platform: preset?.platform || "Instagram",
      deliverable: preset?.deliverable || "",
      price: 0,
      turnaround_days: 5,
      notes: "",
    }
    onChange({ ...value, items: [...value.items, newItem] })
  }

  function removeItem(index: number) {
    onChange({
      ...value,
      items: value.items.filter((_, idx) => idx !== index),
    })
  }

  return (
    <div className="space-y-5">
      {/* Currency + Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-gray-300">Currency</label>
          <select
            value={value.currency || "INR"}
            onChange={(e) => onChange({ ...value, currency: e.target.value })}
            className="rounded-lg border border-white/10 bg-peacock-deep px-3 py-1.5 text-sm text-white focus:border-peacock-teal focus:outline-none"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => addItem()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-peacock-teal/40 bg-peacock-teal/15 px-3 py-1.5 text-xs font-semibold text-peacock-teal hover:bg-peacock-teal hover:text-peacock-on-teal transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Add Custom Deliverable
        </button>
      </div>

      {/* Quick Preset Pills */}
      <div>
        <p className="text-xs text-gray-400 mb-2">Quick add common deliverables:</p>
        <div className="flex flex-wrap gap-1.5">
          {RATE_CARD_PRESETS.map((preset) => (
            <button
              key={preset.deliverable}
              type="button"
              onClick={() => addItem(preset)}
              className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-gray-300 hover:border-peacock-teal/40 hover:text-peacock-teal transition cursor-pointer"
            >
              + {preset.deliverable}
            </button>
          ))}
        </div>
      </div>

      {/* Line Items */}
      {value.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-peacock-deep/40 p-5 text-center text-sm text-gray-400">
          No deliverables added yet. Pick a preset above or click &ldquo;Add Custom Deliverable&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {value.items.map((item, idx) => (
            <div
              key={item.id || idx}
              className="rounded-xl border border-white/10 bg-peacock-deep/70 p-3.5 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Platform
                  </label>
                  <select
                    value={item.platform || "Instagram"}
                    onChange={(e) => updateItem(idx, { platform: e.target.value })}
                    className="w-full rounded-md border border-white/10 bg-peacock-surface px-2.5 py-2 text-sm text-white"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Deliverable *
                  </label>
                  <Input
                    value={item.deliverable}
                    onChange={(e) => updateItem(idx, { deliverable: e.target.value })}
                    placeholder="e.g. Instagram Reel (60s)"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Rate ({value.currency || "INR"}) *
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={item.price === 0 ? "" : String(item.price)}
                    onChange={(e) =>
                      updateItem(idx, { price: Math.max(0, Number(e.target.value) || 0) })
                    }
                    placeholder="15000"
                  />
                </div>

                <div className="sm:col-span-2 flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] font-medium text-gray-400 mb-1">
                      Days
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={item.turnaround_days ?? ""}
                      onChange={(e) =>
                        updateItem(idx, {
                          turnaround_days:
                            e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      placeholder="5"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    aria-label="Remove deliverable"
                    className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20 transition cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {!compact && (
                <div>
                  <Input
                    value={item.notes || ""}
                    onChange={(e) => updateItem(idx, { notes: e.target.value })}
                    placeholder="Optional deliverable details (e.g. link in bio for 7 days, raw footage excluded)"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Additional Commercial Charges & Terms */}
      <div className="space-y-3 pt-2 border-t border-white/10">
        <h4 className="text-sm font-semibold text-white">
          Additional Charges &amp; Commercial Terms
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">
              Usage Rights / Paid Ad Whitelisting
            </label>
            <Input
              value={value.usage_rights_charge || ""}
              onChange={(e) => onChange({ ...value, usage_rights_charge: e.target.value })}
              placeholder="e.g. +30% for 30 days paid ads"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">
              Category Exclusivity Charge
            </label>
            <Input
              value={value.exclusivity_charge || ""}
              onChange={(e) => onChange({ ...value, exclusivity_charge: e.target.value })}
              placeholder="e.g. +25% per month exclusivity"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">
              Rush Delivery Fee
            </label>
            <Input
              value={value.rush_fee || ""}
              onChange={(e) => onChange({ ...value, rush_fee: e.target.value })}
              placeholder="e.g. +20% for <48h turnaround"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">
              Included Revisions
            </label>
            <Input
              type="number"
              min={0}
              max={50}
              value={value.included_revisions ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  included_revisions:
                    e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                })
              }
              placeholder="2"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-300 mb-1">
            Payment Terms
          </label>
          <Input
            value={value.payment_terms || ""}
            onChange={(e) => onChange({ ...value, payment_terms: e.target.value })}
            placeholder="e.g. 50% advance on booking, 50% on final delivery"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-300 mb-1">
            Other Charges / Tax Notes
          </label>
          <Textarea
            value={value.additional_notes || ""}
            onChange={(e) => onChange({ ...value, additional_notes: e.target.value })}
            placeholder="e.g. 18% GST extra as applicable; travel & production billed at actuals"
            rows={2}
          />
        </div>
      </div>
    </div>
  )
}
