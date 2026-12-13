import React from 'react';
import { Text, View } from 'react-native';
import { Clock, FileText, IndianRupee, ShieldCheck, Zap } from 'lucide-react-native';
import { PeacockColors } from '../../constants/Colors';
import { RateCard } from '../../types';
import { formatRatePrice, hasRateCardContent } from '../../lib/rate-card';

export function RateCardView({
  rateCard,
  title = 'Commercial Rate Card',
  compact = false,
  accent = 'dark',
}: {
  rateCard?: RateCard | null;
  title?: string;
  compact?: boolean;
  accent?: 'dark' | 'on-teal';
}) {
  if (!hasRateCardContent(rateCard) || !rateCard) return null;

  const onTeal = accent === 'on-teal';
  const cardBg = onTeal ? 'rgba(0,0,0,0.16)' : PeacockColors.deep;
  const borderCol = onTeal ? 'rgba(0,0,0,0.2)' : 'rgba(38, 189, 176, 0.3)';
  const rowBg = onTeal ? 'rgba(0,0,0,0.12)' : PeacockColors.surface;
  const textCol = onTeal ? PeacockColors.onTeal : PeacockColors.text;
  const mutedCol = onTeal ? 'rgba(4, 18, 26, 0.78)' : PeacockColors.muted;
  const priceCol = onTeal ? PeacockColors.onTeal : PeacockColors.gold;

  return (
    <View
      style={{
        backgroundColor: cardBg,
        borderColor: borderCol,
        borderWidth: 1,
        borderRadius: 12,
        padding: compact ? 10 : 14,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <IndianRupee size={14} color={onTeal ? PeacockColors.onTeal : PeacockColors.teal} />
          <Text
            style={{
              color: textCol,
              fontSize: 11,
              fontWeight: '800',
              letterSpacing: 0.6,
              textTransform: 'uppercase',
            }}
          >
            {title}
          </Text>
        </View>
        <View
          style={{
            backgroundColor: onTeal ? 'rgba(0,0,0,0.15)' : 'rgba(38, 189, 176, 0.15)',
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 99,
          }}
        >
          <Text
            style={{
              color: onTeal ? PeacockColors.onTeal : PeacockColors.teal,
              fontSize: 10,
              fontWeight: '700',
            }}
          >
            {rateCard.currency || 'INR'}
          </Text>
        </View>
      </View>

      {rateCard.items?.map((item, idx) => (
        <View
          key={item.id || `${item.deliverable}-${idx}`}
          style={{
            backgroundColor: rowBg,
            borderRadius: 10,
            padding: 10,
            borderWidth: 1,
            borderColor: onTeal ? 'rgba(0,0,0,0.08)' : PeacockColors.line,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <View
                style={{
                  backgroundColor: onTeal ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)',
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 5,
                }}
              >
                <Text style={{ color: mutedCol, fontSize: 10, fontWeight: '700' }}>
                  {item.platform}
                </Text>
              </View>
              <Text style={{ color: textCol, fontSize: 13, fontWeight: '700' }}>
                {item.deliverable}
              </Text>
            </View>
            {(item.turnaround_days != null || item.notes) ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                {item.turnaround_days != null ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Clock size={11} color={mutedCol} />
                    <Text style={{ color: mutedCol, fontSize: 11 }}>{item.turnaround_days}d</Text>
                  </View>
                ) : null}
                {item.notes ? (
                  <Text style={{ color: mutedCol, fontSize: 11 }}>• {item.notes}</Text>
                ) : null}
              </View>
            ) : null}
          </View>

          <Text style={{ color: priceCol, fontSize: 14, fontWeight: '800' }}>
            {formatRatePrice(item.price, rateCard.currency)}
          </Text>
        </View>
      ))}

      {(rateCard.usage_rights_charge ||
        rateCard.exclusivity_charge ||
        rateCard.rush_fee ||
        rateCard.included_revisions != null ||
        rateCard.payment_terms) ? (
        <View style={{ gap: 5, marginTop: 2 }}>
          {rateCard.usage_rights_charge ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={12} color={mutedCol} />
              <Text style={{ color: textCol, fontSize: 12, flex: 1 }}>
                Usage rights: {rateCard.usage_rights_charge}
              </Text>
            </View>
          ) : null}
          {rateCard.exclusivity_charge ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={12} color={mutedCol} />
              <Text style={{ color: textCol, fontSize: 12, flex: 1 }}>
                Exclusivity: {rateCard.exclusivity_charge}
              </Text>
            </View>
          ) : null}
          {rateCard.rush_fee ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Zap size={12} color={mutedCol} />
              <Text style={{ color: textCol, fontSize: 12, flex: 1 }}>
                Rush fee: {rateCard.rush_fee}
              </Text>
            </View>
          ) : null}
          {rateCard.included_revisions != null ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <FileText size={12} color={mutedCol} />
              <Text style={{ color: textCol, fontSize: 12 }}>
                Included revisions: {rateCard.included_revisions}
              </Text>
            </View>
          ) : null}
          {rateCard.payment_terms ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <FileText size={12} color={mutedCol} />
              <Text style={{ color: textCol, fontSize: 12, flex: 1 }}>
                Payment: {rateCard.payment_terms}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {rateCard.additional_notes ? (
        <Text style={{ color: mutedCol, fontSize: 11, fontStyle: 'italic' }}>
          {rateCard.additional_notes}
        </Text>
      ) : null}
    </View>
  );
}
