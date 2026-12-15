"use client"

import Link from "next/link"
import {
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  Check,
  Inbox,
  Megaphone,
  MessageCircle,
  Search,
  WandSparkles,
} from "lucide-react"
import { AICard } from "@/components/dashboard/ai-studio-layout"
import { useHasBrandProfile } from "@/lib/profile-status"

export default function BrandStudio() {
  const { hasProfile, loading } = useHasBrandProfile()
  const locked = !loading && hasProfile === false

  const steps = [
    {
      num: "01",
      label: "Brand profile",
      done: Boolean(hasProfile),
      href: "/dashboard/brand-profile",
    },
    {
      num: "02",
      label: "Create campaign",
      done: false,
      href: "/dashboard/brand/campaigns",
    },
    {
      num: "03",
      label: "Discover creators",
      done: false,
      href: "/dashboard/brand/discover",
    },
    {
      num: "04",
      label: "Manage deals",
      done: false,
      href: "/dashboard/brand/interested",
    },
  ]

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-12">
      {/* Minimal Header */}
      <header className="flex flex-col gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
            Brand Workspace
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Brand Studio
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Discover vetted creators, publish campaigns, and manage deals end-to-end.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/brand-profile"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
          >
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            Brand Profile
          </Link>
          <Link
            href="/dashboard/brand/campaigns"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
          >
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            Campaigns
          </Link>
          <Link
            href="/dashboard/messages"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Messages
          </Link>
        </div>
      </header>

      {/* Onboarding notice if profile incomplete */}
      {locked && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#111114] px-4 py-3">
          <p className="text-sm text-zinc-300">
            Add your brand profile, industry, and budget range to unlock creator matching.
          </p>
          <Link
            href="/dashboard/brand-profile"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-zinc-200"
          >
            Complete profile <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Compact 4-step workflow bar */}
      <section className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-[#0D0D10]">
        <div className="grid divide-y divide-white/10 sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
          {steps.map((step) => (
            <Link
              key={step.num}
              href={step.href}
              className="group flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs text-zinc-500">{step.num}</span>
                <span className="truncate text-sm font-medium text-zinc-200 group-hover:text-white">
                  {step.label}
                </span>
              </div>
              {step.done ? (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-black">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
              ) : (
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* Core Tools Grid */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-widest text-zinc-500">
            Workspace Tools
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <AICard
            eyebrow="AI Matching"
            icon={Search}
            title="Discover Creators"
            description="Rank creators against your campaign brief with Authenticity Scores, metrics, and empirical fit reasons."
            action="Discover creators"
            href="/dashboard/brand/discover"
            locked={locked}
            lockedReason="Brand profile required"
            lockedHref="/dashboard/brand-profile"
            lockedAction="Set up"
          />

          <AICard
            eyebrow="Applications"
            icon={Inbox}
            title="Interested Creators"
            description="Review creator pitches and rate-card snapshots, then accept to open a direct deal workspace."
            action="View responses"
            href="/dashboard/brand/interested"
            locked={locked}
            lockedReason="Brand profile required"
            lockedHref="/dashboard/brand-profile"
            lockedAction="Set up"
          />

          <AICard
            eyebrow="Briefs"
            icon={Megaphone}
            title="Campaigns"
            description="Publish fixed payouts, deliverables, and deadlines so qualified creators can apply directly."
            action="Manage campaigns"
            href="/dashboard/brand/campaigns"
            locked={locked}
            lockedReason="Brand profile required"
            lockedHref="/dashboard/brand-profile"
            lockedAction="Set up"
          />

          <AICard
            eyebrow="Shortlist"
            icon={BarChart3}
            title="Brand Analytics"
            description="Review your brand profile snapshot and revisit creators shortlisted in your discovery runs."
            action="Open analytics"
            href="/dashboard/analytics/brand"
            locked={locked}
            lockedReason="Brand profile required"
            lockedHref="/dashboard/brand-profile"
            lockedAction="Set up"
          />
        </div>
      </section>

      {/* Minimal Upcoming List */}
      <section className="mt-10">
        <h2 className="mb-3 font-mono text-xs uppercase tracking-widest text-zinc-500">
          Upcoming
        </h2>
        <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0D0D10]">
          <Link
            href="/dashboard/ai-influencers"
            className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Bot className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">AI Influencers</p>
                <p className="truncate text-xs text-zinc-500">
                  Virtual brand ambassadors trained on your look and voice.
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-md border border-white/10 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              Waitlist
            </span>
          </Link>

          <Link
            href="/dashboard/marketing-suite"
            className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <WandSparkles className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">AI Marketing Suite</p>
                <p className="truncate text-xs text-zinc-500">
                  Ad copy, content calendars, and campaign performance reports.
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-md border border-white/10 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              Soon
            </span>
          </Link>
        </div>
      </section>
    </main>
  )
}
