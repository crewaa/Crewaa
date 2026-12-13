import React from 'react';
import { Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import { PeacockColors } from '../../constants/Colors';
import { RATE_CARD_PRESETS } from '../../lib/rate-card';
import { RateCard, RateCardItem } from '../../types';

const PLATFORMS = ['Instagram', 'YouTube', 'Bundle', 'Other'];
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];

export function RateCardEditor({
  value,
  onChange,
  compact = false,
}: {
  value: RateCard;
  onChange: (next: RateCard) => void;
  compact?: boolean;
}) {
  const updateItem = (index: number, patch: Partial<RateCardItem>) => {
    const nextItems = value.items.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    onChange({ ...value, items: nextItems });
  };

  const addItem = (preset?: { platform: string; deliverable: string }) => {
    const newItem: RateCardItem = {
      id: `rc-${Date.now()}-${value.items.length + 1}`,
      platform: preset?.platform || 'Instagram',
      deliverable: preset?.deliverable || '',
      price: 0,
      turnaround_days: 5,
      notes: '',
    };
    onChange({ ...value, items: [...value.items, newItem] });
  };

  const removeItem = (index: number) => {
    onChange({ ...value, items: value.items.filter((_, idx) => idx !== index) });
  };

  return (
    <View style={{ gap: 14 }}>
      {/* Currency Selector */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ color: PeacockColors.muted, fontSize: 12, fontWeight: '600' }}>Currency:</Text>
          {CURRENCIES.map((cur) => (
            <Pressable
              key={cur}
              onPress={() => onChange({ ...value, currency: cur })}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 8,
                borderWidth: 1,
                backgroundColor: value.currency === cur ? PeacockColors.teal : PeacockColors.deep,
                borderColor: value.currency === cur ? PeacockColors.teal : PeacockColors.line,
              }}
            >
              <Text
                style={{
                  color: value.currency === cur ? PeacockColors.onTeal : PeacockColors.text,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {cur}
              </Text>
            </Pressable>
          ))}
        </View>

        <TouchableOpacity
          onPress={() => addItem()}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: 'rgba(38, 189, 176, 0.15)',
            borderColor: PeacockColors.teal,
            borderWidth: 1,
            borderRadius: 8,
            paddingHorizontal: 10,
            paddingVertical: 6,
          }}
        >
          <Plus size={14} color={PeacockColors.teal} />
          <Text style={{ color: PeacockColors.teal, fontSize: 12, fontWeight: '700' }}>Add Item</Text>
        </TouchableOpacity>
      </View>

      {/* Preset Chips */}
      <View>
        <Text style={{ color: PeacockColors.muted, fontSize: 11, marginBottom: 6 }}>
          Tap to quick-add deliverable:
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {RATE_CARD_PRESETS.map((preset) => (
            <TouchableOpacity
              key={preset.deliverable}
              onPress={() => addItem(preset)}
              style={{
                borderRadius: 16,
                borderWidth: 1,
                borderColor: PeacockColors.line,
                backgroundColor: PeacockColors.deep,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Text style={{ color: PeacockColors.text, fontSize: 11, fontWeight: '600' }}>
                + {preset.deliverable}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Deliverable Items */}
      {value.items.length === 0 ? (
        <View
          style={{
            borderRadius: 12,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: PeacockColors.line,
            padding: 16,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: PeacockColors.muted, fontSize: 12, textAlign: 'center' }}>
            No deliverables yet. Tap a preset above or Add Item.
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {value.items.map((item, idx) => (
            <View
              key={item.id || idx}
              style={{
                backgroundColor: PeacockColors.deep,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: PeacockColors.line,
                padding: 12,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {PLATFORMS.map((p) => (
                    <Pressable
                      key={p}
                      onPress={() => updateItem(idx, { platform: p })}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        backgroundColor: item.platform === p ? PeacockColors.teal : PeacockColors.surface,
                      }}
                    >
                      <Text
                        style={{
                          color: item.platform === p ? PeacockColors.onTeal : PeacockColors.muted,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {p}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <TouchableOpacity onPress={() => removeItem(idx)} style={{ padding: 4 }}>
                  <Trash2 size={16} color={PeacockColors.danger} />
                </TouchableOpacity>
              </View>

              <TextInput
                value={item.deliverable}
                onChangeText={(text) => updateItem(idx, { deliverable: text })}
                placeholder="Deliverable name (e.g. Instagram Reel 60s)"
                placeholderTextColor={PeacockColors.muted}
                style={{
                  backgroundColor: PeacockColors.surface,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: PeacockColors.line,
                  color: PeacockColors.text,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  fontSize: 13,
                }}
              />

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 2 }}>
                  <Text style={{ color: PeacockColors.muted, fontSize: 10, marginBottom: 3 }}>
                    Rate ({value.currency})
                  </Text>
                  <TextInput
                    value={item.price === 0 ? '' : String(item.price)}
                    onChangeText={(text) =>
                      updateItem(idx, { price: Math.max(0, Number(text.replace(/[^0-9.]/g, '')) || 0) })
                    }
                    keyboardType="numeric"
                    placeholder="15000"
                    placeholderTextColor={PeacockColors.muted}
                    style={{
                      backgroundColor: PeacockColors.surface,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: PeacockColors.line,
                      color: PeacockColors.text,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      fontSize: 13,
                    }}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ color: PeacockColors.muted, fontSize: 10, marginBottom: 3 }}>
                    Days
                  </Text>
                  <TextInput
                    value={item.turnaround_days != null ? String(item.turnaround_days) : ''}
                    onChangeText={(text) =>
                      updateItem(idx, {
                        turnaround_days:
                          text.trim() === '' ? null : Math.max(0, parseInt(text, 10) || 0),
                      })
                    }
                    keyboardType="numeric"
                    placeholder="5"
                    placeholderTextColor={PeacockColors.muted}
                    style={{
                      backgroundColor: PeacockColors.surface,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: PeacockColors.line,
                      color: PeacockColors.text,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      fontSize: 13,
                    }}
                  />
                </View>
              </View>

              {!compact ? (
                <TextInput
                  value={item.notes || ''}
                  onChangeText={(text) => updateItem(idx, { notes: text })}
                  placeholder="Optional deliverable note"
                  placeholderTextColor={PeacockColors.muted}
                  style={{
                    backgroundColor: PeacockColors.surface,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: PeacockColors.line,
                    color: PeacockColors.text,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    fontSize: 12,
                  }}
                />
              ) : null}
            </View>
          ))}
        </View>
      )}

      {/* Commercial Charges & Terms */}
      <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: PeacockColors.line, paddingTop: 12 }}>
        <Text style={{ color: PeacockColors.text, fontSize: 14, fontWeight: '700' }}>
          Extra Charges &amp; Terms
        </Text>

        <TextInput
          value={value.usage_rights_charge || ''}
          onChangeText={(text) => onChange({ ...value, usage_rights_charge: text })}
          placeholder="Usage Rights / Whitelisting (e.g. +30% for 30d ads)"
          placeholderTextColor={PeacockColors.muted}
          style={{
            backgroundColor: PeacockColors.deep,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: PeacockColors.line,
            color: PeacockColors.text,
            paddingHorizontal: 10,
            paddingVertical: 8,
            fontSize: 13,
          }}
        />

        <TextInput
          value={value.exclusivity_charge || ''}
          onChangeText={(text) => onChange({ ...value, exclusivity_charge: text })}
          placeholder="Exclusivity Charge (e.g. +25% / month)"
          placeholderTextColor={PeacockColors.muted}
          style={{
            backgroundColor: PeacockColors.deep,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: PeacockColors.line,
            color: PeacockColors.text,
            paddingHorizontal: 10,
            paddingVertical: 8,
            fontSize: 13,
          }}
        />

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={value.rush_fee || ''}
            onChangeText={(text) => onChange({ ...value, rush_fee: text })}
            placeholder="Rush fee (e.g. +20%)"
            placeholderTextColor={PeacockColors.muted}
            style={{
              flex: 2,
              backgroundColor: PeacockColors.deep,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: PeacockColors.line,
              color: PeacockColors.text,
              paddingHorizontal: 10,
              paddingVertical: 8,
              fontSize: 13,
            }}
          />
          <TextInput
            value={value.included_revisions != null ? String(value.included_revisions) : ''}
            onChangeText={(text) =>
              onChange({
                ...value,
                included_revisions:
                  text.trim() === '' ? null : Math.max(0, parseInt(text, 10) || 0),
              })
            }
            keyboardType="numeric"
            placeholder="Revisions"
            placeholderTextColor={PeacockColors.muted}
            style={{
              flex: 1,
              backgroundColor: PeacockColors.deep,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: PeacockColors.line,
              color: PeacockColors.text,
              paddingHorizontal: 10,
              paddingVertical: 8,
              fontSize: 13,
            }}
          />
        </View>

        <TextInput
          value={value.payment_terms || ''}
          onChangeText={(text) => onChange({ ...value, payment_terms: text })}
          placeholder="Payment terms (e.g. 50% advance, 50% on delivery)"
          placeholderTextColor={PeacockColors.muted}
          style={{
            backgroundColor: PeacockColors.deep,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: PeacockColors.line,
            color: PeacockColors.text,
            paddingHorizontal: 10,
            paddingVertical: 8,
            fontSize: 13,
          }}
        />

        <TextInput
          value={value.additional_notes || ''}
          onChangeText={(text) => onChange({ ...value, additional_notes: text })}
          placeholder="Other notes / GST details"
          placeholderTextColor={PeacockColors.muted}
          multiline
          style={{
            backgroundColor: PeacockColors.deep,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: PeacockColors.line,
            color: PeacockColors.text,
            paddingHorizontal: 10,
            paddingVertical: 8,
            fontSize: 13,
            minHeight: 54,
            textAlignVertical: 'top',
          }}
        />
      </View>
    </View>
  );
}
