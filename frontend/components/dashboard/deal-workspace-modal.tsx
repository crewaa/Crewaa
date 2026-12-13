"use client"

import { CheckCircle2, FileText, Handshake, PackageCheck, X } from "lucide-react"

import {
  DealTerms,
  DeliveryState,
  InvoiceState,
  ReviewState,
  formatFee,
} from "@/lib/deal-terms"
import DealTermsPanel from "./deal-terms-panel"
import DeliveryPanel from "./delivery-panel"
import InvoicePanel from "./invoice-panel"

export type WorkspaceTab = "terms" | "delivery" | "invoice"

export default function DealWorkspaceModal({
  open,
  activeTab,
  onTabChange,
  onClose,
  interestId,
  counterpartName,
  terms,
  delivery,
  reviews,
  invoiceState,
  onTermsChange,
  onDeliveryChange,
  onReviewsChange,
  onInvoiceChange,
}: {
  open: boolean
  activeTab: WorkspaceTab
  onTabChange: (tab: WorkspaceTab) => void
  onClose: () => void
  interestId: number
  counterpartName: string
  terms: DealTerms
  delivery: DeliveryState | null
  reviews: ReviewState | null
  invoiceState: InvoiceState | null
  onTermsChange: (next: DealTerms) => void
  onDeliveryChange: (next: DeliveryState) => void
  onReviewsChange: (next: ReviewState) => void
  onInvoiceChange: (next: InvoiceState) => void
}) {
  if (!open) return null

  const termsAgreed = Boolean(terms.agreed)
  const deliveryComplete = Boolean(delivery?.complete)
  const invoiceStatus = invoiceState?.invoice?.status

  const tabs: {
    id: WorkspaceTab
    label: string
    icon: typeof Handshake
    done: boolean
    attention: boolean
    badge?: string
  }[] = [
    {
      id: "terms",
      label: "1. Terms",
      icon: Handshake,
      done: termsAgreed,
      attention: !termsAgreed && (terms.can_respond || terms.can_propose),
      badge: termsAgreed
        ? formatFee(terms.agreed!.fee, terms.agreed!.currency)
        : terms.current
        ? "Offer"
        : undefined,
    },
    {
      id: "delivery",
      label: "2. Delivery",
      icon: PackageCheck,
      done: deliveryComplete,
      attention: Boolean(delivery?.can_review || delivery?.can_submit),
      badge: !termsAgreed
        ? "Locked"
        : deliveryComplete
        ? "Verified"
        : delivery?.can_review
        ? "Review"
        : delivery && delivery.expected_count > 0
        ? `${delivery.approved_count}/${delivery.expected_count}`
        : undefined,
    },
    {
      id: "invoice",
      label: "3. Invoice",
      icon: FileText,
      done: invoiceStatus === "paid",
      attention: Boolean(invoiceState?.can_create || invoiceState?.can_mark_paid),
      badge:
        invoiceStatus === "paid"
          ? "Paid"
          : invoiceStatus === "sent"
          ? "Sent"
          : deliveryComplete
          ? "Ready"
          : "Locked",
    },
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative flex w-full max-w-3xl max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-peacock-surface to-peacock-deep shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-display text-white">
              Deal Workspace · {counterpartName}
            </h2>
            <p className="mt-0.5 text-xs text-gray-400">
              Follow the 3 steps in order: agree terms → verify deliverables → send &amp; settle invoice.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean 3-Step Segmented Tabs */}
        <div className="grid grid-cols-3 gap-2 border-b border-white/10 bg-black/20 px-4 py-3">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col sm:flex-row items-center justify-between gap-1.5 rounded-xl px-3 py-2 text-left transition cursor-pointer ${
                  isActive
                    ? "bg-peacock-teal text-peacock-on-teal shadow-md"
                    : "border border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/[0.08]"
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  {tab.done && !isActive ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none ${
                      isActive
                        ? "bg-black/20 text-peacock-on-teal"
                        : tab.attention
                        ? "bg-amber-500/20 text-amber-300"
                        : tab.done
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-white/10 text-gray-400"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Active Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === "terms" && (
            <DealTermsPanel
              interestId={interestId}
              terms={terms}
              onChange={onTermsChange}
              counterpartName={counterpartName}
            />
          )}

          {activeTab === "delivery" && (
            !termsAgreed ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-6 text-center space-y-3">
                <p className="text-sm font-medium text-white">Agree on deal terms first</p>
                <p className="text-xs text-gray-400 max-w-md mx-auto">
                  Deliverable submission and brand verification unlock once both sides accept an offer in Step 1.
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange("terms")}
                  className="rounded-xl bg-peacock-teal px-4 py-2 text-xs font-bold text-peacock-on-teal hover:brightness-110 transition cursor-pointer"
                >
                  Go to 1. Terms →
                </button>
              </div>
            ) : delivery && reviews ? (
              <DeliveryPanel
                interestId={interestId}
                delivery={delivery}
                reviews={reviews}
                onDeliveryChange={onDeliveryChange}
                onReviewsChange={onReviewsChange}
                counterpartName={counterpartName}
              />
            ) : null
          )}

          {activeTab === "invoice" && (
            !termsAgreed ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-6 text-center space-y-3">
                <p className="text-sm font-medium text-white">Terms not agreed yet</p>
                <p className="text-xs text-gray-400 max-w-md mx-auto">
                  First agree on the deal fee &amp; deliverables in Step 1, then complete deliverable verification in Step 2.
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange("terms")}
                  className="rounded-xl bg-peacock-teal px-4 py-2 text-xs font-bold text-peacock-on-teal hover:brightness-110 transition cursor-pointer"
                >
                  Go to 1. Terms →
                </button>
              </div>
            ) : invoiceState ? (
              <div className="space-y-3">
                {!deliveryComplete && !invoiceState.invoice && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-4 py-2.5 text-xs text-amber-200">
                    <span>Finish verifying deliverables in Step 2 to unlock invoicing.</span>
                    <button
                      type="button"
                      onClick={() => onTabChange("delivery")}
                      className="font-semibold underline hover:text-white cursor-pointer"
                    >
                      Go to 2. Delivery →
                    </button>
                  </div>
                )}
                <InvoicePanel
                  interestId={interestId}
                  invoiceState={invoiceState}
                  onChange={onInvoiceChange}
                  counterpartName={counterpartName}
                />
              </div>
            ) : null
          )}
        </div>
      </div>
    </div>
  )
}
