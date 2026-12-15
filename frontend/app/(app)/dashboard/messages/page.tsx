"use client"
 
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Loader2, MessageCircle, User } from "lucide-react"

import { listThreads, ThreadSummary } from "@/lib/messages"
import { getSafeImageUrl } from "@/lib/images"
import { errorMessage } from "@/lib/types"
import { parseApiDate } from "@/lib/time"

function timeAgo(iso: string): string {
  const diffMs = Date.now() - (parseApiDate(iso)?.getTime() ?? Date.now())
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

/**
 * Shared across both roles, same as /dashboard/profile — a brand's thread
 * shows the creator's identity, a creator's thread shows the brand's, and
 * the server decides which based on who's asking.
 */
export default function MessagesPage() {
  const router = useRouter()
  const [threads, setThreads] = useState<ThreadSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await listThreads()
        if (!cancelled) setThreads(data)
      } catch (err) {
        if (!cancelled) setError(errorMessage(err, "Could not load your messages."))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()

    const interval = setInterval(() => {
      listThreads()
        .then((data) => { if (!cancelled) setThreads(data) })
        .catch(() => {})
    }, 6000)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  return (
    <div className="relative">
      <main className="mx-auto max-w-5xl px-6 py-12">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-8 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </button>

        <h1 className="mb-2 text-4xl font-display font-semibold tracking-tight md:text-5xl">Messages</h1>
        <p className="mb-10 text-base text-gray-400 sm:text-lg">
          Your active deal threads — chat, negotiate offers, verify deliverables, and settle invoices.
        </p>

        {loading && (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
            <span className="sr-only">Loading…</span>
          </div>
        )}

        {error && !loading && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        {!loading && !error && threads.length === 0 && (
          <div className="py-20 text-center">
            <MessageCircle className="mx-auto mb-4 h-10 w-10 text-gray-600" aria-hidden="true" />
            <p className="text-xl text-gray-400">No conversations yet</p>
            <p className="mt-2 text-sm text-gray-500">
              Once you send or receive a message on an interest, it&apos;ll show up here.
            </p>
          </div>
        )}

        {!loading && threads.length > 0 && (
          <div className="space-y-4">
            {threads.map((t) => (
              <button
                key={t.interest_id}
                onClick={() => router.push(`/dashboard/messages/${t.interest_id}`)}
                className="w-full rounded-xl border border-white/10 bg-[#111114] p-5 sm:p-6 text-left transition hover:border-white/25 hover:bg-[#151519] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    {t.counterpart.avatar_url ? (
                      <img
                        src={getSafeImageUrl(t.counterpart.avatar_url)}
                        alt={t.counterpart.name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 rounded-full border border-peacock-teal/50 object-cover shrink-0 shadow-sm"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5 text-peacock-teal shrink-0">
                        <User className="h-6 w-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base sm:text-lg font-semibold text-white">{t.counterpart.name}</h2>
                        {t.interest_status === "withdrawn" && (
                          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-gray-500">
                            Closed
                          </span>
                        )}
                      </div>
                      {t.counterpart.subtitle && (
                        <p className="mt-0.5 text-xs sm:text-sm text-gray-400 truncate">{t.counterpart.subtitle}</p>
                      )}
                      {t.last_message && (
                        <p className="mt-1.5 truncate text-xs sm:text-sm text-gray-300">{t.last_message}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    {t.last_message_at && (
                      <span className="text-xs text-gray-500">{timeAgo(t.last_message_at)}</span>
                    )}
                    {t.unread_count > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-peacock-teal px-1.5 text-xs font-bold text-peacock-on-teal shadow-sm">
                        {t.unread_count}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
