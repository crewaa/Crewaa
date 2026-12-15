"use client"

import Link from "next/link"
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  Clapperboard,
  IndianRupee,
  MessageCircle,
  TrendingUp,
  UserRound,
  WandSparkles,
} from "lucide-react"
import { AICard } from "@/components/dashboard/ai-studio-layout"
import { useHasCreatorProfile } from "@/lib/profile-status"

export default function InfluencerStudio() {
  const { hasProfile, hasSocialHandles, loading } = useHasCreatorProfile()
  const locked = !loading && hasProfile === false

  const steps = [
    {
      num: "01",
      label: "Profile & handles",
      done: Boolean(hasProfile && hasSocialHandles),
      href: "/dashboard/profile",
    },
    {
      num: "02",
      label: "Analytics & score",
      done: Boolean(hasProfile && hasSocialHandles),
      href: "/dashboard/analytics/influencer",
    },
    {
      num: "03",
      label: "Rate card",
      done: false,
      href: "/dashboard/commercials",
    },
    {
      num: "04",
      label: "Brand deals",
      done: false,
      href: "/dashboard/influencer/deals",
    },
  ]

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-12">
      {/* Minimal Header */}
      <header className="flex flex-col gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
            Creator Workspace
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Creator Studio
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Live telemetry, AI growth insights, rate cards, and brand collaborations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/profile"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
          >
            <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
            Profile
          </Link>
          <Link
            href="/dashboard/commercials"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
          >
            <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
            Rate Card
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
            Complete your creator profile and link Instagram or YouTube to unlock AI tools.
          </p>
          <Link
            href="/dashboard/profile"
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
            eyebrow="Opportunities"
            icon={Briefcase}
            title="Brand Deals"
            description="Browse anonymized brand opportunities and live campaigns, then pitch with your rate card attached."
            action="Explore deals"
            href="/dashboard/influencer/deals"
            locked={locked}
            lockedReason="Profile required"
            lockedHref="/dashboard/profile"
            lockedAction="Set up"
          />

          <AICard
            eyebrow="AI Insights"
            icon={TrendingUp}
            title="AI Growth Analyzer"
            description="Analyze your recent posts and videos for content strengths, gaps, and best-fit brand niches."
            action="Analyze profile"
            href="/dashboard/influencer/growth-analyzer"
            locked={locked}
            lockedReason="Social handles required"
            lockedHref="/dashboard/profile"
            lockedAction="Set up"
          />

          <AICard
            eyebrow="Pricing"
            icon={IndianRupee}
            title="Commercials & Rate Card"
            description="Save your Reel, Story, and YouTube pricing plus usage rights and exclusivity terms once."
            action="Edit rate card"
            href="/dashboard/commercials"
            locked={locked}
            lockedReason="Profile required"
            lockedHref="/dashboard/profile"
            lockedAction="Set up"
          />

          <AICard
            eyebrow="Telemetry"
            icon={BarChart3}
            title="Analytics & Authenticity"
            description="View Instagram and YouTube performance charts alongside your 0–100 Authenticity Score."
            action="Open analytics"
            href="/dashboard/analytics/influencer"
            locked={locked}
            lockedReason="Social handles required"
            lockedHref="/dashboard/profile"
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
            href="/dashboard/crew"
            className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Clapperboard className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">Crewaa Crew</p>
                <p className="truncate text-xs text-zinc-500">
                  On-demand video editors, script writers, and thumbnail designers.
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-md border border-white/10 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              Soon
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
                  Captions, hooks, content calendars, and performance recaps.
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
