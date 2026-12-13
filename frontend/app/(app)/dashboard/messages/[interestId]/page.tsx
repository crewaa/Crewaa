"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, CheckCircle2, FileText, Handshake, IndianRupee, Loader2, Pencil, Send, User, X } from "lucide-react"

import { getThread, markRead, sendMessage, ThreadDetail } from "@/lib/messages"
import { getSafeImageUrl } from "@/lib/images"
import { useSession } from "@/lib/session"
import {
  EMPTY_RATE_CARD,
  RateCard,
  hasRateCardContent,
  updateCreatorRateCard,
} from "@/lib/rate-card"
import RateCardView from "@/components/dashboard/rate-card-view"
import RateCardEditor from "@/components/dashboard/rate-card-editor"
import {
  DealTerms, DeliveryState, InvoiceState, ReviewState,
  getDelivery, getInvoiceState, getReviews, getTerms,
} from "@/lib/deal-terms"
import DealWorkspaceModal, { WorkspaceTab } from "@/components/dashboard/deal-workspace-modal"
import SafetyMenu, { DisputeBanner } from "@/components/dashboard/safety-menu"
import { BlockState, Dispute, listDisputes } from "@/lib/trust"
import { errorMessage } from "@/lib/types"
import { useToast } from "@/components/ui/toast"
import { parseApiDate } from "@/lib/time"

function formatTime(iso: string): string {
  return (parseApiDate(iso) ?? new Date()).toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  })
}

