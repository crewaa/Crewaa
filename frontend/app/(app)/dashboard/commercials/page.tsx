"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, IndianRupee, Sparkles, UserRound } from "lucide-react";

import { api } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import RateCardEditor from "@/components/dashboard/rate-card-editor";
import RateCardView from "@/components/dashboard/rate-card-view";
import {
  EMPTY_RATE_CARD,
  RateCard,
  hasRateCardContent,
  updateCreatorRateCard,
} from "@/lib/rate-card";

type CreatorProfileSummary = {
  id?: number;
  full_name?: string;
  rate_card?: RateCard | null;
};

export default function CommercialsPage() {
  const toast = useToast();
  const [hasProfile, setHasProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingRates, setSavingRates] = useState(false);
  const [rateCard, setRateCard] = useState<RateCard>(EMPTY_RATE_CARD);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await api.get<CreatorProfileSummary>("/users/creator-profile");
        if (cancelled) return;
        setHasProfile(Boolean(res.data?.id));
        if (res.data?.rate_card) {
          setRateCard({ ...EMPTY_RATE_CARD, ...res.data.rate_card });
        }
      } catch {
        if (!cancelled) setHasProfile(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSaveRateCard() {
    if (!hasProfile) {
      toast.error("Please complete your creator profile first.");
      return;
    }
    setSavingRates(true);
    try {
      const updated = await updateCreatorRateCard(rateCard);
      setRateCard({ ...EMPTY_RATE_CARD, ...updated });
      toast.success("Commercial rate card saved!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save commercial rate card");
    } finally {
      setSavingRates(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-12 sm:px-6">
        <div className="h-32 animate-pulse rounded-2xl border border-white/10 bg-peacock-surface" />
        <div className="h-72 animate-pulse rounded-2xl border border-white/10 bg-peacock-surface" />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-start gap-6 px-4 py-12 sm:px-6">
      <div className="w-full rounded-2xl border border-white/10 bg-gradient-to-br from-peacock-surface to-peacock-deep p-6 sm:p-8 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-peacock-teal/30 bg-peacock-teal/10 px-3 py-1 text-xs font-semibold text-peacock-teal">
              <IndianRupee className="h-3.5 w-3.5" /> Creator Commercials
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-display font-bold text-white">
              Commercials &amp; Rate Card
            </h1>
            <p className="mt-2 max-w-xl text-sm text-gray-400">
              Set your deliverable prices, usage rights, exclusivity, and add-on charges once, then attach or customize them when applying to Brand Deals or sharing in chat.
            </p>
          </div>
          {hasProfile && (
            <Button
              type="button"
              onClick={handleSaveRateCard}
              disabled={savingRates}
              className="bg-peacock-teal text-peacock-on-teal font-semibold hover:brightness-110"
            >
              {savingRates ? "Saving..." : "Save Commercials"}
            </Button>
          )}
        </div>
      </div>

      {!hasProfile ? (
        <Card className="w-full p-6 sm:p-8 space-y-4 rounded-2xl border-white/10 bg-peacock-surface">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-peacock-teal shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-semibold text-white">Complete your Profile first</h2>
              <p className="mt-1 text-sm text-gray-400">
                Save your basic creator details and social handles before configuring your commercial rate card.
              </p>
            </div>
          </div>
          <div>
            <Link href="/dashboard/profile">
              <Button className="bg-peacock-teal text-peacock-on-teal font-semibold hover:brightness-110">
                <UserRound className="mr-2 h-4 w-4" />
                Go to Profile
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <Card className="w-full p-6 sm:p-8 space-y-6 rounded-2xl border-white/10 bg-peacock-surface">
          <RateCardEditor value={rateCard} onChange={setRateCard} />

          {hasRateCardContent(rateCard) && (
            <div className="pt-2 border-t border-white/10">
              <p className="text-xs uppercase tracking-wider text-gray-400 mb-2">
                Brand Preview
              </p>
              <RateCardView rateCard={rateCard} title="Your Commercial Rate Card" />
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <Button
              type="button"
              onClick={handleSaveRateCard}
              disabled={savingRates}
              className="flex-1 bg-peacock-teal text-peacock-on-teal font-semibold hover:brightness-110"
              size="lg"
            >
              {savingRates ? "Saving Commercials..." : "Save Commercial Rate Card"}
            </Button>
            <Link href="/dashboard/influencer/deals" className="sm:w-auto">
              <Button type="button" variant="outline" size="lg" className="w-full">
                Use in Brand Deals
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </main>
  );
}
