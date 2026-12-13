import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, IndianRupee, Sparkles, User } from 'lucide-react-native';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RateCardEditor } from '../../components/ui/RateCardEditor';
import { RateCardView } from '../../components/ui/RateCardView';
import { EMPTY_RATE_CARD, hasRateCardContent, updateCreatorRateCard } from '../../lib/rate-card';
import { PeacockColors } from '../../constants/Colors';
import { CreatorProfile, RateCard } from '../../types';

export default function CommercialsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isBrand = user?.role === 'BRAND';

  const {
    data: creatorData,
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['creator-profile', user?.id],
    queryFn: async () => {
      const res = await api.get<CreatorProfile>('/users/creator-profile');
      return res.data;
    },
    enabled: !!user && !isBrand,
    retry: false,
  });

  const [rateCard, setRateCard] = useState<RateCard>(EMPTY_RATE_CARD);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (creatorData?.rate_card) {
      setRateCard({ ...EMPTY_RATE_CARD, ...creatorData.rate_card });
    }
  }, [creatorData?.rate_card]);

  const handleSave = async () => {
    setErrorMsg('');
    setSavedMsg('');
    setSaving(true);
    try {
      const updated = await updateCreatorRateCard(rateCard);
      setRateCard({ ...EMPTY_RATE_CARD, ...updated });
      await queryClient.invalidateQueries({ queryKey: ['creator-profile', user?.id] });
      setSavedMsg('Commercial rate card saved!');
    } catch (err: any) {
      setErrorMsg(err?.detail || err?.message || 'Could not save commercial rate card.');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: PeacockColors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={PeacockColors.teal} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: PeacockColors.bg }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            tintColor={PeacockColors.teal}
          />
        }
      >
        {/* Header Card */}
        <Card elevated>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                backgroundColor: 'rgba(38, 189, 176, 0.14)',
                borderWidth: 1,
                borderColor: 'rgba(38, 189, 176, 0.35)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IndianRupee size={18} color={PeacockColors.teal} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: PeacockColors.text, fontSize: 19, fontWeight: '800' }}>
                Commercials &amp; Rate Card
              </Text>
              <Text style={{ color: PeacockColors.muted, fontSize: 12, marginTop: 2 }}>
                Attach when applying to Brand Deals or share in chat
              </Text>
            </View>
          </View>
          <Text style={{ color: PeacockColors.muted, fontSize: 13, lineHeight: 19 }}>
            Set your deliverable prices, usage rights, exclusivity, and add-on charges once so brands see transparent commercials upfront.
          </Text>
        </Card>

        {!creatorData?.id ? (
          <Card elevated>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
              <Sparkles size={18} color={PeacockColors.teal} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: PeacockColors.text, fontSize: 16, fontWeight: '700' }}>
                  Complete your Profile first
                </Text>
                <Text style={{ color: PeacockColors.muted, fontSize: 13, marginTop: 4, lineHeight: 19 }}>
                  Save your basic creator details and social handles before configuring your commercial rate card.
                </Text>
              </View>
            </View>
            <Button
              title="Complete Creator Profile"
              variant="primary"
              icon={<User size={15} color={PeacockColors.onTeal} />}
              onPress={() => router.push('/profile-edit' as any)}
            />
          </Card>
        ) : (
          <>
            <Card elevated>
              <RateCardEditor value={rateCard} onChange={setRateCard} />

              {errorMsg ? (
                <Text style={{ color: PeacockColors.danger, fontSize: 12, marginTop: 12 }}>
                  {errorMsg}
                </Text>
              ) : null}

              {savedMsg ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
                  <CheckCircle2 size={14} color={PeacockColors.ok} />
                  <Text style={{ color: PeacockColors.ok, fontSize: 12, fontWeight: '600' }}>
                    {savedMsg}
                  </Text>
                </View>
              ) : null}

              <Button
                title={saving ? 'Saving Commercials…' : 'Save Commercial Rate Card'}
                variant="primary"
                loading={saving}
                onPress={handleSave}
                style={{ marginTop: 16 }}
              />
            </Card>

            {hasRateCardContent(rateCard) ? (
              <Card elevated>
                <Text
                  style={{
                    color: PeacockColors.muted,
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: 0.8,
                    marginBottom: 8,
                  }}
                >
                  Brand Preview
                </Text>
                <RateCardView rateCard={rateCard} title="Your Commercial Rate Card" />
                <Button
                  title="Use in Brand Deals"
                  variant="outline"
                  size="sm"
                  icon={<ArrowRight size={14} color={PeacockColors.teal} />}
                  onPress={() => router.push('/(tabs)/deals' as any)}
                  style={{ marginTop: 12 }}
                />
              </Card>
            ) : null}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