export default function ThreadPage() {
  const router = useRouter()
  const toast = useToast()
  const { user } = useSession()
  const params = useParams<{ interestId: string }>()
  const interestId = Number(params.interestId)
  const [blockState, setBlockState] = useState<BlockState>({
    blocked: false, blocked_by_me: false,
  })
  const [disputes, setDisputes] = useState<Dispute[]>([])

  const [thread, setThread] = useState<ThreadDetail | null>(null)
  const [terms, setTerms] = useState<DealTerms | null>(null)
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("terms")
  const [showSharedRateCard, setShowSharedRateCard] = useState(false)
  const [rateCardModalOpen, setRateCardModalOpen] = useState(false)
  const [editingRateCard, setEditingRateCard] = useState(false)
  const [draftRateCard, setDraftRateCard] = useState<RateCard>(EMPTY_RATE_CARD)
  const [rateCardNote, setRateCardNote] = useState("")
  const [savingRateCard, setSavingRateCard] = useState(false)
  const [delivery, setDelivery] = useState<DeliveryState | null>(null)
  const [reviews, setReviews] = useState<ReviewState | null>(null)
  const [invoiceState, setInvoiceState] = useState<InvoiceState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [draft, setDraft] = useState("")
  const [sending, setSending] = useState(false)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        // Both in flight at once — the terms panel and the messages render
        // together, so serialising them only adds a round trip.
        // All in flight at once — they render together, so serialising them
        // only adds round trips. Each deal panel is secondary: a failure in any
        // of them must not blank the conversation.
        const [data, dealTerms, dealDelivery, dealReviews, dealInvoice] = await Promise.all([
          getThread(interestId),
          getTerms(interestId).catch(() => null),
          getDelivery(interestId).catch(() => null),
          getReviews(interestId).catch(() => null),
          getInvoiceState(interestId).catch(() => null),
        ])
        if (!cancelled) {
          setThread(data)
          if (data.creator_rate_card) {
            setDraftRateCard({ ...EMPTY_RATE_CARD, ...data.creator_rate_card })
          }
          setTerms(dealTerms)
          setDelivery(dealDelivery)
          setReviews(dealReviews)
          setInvoiceState(dealInvoice)
        }
        // Best-effort — an unread badge that doesn't clear is a cosmetic
        // issue, not one worth blocking the page load over.
        markRead(interestId).catch(() => {})
        listDisputes(interestId).then((res) => { if (!cancelled) setDisputes(res) }).catch(() => {})
      } catch (err) {
        if (!cancelled) setError(errorMessage(err, "Could not load this conversation."))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()

    // 4-second polling for active real-time conversation + deal stage updates
    const interval = setInterval(async () => {
      if (document.hidden) return
      try {
        const [fresh, freshTerms, freshDelivery, freshInvoice] = await Promise.all([
          getThread(interestId),
          getTerms(interestId).catch(() => null),
          getDelivery(interestId).catch(() => null),
          getInvoiceState(interestId).catch(() => null),
        ])
        if (cancelled) return
        if (freshTerms) setTerms(freshTerms)
        if (freshDelivery) setDelivery(freshDelivery)
        if (freshInvoice) setInvoiceState(freshInvoice)
        setThread((prev) => {
          if (!prev) return fresh
          if (
            fresh.messages.length !== prev.messages.length ||
            (fresh.messages.length > 0 &&
              fresh.messages[fresh.messages.length - 1].id !== prev.messages[prev.messages.length - 1]?.id)
          ) {
            markRead(interestId).catch(() => {})
            return fresh
          }
          return prev
        })
      } catch {
        // silent fallback on background poll
      }
    }, 4000)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [interestId])

  const scrollToBottom = (smooth = true) => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      })
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [thread?.messages.length])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || !thread) return

    setSending(true)
    try {
      const message = await sendMessage(interestId, body)
      setThread({ ...thread, messages: [...thread.messages, message] })
      setDraft("")
      setTimeout(() => scrollToBottom(true), 50)
    } catch (err) {
      toast.error(errorMessage(err, "Could not send that message."))
    } finally {
      setSending(false)
    }
  }

  function handleOpenRateCardModal() {
    const base = thread?.creator_rate_card
    if (base && hasRateCardContent(base)) {
      setDraftRateCard({ ...EMPTY_RATE_CARD, ...base })
      setEditingRateCard(false)
    } else {
      setDraftRateCard(EMPTY_RATE_CARD)
      setEditingRateCard(true)
    }
    setRateCardNote("")
    setRateCardModalOpen(true)
  }

  async function handleSaveDefaultRateCard() {
    setSavingRateCard(true)
    try {
      const saved = await updateCreatorRateCard(draftRateCard)
      setDraftRateCard({ ...EMPTY_RATE_CARD, ...saved })
      setThread((prev) => (prev ? { ...prev, creator_rate_card: saved } : prev))
      setEditingRateCard(false)
      toast.success("Commercial rate card saved to your profile.")
    } catch (err) {
      toast.error(errorMessage(err, "Could not save commercial rate card."))
    } finally {
      setSavingRateCard(false)
    }
  }

  async function handleSendRateCard() {
    if (!thread) return
    if (!hasRateCardContent(draftRateCard)) {
      toast.error("Add at least one deliverable or commercial charge before sending.")
      return
    }
    setSending(true)
    try {
      const message = await sendMessage(interestId, rateCardNote.trim(), {
        rate_card: draftRateCard,
      })
      setThread({ ...thread, messages: [...thread.messages, message] })
      setRateCardModalOpen(false)
      setRateCardNote("")
      setTimeout(() => scrollToBottom(true), 50)
      toast.success("Commercial rate card sent.")
    } catch (err) {
      toast.error(errorMessage(err, "Could not send rate card."))
    } finally {
      setSending(false)
    }
  }

  const isCreator = user?.role === "INFLUENCER"
  const closed = thread?.interest_status !== "interested"

  function openWorkspace(tab?: WorkspaceTab) {
    if (tab) {
      setWorkspaceTab(tab)
    } else if (invoiceState?.invoice || invoiceState?.can_create || delivery?.complete) {
      setWorkspaceTab("invoice")
    } else if (terms?.agreed) {
      setWorkspaceTab("delivery")
    } else {
      setWorkspaceTab("terms")
    }
    setWorkspaceOpen(true)
  }

  // Compute single current action label for the uncluttered progress bar
  const nextStage = (() => {
    if (!terms?.agreed) {
      return {
        tab: "terms" as WorkspaceTab,
        cta: terms?.can_respond ? "Review Offer" : terms?.current ? "View Offer" : "Propose Terms",
        highlight: Boolean(terms?.can_respond),
      }
    }
    if (!delivery?.complete) {
      return {
        tab: "delivery" as WorkspaceTab,
        cta: delivery?.can_review
          ? "Verify Delivery"
          : delivery?.can_submit
          ? "Add Delivery"
          : "View Delivery",
        highlight: Boolean(delivery?.can_review || delivery?.can_submit),
      }
    }
    if (invoiceState?.can_create) {
      return { tab: "invoice" as WorkspaceTab, cta: "Send Invoice", highlight: true }
    }
    if (invoiceState?.invoice?.status === "sent") {
      return {
        tab: "invoice" as WorkspaceTab,
        cta: invoiceState.can_mark_paid
          ? `Pay / Mark Paid`
          : `Invoice ${invoiceState.invoice.invoice_number}`,
        highlight: Boolean(invoiceState.can_mark_paid),
      }
    }
    if (invoiceState?.invoice?.status === "paid") {
      return {
        tab: "invoice" as WorkspaceTab,
        cta: `Paid · ${invoiceState.invoice.invoice_number}`,
        highlight: false,
      }
    }
    return { tab: "invoice" as WorkspaceTab, cta: "Open Invoice", highlight: false }
  })()

  return (
    <div className="relative flex h-[calc(100dvh-var(--app-header,4rem))] flex-col overflow-hidden">
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute top-[-20%] left-1/2 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[160px]" />
      </div>

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 px-3 sm:px-6 py-2 sm:py-3">
        {loading && (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-peacock-teal" />
            <span className="sr-only">Loading…</span>
          </div>
        )}

        {error && !loading && (
          <div className="py-8">
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 text-center"
            >
              {error}
            </p>
            <div className="mt-4 text-center">
              <button
                onClick={() => router.push("/dashboard/messages")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Messages
              </button>
            </div>
          </div>
        )}

        {thread && !loading && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Header bar: Back arrow, Counterpart info, Deal Terms toggle, Safety Menu */}
            <div className="shrink-0 mb-2 sm:mb-3 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-gradient-to-br from-peacock-surface to-peacock-deep p-3 sm:p-4 shadow-lg">
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/messages")}
                  className="rounded-xl p-1.5 text-gray-400 transition hover:bg-white/10 hover:text-white shrink-0"
                  title="Back to Messages"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                {thread.counterpart.avatar_url ? (
                  <img
                    src={getSafeImageUrl(thread.counterpart.avatar_url)}
                    alt={thread.counterpart.name}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 sm:h-11 sm:w-11 rounded-full border-2 border-peacock-teal object-cover shrink-0 shadow-sm"
                  />
                ) : (
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border-2 border-peacock-teal/60 bg-peacock-surface text-peacock-teal shrink-0 shadow-sm">
                    <User className="h-5 w-5" />
                  </div>
                )}

                <div className="min-w-0">
                  <h1 className="text-base sm:text-lg font-semibold text-white truncate leading-tight">
                    {thread.counterpart.name}
                  </h1>
                  {thread.counterpart.subtitle && (
                    <p className="text-xs text-gray-400 truncate mt-0.5">{thread.counterpart.subtitle}</p>
                  )}
                </div>
              </div>

              {/* Header actions — clean & minimal */}
              <div className="flex items-center gap-2 shrink-0">
                {thread.shared_rate_card && hasRateCardContent(thread.shared_rate_card) && (
                  <button
                    type="button"
                    onClick={() => setShowSharedRateCard((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition shadow-sm cursor-pointer ${
                      showSharedRateCard
                        ? "bg-peacock-teal text-peacock-on-teal"
                        : "border border-peacock-teal/35 bg-peacock-teal/10 text-peacock-teal hover:bg-peacock-teal/20"
                    }`}
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Shared Rates</span>
                  </button>
                )}

                {terms && (
                  <button
                    type="button"
                    onClick={() => openWorkspace()}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition shadow-sm cursor-pointer ${
                      invoiceState?.invoice?.status === "paid"
                        ? "border border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                        : nextStage.highlight
                        ? "bg-peacock-teal text-peacock-on-teal hover:brightness-110"
                        : "border border-white/15 bg-white/5 text-gray-200 hover:bg-white/10"
                    }`}
                  >
                    <Handshake className="h-3.5 w-3.5" />
                    <span>Deal &amp; Payout</span>
                  </button>
                )}

                <SafetyMenu
                  interestId={interestId}
                  counterpartName={thread.counterpart.name}
                  onBlockChange={setBlockState}
                />
              </div>
            </div>

            {/* Disputes Banner */}
            <div className="shrink-0">
              <DisputeBanner disputes={disputes} />
            </div>

            {/* Expandable Initial Shared Rate Card Drawer */}
            {thread.shared_rate_card && showSharedRateCard && (
              <div className="shrink-0 mb-2 max-h-56 overflow-y-auto rounded-2xl border border-white/10 bg-peacock-surface/95 p-3 sm:p-4 shadow-xl">
                <RateCardView
                  rateCard={thread.shared_rate_card}
                  title="Commercial Rate Card Shared at Application"
                />
              </div>
            )}

            {/* Single Sleek 4-Step Workflow Progress Bar */}
            {terms && (
              <div className="shrink-0 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {[
                    { tab: "terms" as WorkspaceTab, label: "1. Terms", done: Boolean(terms.agreed), active: !terms.agreed },
                    { tab: "delivery" as WorkspaceTab, label: "2. Delivery", done: Boolean(delivery?.complete), active: Boolean(terms.agreed && !delivery?.complete) },
                    { tab: "invoice" as WorkspaceTab, label: "3. Invoice", done: invoiceState?.invoice?.status === "paid", active: Boolean(delivery?.complete && invoiceState?.invoice?.status !== "paid") },
                  ].map((step, idx) => (
                    <div key={step.tab} className="flex items-center gap-1.5">
                      {idx > 0 && <span className="text-gray-600">→</span>}
                      <button
                        type="button"
                        onClick={() => openWorkspace(step.tab)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition cursor-pointer ${
                          step.done
                            ? "bg-emerald-500/15 text-emerald-300"
                            : step.active
                            ? "bg-peacock-teal/20 text-peacock-teal ring-1 ring-peacock-teal/40"
                            : "text-gray-500 hover:text-gray-300"
                        }`}
                      >
                        {step.done && <CheckCircle2 className="h-3 w-3" />}
                        <span>{step.label}</span>
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => openWorkspace(nextStage.tab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    nextStage.highlight
                      ? "bg-peacock-teal text-peacock-on-teal hover:brightness-110"
                      : "border border-white/15 bg-white/5 text-gray-200 hover:bg-white/10"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  {nextStage.cta}
                </button>
              </div>
            )}

            {/* Scrollable Messages Container */}
            <div
              ref={messagesContainerRef}
              className="flex-1 min-h-0 space-y-3 overflow-y-auto px-1 py-2"
            >
              {thread.messages.length === 0 && (
                <p className="py-12 text-center text-sm text-gray-500">
                  No messages yet — say hello.
                </p>
              )}
              {thread.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.is_mine ? "justify-end" : "justify-start"} items-end gap-2`}
                >
                  {!m.is_mine && (
                    <div className="shrink-0 mb-1">
                      {thread.counterpart.avatar_url ? (
                        <img
                          src={getSafeImageUrl(thread.counterpart.avatar_url)}
                          alt={thread.counterpart.name}
                          referrerPolicy="no-referrer"
                          className="h-7 w-7 rounded-full border border-white/10 object-cover"
                        />
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-peacock-teal">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                      m.is_mine
                        ? "bg-peacock-teal text-peacock-on-teal font-medium"
                        : "border border-white/10 bg-peacock-surface text-gray-100"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    {m.rate_card && hasRateCardContent(m.rate_card) && (
                      <div className="mt-2.5">
                        <RateCardView
                          rateCard={m.rate_card}
                          compact
                          accent={m.is_mine ? "on-teal" : "dark"}
                        />
                      </div>
                    )}
                    <p
                      className={`mt-1 text-[11px] ${
                        m.is_mine ? "text-peacock-on-teal/70" : "text-gray-400"
                      }`}
                    >
                      {formatTime(m.created_at)}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Bottom Anchored Input Bar */}
            <div className="shrink-0 pt-2 pb-1 border-t border-white/10">
              {closed ? (
                <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center text-sm text-gray-500">
                  This interest was withdrawn — the conversation is closed.
                </p>
              ) : blockState.blocked ? (
                <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center text-sm text-gray-500">
                  {blockState.blocked_by_me
                    ? "You blocked this conversation. Unblock from the shield menu to message again."
                    : `${thread.counterpart.name} has blocked messaging on this deal.`}
                </p>
              ) : (
                <form onSubmit={handleSend} className="flex items-center gap-2">
                  {isCreator && (
                    <button
                      type="button"
                      onClick={handleOpenRateCardModal}
                      disabled={sending}
                      title="Send Commercial Rate Card"
                      className="flex items-center gap-1.5 rounded-xl border border-peacock-teal/40 bg-peacock-teal/15 px-3 py-3 text-xs font-semibold text-peacock-teal transition hover:bg-peacock-teal hover:text-peacock-on-teal shrink-0 cursor-pointer"
                    >
                      <IndianRupee className="h-4 w-4" />
                      <span className="hidden sm:inline">Rate Card</span>
                    </button>
                  )}
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message…"
                    disabled={sending}
                    className="flex-1 rounded-xl border border-white/10 bg-peacock-surface px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none focus:ring-1 focus:ring-peacock-teal shadow-inner"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="flex items-center gap-2 rounded-xl bg-peacock-teal px-5 py-3 text-sm font-bold text-peacock-on-teal transition hover:brightness-110 disabled:opacity-50 shadow-md shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Creator Commercial Rate Card Modal inside Chat */}
      {rateCardModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRateCardModalOpen(false)
          }}
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/15 bg-gradient-to-b from-peacock-surface to-peacock-deep p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold font-display text-white flex items-center gap-2">
                  <IndianRupee className="h-5 w-5 text-peacock-teal" />
                  Commercial Rate Card
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Review, customize, or save your commercials and share them directly in chat.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRateCard((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-gray-200 hover:border-peacock-teal/40 hover:text-peacock-teal transition cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {editingRateCard ? "Preview" : "Edit Rates"}
                </button>
                <button
                  type="button"
                  onClick={() => setRateCardModalOpen(false)}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {editingRateCard ? (
              <div className="space-y-4">
                <RateCardEditor value={draftRateCard} onChange={setDraftRateCard} compact />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveDefaultRateCard}
                    disabled={savingRateCard}
                    className="rounded-xl border border-peacock-teal/40 bg-peacock-teal/15 px-4 py-2 text-xs font-semibold text-peacock-teal hover:bg-peacock-teal hover:text-peacock-on-teal transition cursor-pointer disabled:opacity-50"
                  >
                    {savingRateCard ? "Saving…" : "Save as My Default Commercials"}
                  </button>
                </div>
              </div>
            ) : hasRateCardContent(draftRateCard) ? (
              <RateCardView rateCard={draftRateCard} title="Your Commercial Rate Card" />
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 p-5 text-center text-sm text-gray-400">
                No commercial rates defined yet. Click &ldquo;Edit Rates&rdquo; to add your pricing &amp; charges.
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Optional Note with Rate Card
              </label>
              <input
                type="text"
                value={rateCardNote}
                onChange={(e) => setRateCardNote(e.target.value)}
                placeholder="e.g. Here is my standard rate card — happy to customize for a bundle!"
                className="w-full rounded-xl border border-white/10 bg-peacock-deep px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setRateCardModalOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sending || !hasRateCardContent(draftRateCard)}
                onClick={handleSendRateCard}
                className="inline-flex items-center gap-2 rounded-xl bg-peacock-teal px-5 py-2.5 text-sm font-semibold text-peacock-on-teal hover:brightness-110 transition cursor-pointer disabled:opacity-50"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send Commercial Rate Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabbed Deal Workspace Modal (1. Terms -> 2. Delivery -> 3. Invoice) */}
      {terms && thread && (
        <DealWorkspaceModal
          open={workspaceOpen}
          activeTab={workspaceTab}
          onTabChange={setWorkspaceTab}
          onClose={() => setWorkspaceOpen(false)}
          interestId={interestId}
          counterpartName={thread.counterpart.name}
          terms={terms}
          delivery={delivery}
          reviews={reviews}
          invoiceState={invoiceState}
          onTermsChange={(next) => {
            setTerms(next)
            getDelivery(interestId).then(setDelivery).catch(() => {})
            getInvoiceState(interestId).then(setInvoiceState).catch(() => {})
          }}
          onDeliveryChange={(nextDelivery) => {
            setDelivery(nextDelivery)
            getInvoiceState(interestId).then(setInvoiceState).catch(() => {})
          }}
          onReviewsChange={setReviews}
          onInvoiceChange={setInvoiceState}
        />
      )}
    </div>
  )
}
