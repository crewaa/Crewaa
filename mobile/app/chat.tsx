import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Edit3,
  FileText,
  Handshake,
  IndianRupee,
  Send,
  User,
  X,
} from 'lucide-react-native';
import { api } from '../lib/api';
import { getDelivery, getInvoiceState } from '../lib/deals';
import { getThread, markRead, sendMessage } from '../lib/messages';
import { useAuth } from '../lib/auth-context';
import { Button } from '../components/ui/Button';
import { DealDeliveryInvoiceModal } from '../components/ui/InvoiceModal';
import { RateCardView } from '../components/ui/RateCardView';
import { RateCardEditor } from '../components/ui/RateCardEditor';
import { EMPTY_RATE_CARD, hasRateCardContent, updateCreatorRateCard } from '../lib/rate-card';
import { PeacockColors } from '../constants/Colors';
import { DealTerms, DeliveryState, InvoiceState, MessageOut, RateCard, ThreadDetail } from '../types';

export default function ChatScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ interestId?: string; id?: string }>();
  const interestId = Number(params.interestId || params.id);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showSharedRates, setShowSharedRates] = useState(false);
  const [rateCardModalOpen, setRateCardModalOpen] = useState(false);
  const [editingRateCard, setEditingRateCard] = useState(false);
  const [draftRateCard, setDraftRateCard] = useState<RateCard>(EMPTY_RATE_CARD);
  const [rateCardNote, setRateCardNote] = useState('');
  const [savingRateCard, setSavingRateCard] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const isCreator = user?.role === 'INFLUENCER';

  // Track keyboard show/hide to adjust layout and scroll to bottom
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setIsKeyboardVisible(true);
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 80);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setIsKeyboardVisible(false);
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Poll thread every 4 seconds for live chat updates
  const {
    data: thread,
    isLoading,
    error,
    refetch,
  } = useQuery<ThreadDetail>({
    queryKey: ['chat-thread', interestId],
    queryFn: async () => {
      const data = await getThread(interestId);
      markRead(interestId).catch(() => {});
      return data;
    },
    enabled: Number.isInteger(interestId) && interestId > 0 && !!user,
    refetchInterval: 4000,
  });

  // Query deal terms, deliverables, and invoice state
  const { data: terms } = useQuery<DealTerms | null>({
    queryKey: ['deal-terms', interestId],
    queryFn: async () => {
      try {
        const res = await api.get<DealTerms>(`/deals/${interestId}/terms`);
        return res.data;
      } catch {
        return null;
      }
    },
    enabled: Number.isInteger(interestId) && interestId > 0 && !!user,
  });

  const { data: delivery } = useQuery<DeliveryState | null>({
    queryKey: ['deal-delivery', interestId],
    queryFn: async () => {
      try {
        return await getDelivery(interestId);
      } catch {
        return null;
      }
    },
    enabled: Number.isInteger(interestId) && interestId > 0 && !!user,
  });

  const { data: invoiceState } = useQuery<InvoiceState | null>({
    queryKey: ['deal-invoice', interestId],
    queryFn: async () => {
      try {
        return await getInvoiceState(interestId);
      } catch {
        return null;
      }
    },
    enabled: Number.isInteger(interestId) && interestId > 0 && !!user,
  });

  useEffect(() => {
    if (thread?.messages.length) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [thread?.messages.length]);

  const handleSend = async () => {
    const body = draft.trim();
    if (!body || !thread || sending) return;

    setSending(true);
    try {
      const newMsg = await sendMessage(interestId, body);
      setDraft('');
      // Update thread query cache immediately
      queryClient.setQueryData<ThreadDetail>(['chat-thread', interestId], (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: [...prev.messages, newMsg],
        };
      });
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 50);
    } catch {
      // quiet error or retry
    } finally {
      setSending(false);
    }
  };

  const handleOpenRateCardModal = () => {
    const saved = thread?.creator_rate_card;
    if (saved && hasRateCardContent(saved)) {
      setDraftRateCard({ ...EMPTY_RATE_CARD, ...saved });
      setEditingRateCard(false);
    } else {
      setDraftRateCard(EMPTY_RATE_CARD);
      setEditingRateCard(true);
    }
    setRateCardNote('');
    setRateCardModalOpen(true);
  };

  const handleSaveDefaultRateCard = async () => {
    setSavingRateCard(true);
    try {
      const saved = await updateCreatorRateCard(draftRateCard);
      setDraftRateCard({ ...EMPTY_RATE_CARD, ...saved });
      queryClient.setQueryData<ThreadDetail>(['chat-thread', interestId], (prev) =>
        prev ? { ...prev, creator_rate_card: saved } : prev
      );
      setEditingRateCard(false);
    } catch {
      // ignore error
    } finally {
      setSavingRateCard(false);
    }
  };

  const handleSendRateCard = async () => {
    if (!thread || sending || !hasRateCardContent(draftRateCard)) return;
    setSending(true);
    try {
      const newMsg = await sendMessage(interestId, rateCardNote.trim(), {
        rate_card: draftRateCard,
      });
      setRateCardModalOpen(false);
      setRateCardNote('');
      queryClient.setQueryData<ThreadDetail>(['chat-thread', interestId], (prev) =>
        prev ? { ...prev, messages: [...prev.messages, newMsg] } : prev
      );
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 50);
    } catch {
      // ignore error
    } finally {
      setSending(false);
    }
  };

  const renderMessageItem = ({ item }: { item: MessageOut }) => {
    const isMine = item.is_mine;
    const counterpartAvatar = thread?.counterpart.avatar_url;

    return (
      <View
        style={{
          flexDirection: 'row',
          justifyContent: isMine ? 'flex-end' : 'flex-start',
          alignItems: 'flex-end',
          marginVertical: 4,
          paddingHorizontal: 12,
          gap: 6,
        }}
      >
        {!isMine ? (
          counterpartAvatar ? (
            <Image
              source={{ uri: counterpartAvatar }}
              style={{
                height: 28,
                width: 28,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: PeacockColors.line,
                marginBottom: 2,
              }}
            />
          ) : (
            <View
              style={{
                height: 28,
                width: 28,
                borderRadius: 14,
                backgroundColor: PeacockColors.surface,
                borderWidth: 1,
                borderColor: PeacockColors.line,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 2,
              }}
            >
              <User size={14} color={PeacockColors.teal} />
            </View>
          )
        ) : null}

        <View
          style={{
            maxWidth: '78%',
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 10,
            backgroundColor: isMine ? PeacockColors.teal : PeacockColors.surface,
            borderWidth: isMine ? 0 : 1,
            borderColor: PeacockColors.line,
          }}
        >
          <Text
            style={{
              color: isMine ? PeacockColors.onTeal : PeacockColors.text,
              fontSize: 15,
              lineHeight: 20,
            }}
          >
            {item.body}
          </Text>
          {hasRateCardContent(item.rate_card) ? (
            <View style={{ marginTop: 8 }}>
              <RateCardView
                rateCard={item.rate_card}
                compact
                accent={isMine ? 'on-teal' : 'dark'}
              />
            </View>
          ) : null}
          <Text
            style={{
              color: isMine ? 'rgba(255, 255, 255, 0.7)' : PeacockColors.muted,
              fontSize: 10,
              marginTop: 4,
              alignSelf: isMine ? 'flex-end' : 'flex-start',
            }}
          >
            {new Date(item.created_at).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: PeacockColors.bg,
          justifyContent: 'center',
          alignItems: 'center',
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 16),
        }}
      >
        <ActivityIndicator size="large" color={PeacockColors.teal} />
        <Text style={{ color: PeacockColors.muted, marginTop: 12, fontSize: 14 }}>Loading conversation…</Text>
      </View>
    );
  }

  if (error || !thread) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: PeacockColors.bg,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
          paddingTop: Math.max(insets.top, 24),
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <Text style={{ color: PeacockColors.danger, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>
          Could not load this conversation.
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            marginTop: 16,
            backgroundColor: PeacockColors.surface,
            paddingVertical: 10,
            paddingHorizontal: 20,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: PeacockColors.line,
          }}
        >
          <Text style={{ color: PeacockColors.text, fontWeight: '600' }}>Back to Messages</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const counterpart = thread.counterpart;
  const isClosed = thread.interest_status === 'withdrawn';
  const activeOffer = terms?.agreed || terms?.current;

  return (
    <View style={{ flex: 1, backgroundColor: PeacockColors.bg }}>
      {/* Header Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 12,
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: 10,
          backgroundColor: PeacockColors.deep,
          borderBottomWidth: 1,
          borderBottomColor: PeacockColors.line,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{ padding: 4 }}
          >
            <ArrowLeft size={22} color={PeacockColors.text} />
          </TouchableOpacity>

          {counterpart.avatar_url ? (
            <Image
              source={{ uri: counterpart.avatar_url }}
              style={{
                height: 38,
                width: 38,
                borderRadius: 19,
                borderWidth: 1.5,
                borderColor: PeacockColors.teal,
              }}
            />
          ) : (
            <View
              style={{
                height: 38,
                width: 38,
                borderRadius: 19,
                backgroundColor: PeacockColors.surface,
                borderWidth: 1.5,
                borderColor: PeacockColors.teal,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={18} color={PeacockColors.teal} />
            </View>
          )}

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: PeacockColors.text, fontSize: 16, fontWeight: '700' }} numberOfLines={1}>
              {counterpart.name}
            </Text>
            {counterpart.subtitle ? (
              <Text style={{ color: PeacockColors.muted, fontSize: 12 }} numberOfLines={1}>
                {counterpart.subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Right Header Actions: Shared Rates / Creator Rate Card / Deal Terms */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {hasRateCardContent(thread.shared_rate_card) ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowSharedRates((v) => !v)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor: showSharedRates ? PeacockColors.teal : 'rgba(38, 189, 176, 0.15)',
                borderWidth: 1,
                borderColor: PeacockColors.line,
              }}
            >
              <IndianRupee size={13} color={showSharedRates ? PeacockColors.onTeal : PeacockColors.teal} />
              <Text
                style={{
                  color: showSharedRates ? PeacockColors.onTeal : PeacockColors.teal,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                Rates
              </Text>
            </TouchableOpacity>
          ) : null}

          {isCreator && !isClosed ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleOpenRateCardModal}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor: 'rgba(38, 189, 176, 0.15)',
                borderWidth: 1,
                borderColor: 'rgba(38, 189, 176, 0.4)',
              }}
            >
              <IndianRupee size={13} color={PeacockColors.teal} />
              <Text style={{ color: PeacockColors.teal, fontSize: 11, fontWeight: '700' }}>
                Rate Card
              </Text>
            </TouchableOpacity>
          ) : null}

          {terms ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowTerms((v) => !v)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor: showTerms
                  ? PeacockColors.teal
                  : terms.agreed
                  ? 'rgba(134, 211, 107, 0.15)'
                  : 'rgba(38, 189, 176, 0.15)',
                borderWidth: 1,
                borderColor: terms.agreed ? 'rgba(134, 211, 107, 0.4)' : PeacockColors.line,
              }}
            >
              <Handshake size={14} color={showTerms ? PeacockColors.onTeal : terms.agreed ? PeacockColors.ok : PeacockColors.teal} />
              <Text
                style={{
                  color: showTerms ? PeacockColors.onTeal : terms.agreed ? PeacockColors.ok : PeacockColors.teal,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                {terms.agreed ? 'Agreed' : terms.current ? 'Terms' : 'Deal'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {terms?.agreed && invoiceState ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setInvoiceModalOpen(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor:
                  invoiceState.invoice?.status === 'paid'
                    ? 'rgba(134, 211, 107, 0.2)'
                    : invoiceState.can_create
                    ? PeacockColors.teal
                    : 'rgba(38, 189, 176, 0.15)',
                borderWidth: 1,
                borderColor:
                  invoiceState.invoice?.status === 'paid'
                    ? PeacockColors.ok
                    : PeacockColors.teal,
              }}
            >
              <FileText
                size={13}
                color={
                  invoiceState.can_create
                    ? PeacockColors.onTeal
                    : invoiceState.invoice?.status === 'paid'
                    ? PeacockColors.ok
                    : PeacockColors.teal
                }
              />
              <Text
                style={{
                  color:
                    invoiceState.can_create
                      ? PeacockColors.onTeal
                      : invoiceState.invoice?.status === 'paid'
                      ? PeacockColors.ok
                      : PeacockColors.teal,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                {invoiceState.invoice?.status === 'paid'
                  ? 'Paid'
                  : invoiceState.invoice?.status === 'sent'
                  ? 'Invoiced'
                  : 'Invoice'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Collapsible Shared Rate Card Drawer */}
      {hasRateCardContent(thread.shared_rate_card) && showSharedRates ? (
        <View
          style={{
            backgroundColor: PeacockColors.surface,
            padding: 12,
            borderBottomWidth: 1,
            borderBottomColor: PeacockColors.line,
          }}
        >
          <RateCardView
            rateCard={thread.shared_rate_card}
            compact
            title="Rate Card Shared at Application"
          />
        </View>
      ) : null}

      {/* Collapsible Deal Terms Drawer */}
      {terms && showTerms && activeOffer ? (
        <View
          style={{
            backgroundColor: PeacockColors.surface,
            padding: 14,
            borderBottomWidth: 1,
            borderBottomColor: PeacockColors.line,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Handshake size={16} color={terms.agreed ? PeacockColors.ok : PeacockColors.teal} />
              <Text style={{ color: PeacockColors.text, fontSize: 14, fontWeight: '700' }}>
                {terms.agreed ? 'Agreed Deal Terms' : 'Current Offer'}
              </Text>
            </View>
            <Text style={{ color: PeacockColors.gold, fontSize: 16, fontWeight: '800' }}>
              {activeOffer.currency === 'INR' ? '₹' : `${activeOffer.currency} `}
              {Number(activeOffer.fee).toLocaleString()}
            </Text>
          </View>

          {activeOffer.deadline ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 }}>
              <CalendarDays size={13} color={PeacockColors.muted} />
              <Text style={{ color: PeacockColors.muted, fontSize: 12 }}>
                Deadline: {new Date(activeOffer.deadline).toLocaleDateString()}
              </Text>
            </View>
          ) : null}

          {activeOffer.deliverables && activeOffer.deliverables.length > 0 ? (
            <View style={{ marginTop: 8, gap: 4 }}>
              {activeOffer.deliverables.map((d, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Check size={12} color={PeacockColors.teal} />
                  <Text style={{ color: PeacockColors.text, fontSize: 12 }}>{d}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {activeOffer.note ? (
            <Text style={{ color: PeacockColors.muted, fontSize: 12, fontStyle: 'italic', marginTop: 6 }}>
              &quot;{activeOffer.note}&quot;
            </Text>
          ) : null}

          {terms.agreed ? (
            <View style={{ marginTop: 10 }}>
              <Button
                title={
                  invoiceState?.can_create
                    ? 'Deliverables Verified — Send Invoice'
                    : invoiceState?.invoice
                    ? `View Deliverables & Invoice (${invoiceState.invoice.invoice_number})`
                    : 'Verify Deliverables & Manage Invoice'
                }
                variant="outline"
                size="sm"
                icon={<FileText size={13} color={PeacockColors.teal} />}
                onPress={() => setInvoiceModalOpen(true)}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Messages Feed */}
        <FlatList
          ref={flatListRef}
          data={thread.messages}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderMessageItem}
          contentContainerStyle={{ paddingVertical: 12 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          onContentSizeChange={() => {
            flatListRef.current?.scrollToEnd({ animated: true });
          }}
          onLayout={() => {
            flatListRef.current?.scrollToEnd({ animated: false });
          }}
          ListEmptyComponent={
            <View style={{ paddingVertical: 48, alignItems: 'center' }}>
              <Text style={{ color: PeacockColors.muted, fontSize: 14 }}>
                No messages yet. Say hello to start the conversation!
              </Text>
            </View>
          }
        />

        {/* Input Bar */}
        <View
          style={{
            paddingHorizontal: 12,
            paddingTop: 10,
            paddingBottom: isKeyboardVisible ? 10 : Math.max(insets.bottom, 14),
            backgroundColor: PeacockColors.deep,
            borderTopWidth: 1,
            borderTopColor: PeacockColors.line,
          }}
        >
          {isClosed ? (
            <View style={{ paddingVertical: 10, alignItems: 'center' }}>
              <Text style={{ color: PeacockColors.muted, fontSize: 13 }}>
                This thread is closed because the opportunity was withdrawn.
              </Text>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {isCreator ? (
                <TouchableOpacity
                  onPress={handleOpenRateCardModal}
                  disabled={sending}
                  style={{
                    height: 42,
                    width: 42,
                    borderRadius: 21,
                    backgroundColor: 'rgba(38, 189, 176, 0.15)',
                    borderWidth: 1,
                    borderColor: 'rgba(38, 189, 176, 0.45)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IndianRupee size={18} color={PeacockColors.teal} />
                </TouchableOpacity>
              ) : null}

              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Write a message…"
                placeholderTextColor={PeacockColors.muted}
                selectionColor={PeacockColors.teal}
                multiline
                maxLength={2000}
                onFocus={() => {
                  setIsKeyboardVisible(true);
                  setTimeout(() => {
                    flatListRef.current?.scrollToEnd({ animated: true });
                  }, 100);
                }}
                style={{
                  flex: 1,
                  backgroundColor: PeacockColors.surface,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: PeacockColors.line,
                  color: PeacockColors.text,
                  paddingHorizontal: 16,
                  paddingTop: 10,
                  paddingBottom: 10,
                  fontSize: 15,
                  maxHeight: 100,
                }}
              />

              <TouchableOpacity
                onPress={handleSend}
                disabled={sending || !draft.trim()}
                style={{
                  height: 42,
                  width: 42,
                  borderRadius: 21,
                  backgroundColor: draft.trim() ? PeacockColors.teal : PeacockColors.surface,
                  borderWidth: 1,
                  borderColor: draft.trim() ? PeacockColors.teal : PeacockColors.line,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: draft.trim() ? 1 : 0.6,
                }}
              >
                {sending ? (
                  <ActivityIndicator size="small" color={PeacockColors.onTeal} />
                ) : (
                  <Send size={18} color={draft.trim() ? PeacockColors.onTeal : PeacockColors.muted} />
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Creator Commercial Rate Card Modal inside Chat */}
      <Modal
        visible={rateCardModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setRateCardModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, backgroundColor: 'rgba(4, 18, 26, 0.88)', justifyContent: 'flex-end' }}
        >
          <View
            style={{
              backgroundColor: PeacockColors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              borderTopWidth: 1,
              borderColor: PeacockColors.line,
              maxHeight: '88%',
              padding: 20,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: PeacockColors.text, fontSize: 18, fontWeight: '800' }}>
                  Commercial Rate Card
                </Text>
                <Text style={{ color: PeacockColors.muted, fontSize: 12 }}>
                  Review, customize, or share directly in chat
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  onPress={() => setEditingRateCard((v) => !v)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: PeacockColors.deep,
                    borderWidth: 1,
                    borderColor: PeacockColors.line,
                  }}
                >
                  <Edit3 size={12} color={PeacockColors.teal} />
                  <Text style={{ color: PeacockColors.teal, fontSize: 11, fontWeight: '700' }}>
                    {editingRateCard ? 'Preview' : 'Edit'}
                  </Text>
                </Pressable>
                <Pressable onPress={() => setRateCardModalOpen(false)} style={{ padding: 4 }}>
                  <X size={20} color={PeacockColors.muted} />
                </Pressable>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={{ gap: 12 }}>
                {editingRateCard ? (
                  <>
                    <RateCardEditor value={draftRateCard} onChange={setDraftRateCard} compact />
                    <Button
                      title={savingRateCard ? 'Saving Default…' : 'Save as Default Commercials'}
                      variant="secondary"
                      size="sm"
                      loading={savingRateCard}
                      onPress={handleSaveDefaultRateCard}
                    />
                  </>
                ) : hasRateCardContent(draftRateCard) ? (
                  <RateCardView rateCard={draftRateCard} title="Your Commercial Rate Card" />
                ) : (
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
                    <Text style={{ color: PeacockColors.muted, fontSize: 13, textAlign: 'center' }}>
                      No commercial rates set yet. Tap Edit above to add deliverables and charges.
                    </Text>
                  </View>
                )}

                <View>
                  <Text style={{ color: PeacockColors.muted, fontSize: 11, marginBottom: 4 }}>
                    Optional Note
                  </Text>
                  <TextInput
                    value={rateCardNote}
                    onChangeText={setRateCardNote}
                    placeholder="e.g. Sharing my updated commercials for this campaign!"
                    placeholderTextColor={PeacockColors.muted}
                    style={{
                      backgroundColor: PeacockColors.deep,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: PeacockColors.line,
                      color: PeacockColors.text,
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      fontSize: 13,
                    }}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: PeacockColors.line }}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setRateCardModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={sending ? 'Sending…' : 'Send Rate Card'}
                variant="primary"
                loading={sending}
                disabled={sending || !hasRateCardContent(draftRateCard)}
                icon={<Send size={15} color={PeacockColors.onTeal} />}
                onPress={handleSendRateCard}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <DealDeliveryInvoiceModal
        visible={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        interestId={interestId}
        counterpartName={counterpart.name}
        delivery={delivery ?? null}
        invoiceState={invoiceState ?? null}
        onDeliveryChange={(nextDelivery) => {
          queryClient.setQueryData(['deal-delivery', interestId], nextDelivery);
          queryClient.invalidateQueries({ queryKey: ['deal-invoice', interestId] });
        }}
        onInvoiceChange={(nextInvoice) => {
          queryClient.setQueryData(['deal-invoice', interestId], nextInvoice);
        }}
      />
    </View>
  );
}
