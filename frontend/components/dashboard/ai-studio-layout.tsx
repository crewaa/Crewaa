"use client"

import Link from "next/link"
import { ArrowRight, ArrowUpRight, Lock, type LucideIcon } from "lucide-react"

/**
 * Minimalist studio tool card.
 *
 * `locked` explains an incomplete-profile prerequisite up front and routes
 * straight to setup rather than letting a user hit a 404 downstream.
 */
export function AICard({
  title,
  description,
  action,
  badge,
  eyebrow,
  icon: Icon,
  href,
  onClick,
  locked = false,
  lockedReason,
  lockedHref,
  lockedAction,
  className = "",
}: {
  title: string
  description: string
  action?: string
  badge?: string
  eyebrow?: string
  icon?: LucideIcon
  accent?: "indigo" | "cyan" | "amber" | "ai" | "suite" | "crew"
  href?: string
  onClick?: () => void
  /** Disables the action and explains what to do first. */
  locked?: boolean
  lockedReason?: string
  lockedHref?: string
  lockedAction?: string
  className?: string
}) {
  const baseCard =
    "group relative flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-6 text-left transition-all duration-200"

  const inner = (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-200 transition group-hover:border-white/20 group-hover:text-white">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            {eyebrow && (
              <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
                {eyebrow}
              </span>
            )}
          </div>

          {badge ? (
            <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-zinc-400">
              {badge}
            </span>
          ) : locked ? (
            <Lock className="h-4 w-4 text-zinc-500" aria-hidden="true" />
          ) : (
            <ArrowUpRight
              className="h-4 w-4 text-zinc-600 transition duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
              aria-hidden="true"
            />
          )}
        </div>

        <div>
          <h3 className="font-display text-xl font-semibold tracking-tight text-white">
            {title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-white/[0.06]">
        {locked ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-zinc-500">
              {lockedReason ?? "Complete your profile to unlock"}
            </span>
            {lockedHref && (
              <Link
                href={lockedHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-zinc-200"
              >
                {lockedAction ?? "Complete profile"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        ) : (
          action && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 transition group-hover:text-white">
              {action}
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          )
        )}
      </div>
    </>
  )

  if (!locked && href) {
    return (
      <Link
        href={href}
        className={`${baseCard} hover:border-white/25 hover:bg-[#151519] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${className}`}
      >
        {inner}
      </Link>
    )
  }

  if (!locked && onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseCard} w-full cursor-pointer hover:border-white/25 hover:bg-[#151519] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${className}`}
      >
        {inner}
      </button>
    )
  }

  return <div className={`${baseCard} ${locked ? "opacity-85" : ""} ${className}`}>{inner}</div>
}
