"use client"

import { useEffect, useState } from "react"
import {
  CheckCircle2,
  Download,
  FileText,
  IndianRupee,
  Loader2,
  Plus,
  Printer,
  Send,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react"

import {
  CreateInvoiceInput,
  DealInvoice,
  InvoiceLineItemInput,
  InvoiceState,
  cancelInvoice,
  createInvoice,
  fetchInvoicePdfBlob,
  formatFee,
  markInvoicePaid,
} from "@/lib/deal-terms"
import { errorMessage } from "@/lib/types"
import { useToast } from "@/components/ui/toast"

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
}

function openPrintableInvoice(inv: DealInvoice) {
  const rows = inv.line_items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #e5e7eb;">${escapeHtml(item.description)}</td>
        <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">${item.quantity}</td>
        <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">${escapeHtml(formatFee(item.unit_price, inv.currency))}</td>
        <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">${escapeHtml(formatFee(item.amount, inv.currency))}</td>
      </tr>`
    )
    .join("")

  const payoutBlock =
    inv.payment_method === "upi"
      ? `<p><strong>UPI ID:</strong> ${escapeHtml(inv.upi_id || "—")}</p>`
      : inv.payment_method === "bank_transfer"
      ? `
        <p><strong>Account Name:</strong> ${escapeHtml(inv.bank_account_name || "—")}</p>
        <p><strong>Account Number:</strong> ${escapeHtml(inv.bank_account_number || "—")}</p>
        <p><strong>IFSC:</strong> ${escapeHtml(inv.bank_ifsc || "—")}${inv.bank_name ? ` (${escapeHtml(inv.bank_name)})` : ""}</p>
      `
      : `<p><strong>Payment Method:</strong> Direct Arrangement</p>`

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(inv.invoice_number)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111827; padding: 36px; max-width: 780px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 18px; margin-bottom: 24px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; text-transform: uppercase; background: ${inv.status === "paid" ? "#d1fae5" : "#fef3c7"}; color: ${inv.status === "paid" ? "#065f46" : "#92400e"}; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
    th { text-align: left; background: #f3f4f6; padding: 10px; border-bottom: 1px solid #d1d5db; font-size: 12px; text-transform: uppercase; color: #4b5563; }
    .totals { width: 280px; margin-left: auto; font-size: 14px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .totals .grand { border-top: 2px solid #111827; font-size: 17px; font-weight: 700; padding-top: 8px; margin-top: 6px; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 style="margin:0;font-size:26px;color:#0f172a;">INVOICE</h1>
      <p style="margin:4px 0 0;color:#4b5563;font-size:14px;">${escapeHtml(inv.invoice_number)}</p>
    </div>
    <div style="text-align:right;">
      <span class="badge">${escapeHtml(inv.status)}</span>
      <p style="margin:8px 0 0;font-size:13px;color:#4b5563;">Issue Date: ${escapeHtml(inv.issue_date)}</p>
      ${inv.due_date ? `<p style="margin:2px 0 0;font-size:13px;color:#4b5563;">Due Date: ${escapeHtml(inv.due_date)}</p>` : ""}
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px;">From (Creator)</div>
      <div style="font-weight:700;font-size:15px;">${escapeHtml(inv.creator_name)}</div>
      <div>${escapeHtml(inv.creator_email)}</div>
      ${inv.creator_location ? `<div>${escapeHtml(inv.creator_location)}</div>` : ""}
      ${inv.creator_tax_id ? `<div>Tax ID / GSTIN: ${escapeHtml(inv.creator_tax_id)}</div>` : ""}
    </div>
    <div class="box">
      <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px;">Bill To (Brand)</div>
      <div style="font-weight:700;font-size:15px;">${escapeHtml(inv.brand_name)}</div>
      <div>${escapeHtml(inv.brand_email)}</div>
      ${inv.brand_tax_id ? `<div>Tax ID / GSTIN: ${escapeHtml(inv.brand_tax_id)}</div>` : ""}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Rate</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${escapeHtml(formatFee(inv.subtotal, inv.currency))}</span></div>
    <div><span>Tax (${escapeHtml(inv.tax_rate_pct)}%)</span><span>${escapeHtml(formatFee(inv.tax_amount, inv.currency))}</span></div>
    <div class="grand"><span>Total Due</span><span>${escapeHtml(formatFee(inv.total_amount, inv.currency))}</span></div>
  </div>
  <div class="box" style="margin-top:24px;">
    <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:6px;">Payment Instructions</div>
    ${payoutBlock}
    ${inv.payment_terms ? `<p><strong>Terms:</strong> ${escapeHtml(inv.payment_terms)}</p>` : ""}
    ${inv.notes ? `<p><strong>Notes:</strong> ${escapeHtml(inv.notes)}</p>` : ""}
    ${inv.payment_reference ? `<p style="color:#065f46;"><strong>Paid Reference:</strong> ${escapeHtml(inv.payment_reference)}</p>` : ""}
  </div>
</body>
</html>`

  const iframe = document.createElement("iframe")
  iframe.style.position = "fixed"
  iframe.style.right = "0"
  iframe.style.bottom = "0"
  iframe.style.width = "0"
  iframe.style.height = "0"
  iframe.style.border = "0"
  iframe.setAttribute("aria-hidden", "true")

  const cleanup = () => {
    setTimeout(() => iframe.remove(), 1000)
  }

  iframe.onload = () => {
    const win = iframe.contentWindow
    if (!win) {
      cleanup()
      return
    }
    win.addEventListener("afterprint", cleanup, { once: true })
    win.focus()
    win.print()
    setTimeout(cleanup, 60_000)
  }

  iframe.srcdoc = html
  document.body.appendChild(iframe)
}

export default function InvoicePanel({
  interestId,
  invoiceState,
  onChange,
  counterpartName,
}: {
  interestId: number
  invoiceState: InvoiceState
  onChange: (next: InvoiceState) => void
  counterpartName: string
}) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  // Draft form fields (hydrated from prefill when creator unlocks invoicing)
  const [currency, setCurrency] = useState("INR")
  const [lineItems, setLineItems] = useState<InvoiceLineItemInput[]>([
    { description: "", quantity: 1, unit_price: "" },
  ])
  const [taxRatePct, setTaxRatePct] = useState("0")
  const [issueDate, setIssueDate] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [paymentTerms, setPaymentTerms] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "bank_transfer" | "other">("upi")
  const [upiId, setUpiId] = useState("")
  const [bankAccountName, setBankAccountName] = useState("")
  const [bankAccountNumber, setBankAccountNumber] = useState("")
  const [bankIfsc, setBankIfsc] = useState("")
  const [bankName, setBankName] = useState("")
  const [creatorTaxId, setCreatorTaxId] = useState("")
  const [brandTaxId, setBrandTaxId] = useState("")
  const [notes, setNotes] = useState("")

  // Brand mark-paid fields
  const [markingPaid, setMarkingPaid] = useState(false)
  const [paymentRef, setPaymentRef] = useState("")
  const [paymentNote, setPaymentNote] = useState("")

  useEffect(() => {
    const prefill = invoiceState.prefill
    if (!prefill) return
    setCurrency(prefill.currency || "INR")
    setLineItems(
      prefill.line_items.length
        ? prefill.line_items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unit_price,
          }))
        : [{ description: "Campaign Deliverables", quantity: 1, unit_price: prefill.agreed_fee }]
    )
    setIssueDate(prefill.issue_date || "")
    setDueDate(prefill.due_date || "")
    setPaymentTerms(prefill.payment_terms || "")
    setBankAccountName(prefill.creator_name || "")
  }, [invoiceState.prefill, invoiceState.offer_id])

  if (!invoiceState.offer_id) return null

  const computedSubtotal = lineItems.reduce((sum, item) => {
    const price = Number(item.unit_price) || 0
    const qty = Number(item.quantity) || 0
    return sum + price * qty
  }, 0)
  const computedTax = (computedSubtotal * (Number(taxRatePct) || 0)) / 100
  const computedTotal = computedSubtotal + computedTax

  function updateItem(index: number, patch: Partial<InvoiceLineItemInput>) {
    setLineItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    )
  }

  async function handleSendInvoice(e: React.FormEvent) {
    e.preventDefault()
    const cleanItems = lineItems
      .filter((i) => i.description.trim() && Number(i.unit_price) > 0 && Number(i.quantity) >= 1)
      .map((i) => ({
        description: i.description.trim(),
        quantity: Number(i.quantity),
        unit_price: i.unit_price.trim(),
      }))

    if (!cleanItems.length) {
      toast.error("Add at least one valid line item with amount.")
      return
    }

    const payload: CreateInvoiceInput = {
      currency,
      line_items: cleanItems,
      tax_rate_pct: taxRatePct.trim() || "0",
      issue_date: issueDate || null,
      due_date: dueDate || null,
      payment_terms: paymentTerms.trim() || null,
      payment_method: paymentMethod,
      upi_id: paymentMethod === "upi" ? upiId.trim() || null : null,
      bank_account_name: paymentMethod === "bank_transfer" ? bankAccountName.trim() || null : null,
      bank_account_number: paymentMethod === "bank_transfer" ? bankAccountNumber.trim() || null : null,
      bank_ifsc: paymentMethod === "bank_transfer" ? bankIfsc.trim() || null : null,
      bank_name: paymentMethod === "bank_transfer" ? bankName.trim() || null : null,
      creator_tax_id: creatorTaxId.trim() || null,
      brand_tax_id: brandTaxId.trim() || null,
      notes: notes.trim() || null,
    }

    setBusy(true)
    try {
      const next = await createInvoice(interestId, payload)
      onChange(next)
      toast.success(`Invoice ${next.invoice?.invoice_number ?? ""} sent to ${counterpartName}.`)
    } catch (err) {
      toast.error(errorMessage(err, "Could not send invoice."))
    } finally {
      setBusy(false)
    }
  }

  async function handleMarkPaid() {
    if (!invoiceState.invoice) return
    setBusy(true)
    try {
      const next = await markInvoicePaid(interestId, invoiceState.invoice.id, {
        payment_reference: paymentRef.trim() || null,
        payment_note: paymentNote.trim() || null,
      })
      onChange(next)
      setMarkingPaid(false)
      setPaymentRef("")
      setPaymentNote("")
      toast.success("Invoice marked as paid.")
    } catch (err) {
      toast.error(errorMessage(err, "Could not mark invoice as paid."))
    } finally {
      setBusy(false)
    }
  }

  async function handleCancelInvoice() {
    if (!invoiceState.invoice) return
    setBusy(true)
    try {
      const next = await cancelInvoice(interestId, invoiceState.invoice.id)
      onChange(next)
      toast.success("Invoice cancelled. You can issue a revised invoice.")
    } catch (err) {
      toast.error(errorMessage(err, "Could not cancel invoice."))
    } finally {
      setBusy(false)
    }
  }

  async function handleDownloadPdf(inv: DealInvoice) {
    setDownloadingPdf(true)
    try {
      const blob = await fetchInvoicePdfBlob(interestId, inv.id)
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${inv.invoice_number}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      toast.error(errorMessage(err, "Could not download invoice PDF."))
    } finally {
      setDownloadingPdf(false)
    }
  }

  const active = invoiceState.invoice

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-medium text-gray-200">
          <FileText className="h-4 w-4 text-peacock-teal" />
          Direct Invoice &amp; Payment
        </h2>
        {active ? (
          <span
            className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
              active.status === "paid"
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            {active.status === "paid" ? "Paid" : "Awaiting Payment"}
          </span>
        ) : invoiceState.delivery_complete ? (
          <span className="rounded-full bg-peacock-teal/15 px-3 py-0.5 text-xs font-semibold text-peacock-teal">
            Deliverables Verified — Ready to Invoice
          </span>
        ) : (
          <span className="rounded-full bg-white/5 px-3 py-0.5 text-xs text-gray-400">
            Locked Until Deliverables Verified
          </span>
        )}
      </div>

      {/* Step 1: Not yet unlocked */}
      {!active && !invoiceState.delivery_complete && (
        <div className="rounded-xl border border-dashed border-white/15 bg-black/20 p-4 text-sm text-gray-400">
          <p>{invoiceState.blocked_reason}</p>
          <p className="mt-1 text-xs text-gray-500">
            Once {counterpartName} verifies and approves every agreed deliverable above, the creator can send a direct invoice for payment.
          </p>
        </div>
      )}

      {/* Step 2: Unlocked, waiting for creator (Brand view) */}
      {!active && invoiceState.delivery_complete && !invoiceState.can_create && (
        <div className="rounded-xl border border-peacock-teal/30 bg-peacock-teal/[0.06] p-4 text-sm text-gray-300">
          All deliverables are verified. Waiting for {counterpartName} to send their direct invoice with payout details.
        </div>
      )}

      {/* Step 3: Unlocked, Creator Invoice Composer */}
      {!active && invoiceState.can_create && (
        <form onSubmit={handleSendInvoice} className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-black/20 p-3.5 text-xs text-gray-300 flex flex-wrap justify-between gap-2">
            <div>
              <span className="text-gray-500">From:</span>{" "}
              <span className="font-medium text-white">{invoiceState.prefill?.creator_name}</span>
            </div>
            <div>
              <span className="text-gray-500">Bill To:</span>{" "}
              <span className="font-medium text-white">{invoiceState.prefill?.brand_name}</span>
            </div>
          </div>

          {/* Line items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium uppercase tracking-wide text-gray-400">
                Line Items
              </label>
              <button
                type="button"
                onClick={() =>
                  setLineItems((prev) => [...prev, { description: "", quantity: 1, unit_price: "" }])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-peacock-teal hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add line
              </button>
            </div>

            {lineItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(idx, { description: e.target.value })}
                  placeholder="Deliverable or fee description"
                  required
                  className="col-span-12 sm:col-span-6 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                />
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) || 1 })}
                  placeholder="Qty"
                  className="col-span-4 sm:col-span-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-sm text-white focus:border-peacock-teal focus:outline-none"
                />
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={item.unit_price}
                  onChange={(e) => updateItem(idx, { unit_price: e.target.value })}
                  placeholder={`Price (${currency})`}
                  required
                  className="col-span-6 sm:col-span-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                />
                {lineItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-2 sm:col-span-1 flex justify-center p-2 text-gray-500 hover:text-red-400 cursor-pointer"
                    title="Remove line item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Dates, Tax, GSTIN */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Issue Date</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-peacock-teal focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-peacock-teal focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">GST / Tax %</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={taxRatePct}
                onChange={(e) => setTaxRatePct(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-peacock-teal focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Your PAN / GSTIN (optional)</label>
              <input
                type="text"
                value={creatorTaxId}
                onChange={(e) => setCreatorTaxId(e.target.value)}
                placeholder="e.g. 27ABCDE1234F1Z5"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Brand GSTIN (optional)</label>
              <input
                type="text"
                value={brandTaxId}
                onChange={(e) => setBrandTaxId(e.target.value)}
                placeholder="Brand tax ID if applicable"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
              />
            </div>
          </div>

          {/* Payout Method */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-3.5">
            <label className="block text-xs font-medium uppercase tracking-wide text-gray-400">
              Payout Method for Brand
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "upi", label: "UPI" },
                  { id: "bank_transfer", label: "Bank Transfer (NEFT / IMPS)" },
                  { id: "other", label: "Other / Direct" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    paymentMethod === m.id
                      ? "bg-peacock-teal text-peacock-on-teal"
                      : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {paymentMethod === "upi" && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">UPI ID *</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis / yourname@oksbi"
                  required
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                />
              </div>
            )}

            {paymentMethod === "bank_transfer" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                  placeholder="Account holder name *"
                  required
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                />
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder="Account number *"
                  required
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                />
                <input
                  type="text"
                  value={bankIfsc}
                  onChange={(e) => setBankIfsc(e.target.value)}
                  placeholder="IFSC Code *"
                  required
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                />
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Bank name (optional)"
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Payment Terms &amp; Conditions</label>
              <input
                type="text"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                placeholder="e.g. Net 7 days on deliverable verification"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Invoice Notes (optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional note for accounts team"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
              />
            </div>
          </div>

          {/* Summary Bar + Submit */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-peacock-teal/30 bg-peacock-teal/[0.08] p-3.5">
            <div className="text-sm">
              <span className="text-gray-400">Total Invoice: </span>
              <span className="text-lg font-bold text-white">
                {formatFee(computedTotal.toFixed(2), currency)}
              </span>
              {computedTax > 0 && (
                <span className="ml-2 text-xs text-gray-400">
                  (incl. {taxRatePct}% tax)
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-peacock-teal px-5 py-2.5 text-sm font-bold text-peacock-on-teal transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send Invoice to Brand
            </button>
          </div>
        </form>
      )}

      {/* Step 4: Active Invoice View (Sent or Paid) */}
      {active && (
        <div className="rounded-xl border border-white/15 bg-peacock-deep/70 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white">{active.invoice_number}</span>
                {active.status === "paid" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" /> Paid
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-gray-400">
                Issued {active.issue_date}
                {active.due_date ? ` · Due ${active.due_date}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => handleDownloadPdf(active)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-peacock-teal px-3 py-1.5 text-xs font-semibold text-peacock-on-teal hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
              >
                {downloadingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => openPrintableInvoice(active)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-white/10 transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
              <p className="text-gray-500 uppercase tracking-wider mb-1">From</p>
              <p className="font-semibold text-white">{active.creator_name}</p>
              <p className="text-gray-400">{active.creator_email}</p>
              {active.creator_tax_id && <p className="text-gray-400 mt-0.5">Tax ID: {active.creator_tax_id}</p>}
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
              <p className="text-gray-500 uppercase tracking-wider mb-1">Bill To</p>
              <p className="font-semibold text-white">{active.brand_name}</p>
              <p className="text-gray-400">{active.brand_email}</p>
              {active.brand_tax_id && <p className="text-gray-400 mt-0.5">Tax ID: {active.brand_tax_id}</p>}
            </div>
          </div>

          {/* Itemized table */}
          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 text-gray-400 uppercase">
                <tr>
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Rate</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-gray-200">
                {active.line_items.map((item, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2">{item.description}</td>
                    <td className="px-3 py-2 text-right">{item.quantity}</td>
                    <td className="px-3 py-2 text-right">{formatFee(item.unit_price, active.currency)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-white">
                      {formatFee(item.amount, active.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-end gap-1 text-xs">
            <div className="flex w-48 justify-between text-gray-400">
              <span>Subtotal</span>
              <span>{formatFee(active.subtotal, active.currency)}</span>
            </div>
            {Number(active.tax_rate_pct) > 0 && (
              <div className="flex w-48 justify-between text-gray-400">
                <span>Tax ({active.tax_rate_pct}%)</span>
                <span>{formatFee(active.tax_amount, active.currency)}</span>
              </div>
            )}
            <div className="flex w-48 justify-between border-t border-white/15 pt-1.5 text-sm font-bold text-white">
              <span>Total</span>
              <span className="text-peacock-teal">{formatFee(active.total_amount, active.currency)}</span>
            </div>
          </div>

          {/* Payout Details */}
          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs space-y-1">
            <p className="text-gray-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
              <IndianRupee className="h-3.5 w-3.5 text-peacock-teal" /> Direct Payout Details
            </p>
            {active.payment_method === "upi" && active.upi_id && (
              <p className="text-gray-200">
                <span className="text-gray-400">UPI ID:</span>{" "}
                <span className="font-mono font-semibold text-white">{active.upi_id}</span>
              </p>
            )}
            {active.payment_method === "bank_transfer" && (
              <div className="space-y-0.5 text-gray-200">
                <p><span className="text-gray-400">Account Holder:</span> {active.bank_account_name}</p>
                <p><span className="text-gray-400">Account No:</span> <span className="font-mono">{active.bank_account_number}</span></p>
                <p><span className="text-gray-400">IFSC:</span> <span className="font-mono">{active.bank_ifsc}</span>{active.bank_name ? ` · ${active.bank_name}` : ""}</p>
              </div>
            )}
            {active.payment_terms && (
              <p className="text-gray-400"><span className="text-gray-500">Terms:</span> {active.payment_terms}</p>
            )}
            {active.notes && (
              <p className="text-gray-400"><span className="text-gray-500">Notes:</span> {active.notes}</p>
            )}
          </div>

          {active.status === "paid" && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Payment recorded on {new Date(active.paid_at || active.sent_at).toLocaleDateString()}
              </p>
              {active.payment_reference && <p>Reference / UTR: <span className="font-mono font-semibold">{active.payment_reference}</span></p>}
              {active.payment_note && <p className="italic">&ldquo;{active.payment_note}&rdquo;</p>}
            </div>
          )}

          {/* Brand action: Mark Paid */}
          {invoiceState.can_mark_paid && (
            <div className="border-t border-white/10 pt-3">
              {markingPaid ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Transaction / UTR Reference (optional)"
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                  />
                  <input
                    type="text"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    placeholder="Payment note (optional)"
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-peacock-teal focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleMarkPaid}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-emerald-950 hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                    >
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      Confirm Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => setMarkingPaid(false)}
                      className="rounded-lg border border-white/15 px-3 py-2 text-xs text-gray-300 hover:bg-white/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setMarkingPaid(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-emerald-950 hover:bg-emerald-500 transition cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Invoice as Paid
                </button>
              )}
            </div>
          )}

          {/* Creator action: Cancel & Revise */}
          {invoiceState.can_cancel && (
            <div className="flex justify-end border-t border-white/10 pt-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleCancelInvoice}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50 transition cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel &amp; Reissue Invoice
              </button>
            </div>
          )}
        </div>
      )}

      {/* History */}
      {invoiceState.history.length > 0 && (
        <details className="border-t border-white/10 pt-3">
          <summary className="cursor-pointer text-xs text-gray-400 hover:text-gray-200">
            Previous cancelled invoices ({invoiceState.history.length})
          </summary>
          <ul className="mt-2 space-y-1.5 text-xs text-gray-400">
            {invoiceState.history.map((h) => (
              <li key={h.id} className="flex justify-between rounded-lg border border-white/10 bg-black/20 px-3 py-2">
                <span>{h.invoice_number} (Cancelled)</span>
                <span>{formatFee(h.total_amount, h.currency)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
