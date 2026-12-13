import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  Handshake,
  IndianRupee,
  PackageCheck,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react-native';
import { PeacockColors } from '../../constants/Colors';
import { Button } from './Button';
import {
  DealTerms,
  DeliveryState,
  InvoiceState,
} from '../../types';
import {
  cancelInvoice,
  createInvoice,
  markInvoicePaid,
  respondToOffer,
  reviewDelivery,
  submitDelivery,
} from '../../lib/deals';

export type MobileWorkspaceTab = 'terms' | 'delivery' | 'invoice';

interface Props {
  visible: boolean;
  initialTab?: MobileWorkspaceTab;
  onClose: () => void;
  interestId: number;
  counterpartName: string;
  terms: DealTerms | null;
  delivery: DeliveryState | null;
  invoiceState: InvoiceState | null;
  onTermsChange: (next: DealTerms) => void;
  onDeliveryChange: (next: DeliveryState) => void;
  onInvoiceChange: (next: InvoiceState) => void;
}

export function DealDeliveryInvoiceModal({
  visible,
  initialTab = 'delivery',
  onClose,
  interestId,
  counterpartName,
  terms,
  delivery,
  invoiceState,
  onTermsChange,
  onDeliveryChange,
  onInvoiceChange,
}: Props) {
  const [activeTab, setActiveTab] = useState<MobileWorkspaceTab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (visible) {
      setActiveTab(initialTab);
      setErrorMsg('');
    }
  }, [visible, initialTab]);

  // Deliverable submission state
  const [submittingLabel, setSubmittingLabel] = useState<string | null>(null);
  const [customLabel, setCustomLabel] = useState('');
  const [deliveryUrl, setDeliveryUrl] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');

  // Brand deliverable changes request
  const [changesForId, setChangesForId] = useState<number | null>(null);
  const [changesText, setChangesText] = useState('');

  // Invoice form state
  const [currency, setCurrency] = useState('INR');
  const [lineItems, setLineItems] = useState<{ description: string; quantity: number; unit_price: string }[]>([
    { description: '', quantity: 1, unit_price: '' },
  ]);
  const [taxRatePct, setTaxRatePct] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'bank_transfer' | 'other'>('upi');
  const [upiId, setUpiId] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankName, setBankName] = useState('');
  const [creatorTaxId, setCreatorTaxId] = useState('');
  const [notes, setNotes] = useState('');

  // Mark paid state
  const [markingPaid, setMarkingPaid] = useState(false);
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentNote, setPaymentNote] = useState('');

  useEffect(() => {
    const p = invoiceState?.prefill;
    if (!p) return;
    setCurrency(p.currency || 'INR');
    setLineItems(
      p.line_items.length
        ? p.line_items.map((i) => ({
            description: i.description,
            quantity: i.quantity,
            unit_price: i.unit_price,
          }))
        : [{ description: 'Campaign Deliverables', quantity: 1, unit_price: p.agreed_fee }]
    );
    setDueDate(p.due_date || '');
    setPaymentTerms(p.payment_terms || '');
    setBankAccountName(p.creator_name || '');
  }, [invoiceState?.prefill, invoiceState?.offer_id]);

  const liveSubmissions = (delivery?.submissions || []).filter((s) => s.status !== 'superseded');
  const activeInvoice = invoiceState?.invoice;

  const computedSubtotal = lineItems.reduce(
    (sum, i) => sum + (Number(i.unit_price) || 0) * (Number(i.quantity) || 0),
    0
  );
  const computedTax = (computedSubtotal * (Number(taxRatePct) || 0)) / 100;
  const computedTotal = computedSubtotal + computedTax;

  const handleSubmitDeliverable = async (label: string) => {
    const cleanLabel = label.trim();
    if (!cleanLabel || !deliveryUrl.trim()) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const next = await submitDelivery(interestId, {
        label: cleanLabel,
        url: deliveryUrl.trim(),
        note: deliveryNote.trim() || null,
      });
      onDeliveryChange(next);
      setSubmittingLabel(null);
      setCustomLabel('');
      setDeliveryUrl('');
      setDeliveryNote('');
    } catch (err: any) {
      setErrorMsg(err?.detail || err?.message || 'Could not submit deliverable.');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewDeliverable = async (id: number, approve: boolean) => {
    if (!approve && !changesText.trim()) {
      setErrorMsg('Please enter what needs changing.');
      return;
    }
    setErrorMsg('');
    setBusy(true);
    try {
      const next = await reviewDelivery(
        interestId,
        id,
        approve,
        approve ? undefined : changesText.trim()
      );
      onDeliveryChange(next);
      setChangesForId(null);
      setChangesText('');
    } catch (err: any) {
      setErrorMsg(err?.detail || err?.message || 'Could not review deliverable.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendInvoice = async () => {
    const clean = lineItems
      .filter((i) => i.description.trim() && Number(i.unit_price) > 0 && Number(i.quantity) >= 1)
      .map((i) => ({
        description: i.description.trim(),
        quantity: Number(i.quantity),
        unit_price: i.unit_price.trim(),
      }));
    if (!clean.length) {
      setErrorMsg('Add at least one valid line item.');
      return;
    }

    setErrorMsg('');
    setBusy(true);
    try {
      const next = await createInvoice(interestId, {
        currency,
        line_items: clean,
        tax_rate_pct: taxRatePct.trim() || '0',
        due_date: dueDate.trim() || null,
        payment_terms: paymentTerms.trim() || null,
        payment_method: paymentMethod,
        upi_id: paymentMethod === 'upi' ? upiId.trim() || null : null,
        bank_account_name: paymentMethod === 'bank_transfer' ? bankAccountName.trim() || null : null,
        bank_account_number: paymentMethod === 'bank_transfer' ? bankAccountNumber.trim() || null : null,
        bank_ifsc: paymentMethod === 'bank_transfer' ? bankIfsc.trim() || null : null,
        bank_name: paymentMethod === 'bank_transfer' ? bankName.trim() || null : null,
        creator_tax_id: creatorTaxId.trim() || null,
        notes: notes.trim() || null,
      });
      onInvoiceChange(next);
    } catch (err: any) {
      setErrorMsg(err?.detail || err?.message || 'Could not send invoice.');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkPaid = async () => {
    if (!activeInvoice) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const next = await markInvoicePaid(interestId, activeInvoice.id, {
        payment_reference: paymentRef.trim() || null,
        payment_note: paymentNote.trim() || null,
      });
      onInvoiceChange(next);
      setMarkingPaid(false);
      setPaymentRef('');
      setPaymentNote('');
    } catch (err: any) {
      setErrorMsg(err?.detail || err?.message || 'Could not mark invoice as paid.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelInvoice = async () => {
    if (!activeInvoice) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const next = await cancelInvoice(interestId, activeInvoice.id);
      onInvoiceChange(next);
    } catch (err: any) {
      setErrorMsg(err?.detail || err?.message || 'Could not cancel invoice.');
    } finally {
      setBusy(false);
    }
  };

  const handleOfferAction = async (offerId: number, action: 'accept' | 'decline' | 'withdraw') => {
    setErrorMsg('');
    setBusy(true);
    try {
      const next = await respondToOffer(interestId, offerId, action);
      onTermsChange(next);
    } catch (err: any) {
      setErrorMsg(err?.detail || err?.message || 'Could not update offer.');
    } finally {
      setBusy(false);
    }
  };

  const termsAgreed = Boolean(terms?.agreed);
  const deliveryComplete = Boolean(delivery?.complete);
  const offerToShow = terms?.agreed || terms?.current;

  const inputStyle = {
    backgroundColor: PeacockColors.deep,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PeacockColors.line,
    color: PeacockColors.text,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, backgroundColor: 'rgba(4, 18, 26, 0.9)', justifyContent: 'flex-end' }}
      >
        <View
          style={{
            backgroundColor: PeacockColors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderTopWidth: 1,
            borderColor: PeacockColors.line,
            maxHeight: '90%',
            padding: 20,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ color: PeacockColors.text, fontSize: 18, fontWeight: '800' }}>
                Deal Workspace
              </Text>
              <Text style={{ color: PeacockColors.muted, fontSize: 12 }}>
                Terms → Deliverable Verification → Direct Invoice
              </Text>
            </View>
            <Pressable onPress={onClose} style={{ padding: 4 }}>
              <X size={20} color={PeacockColors.muted} />
            </Pressable>
          </View>

          {/* 3-Step Segmented Tabs */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(
              [
                { id: 'terms', label: '1. Terms', done: termsAgreed },
                { id: 'delivery', label: '2. Delivery', done: deliveryComplete },
                { id: 'invoice', label: '3. Invoice', done: activeInvoice?.status === 'paid' },
              ] as const
            ).map((t) => {
              const isAct = activeTab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setActiveTab(t.id)}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    paddingVertical: 9,
                    borderRadius: 10,
                    backgroundColor: isAct ? PeacockColors.teal : PeacockColors.deep,
                    borderWidth: 1,
                    borderColor: isAct ? PeacockColors.teal : PeacockColors.line,
                  }}
                >
                  {t.done && !isAct ? (
                    <CheckCircle2 size={12} color={PeacockColors.ok} />
                  ) : null}
                  <Text
                    style={{
                      color: isAct ? PeacockColors.onTeal : PeacockColors.text,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {errorMsg ? (
            <Text style={{ color: PeacockColors.danger, fontSize: 12 }}>{errorMsg}</Text>
          ) : null}

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={{ gap: 16, paddingBottom: 16 }}>
              {/* TAB 1: TERMS */}
              {activeTab === 'terms' ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: PeacockColors.line,
                    backgroundColor: PeacockColors.deep,
                    padding: 14,
                    gap: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Handshake size={16} color={termsAgreed ? PeacockColors.ok : PeacockColors.teal} />
                      <Text style={{ color: PeacockColors.text, fontSize: 14, fontWeight: '700' }}>
                        {termsAgreed ? 'Terms Agreed' : terms?.current ? 'Pending Offer' : 'No Terms Yet'}
                      </Text>
                    </View>
                    {offerToShow ? (
                      <Text style={{ color: PeacockColors.gold, fontSize: 16, fontWeight: '800' }}>
                        {offerToShow.currency === 'INR' ? '₹' : `${offerToShow.currency} `}
                        {Number(offerToShow.fee).toLocaleString()}
                      </Text>
                    ) : null}
                  </View>

                  {!offerToShow ? (
                    <Text style={{ color: PeacockColors.muted, fontSize: 12, lineHeight: 18 }}>
                      Discuss your deliverables and fee in chat, then agree on terms on web or wait for an offer to accept here.
                    </Text>
                  ) : (
                    <>
                      {offerToShow.deadline ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                          <CalendarDays size={13} color={PeacockColors.muted} />
                          <Text style={{ color: PeacockColors.muted, fontSize: 12 }}>
                            Deadline: {new Date(offerToShow.deadline).toLocaleDateString()}
                          </Text>
                        </View>
                      ) : null}

                      {offerToShow.deliverables && offerToShow.deliverables.length > 0 ? (
                        <View style={{ gap: 4 }}>
                          {offerToShow.deliverables.map((d, i) => (
                            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Check size={12} color={PeacockColors.teal} />
                              <Text style={{ color: PeacockColors.text, fontSize: 12 }}>{d}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      {offerToShow.note ? (
                        <Text style={{ color: PeacockColors.muted, fontSize: 12, fontStyle: 'italic' }}>
                          &quot;{offerToShow.note}&quot;
                        </Text>
                      ) : null}

                      {terms?.can_respond && terms.current ? (
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                          <Button
                            title="Accept"
                            variant="primary"
                            size="sm"
                            loading={busy}
                            onPress={() => handleOfferAction(terms.current!.id, 'accept')}
                            style={{ flex: 1 }}
                          />
                          <Button
                            title="Decline"
                            variant="danger"
                            size="sm"
                            loading={busy}
                            onPress={() => handleOfferAction(terms.current!.id, 'decline')}
                          />
                        </View>
                      ) : null}

                      {terms?.can_withdraw && terms.current ? (
                        <Button
                          title="Withdraw Offer"
                          variant="outline"
                          size="sm"
                          loading={busy}
                          onPress={() => handleOfferAction(terms.current!.id, 'withdraw')}
                        />
                      ) : null}

                      {termsAgreed ? (
                        <Button
                          title="Continue to 2. Delivery"
                          variant="outline"
                          size="sm"
                          icon={<PackageCheck size={14} color={PeacockColors.teal} />}
                          onPress={() => setActiveTab('delivery')}
                        />
                      ) : null}
                    </>
                  )}
                </View>
              ) : null}

              {/* TAB 2: DELIVERABLES */}
              {activeTab === 'delivery' && !termsAgreed ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: PeacockColors.line,
                    padding: 18,
                    gap: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: PeacockColors.text, fontSize: 14, fontWeight: '700' }}>
                    Agree on Terms First
                  </Text>
                  <Text style={{ color: PeacockColors.muted, fontSize: 12, textAlign: 'center' }}>
                    Deliverable submission and verification unlock once deal terms are accepted in Step 1.
                  </Text>
                  <Button
                    title="Go to 1. Terms"
                    variant="primary"
                    size="sm"
                    onPress={() => setActiveTab('terms')}
                  />
                </View>
              ) : null}

              {activeTab === 'delivery' && termsAgreed && delivery ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: PeacockColors.line,
                    backgroundColor: PeacockColors.deep,
                    padding: 14,
                    gap: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: PeacockColors.text, fontSize: 14, fontWeight: '700' }}>
                      Deliverable Verification
                    </Text>
                    <Text
                      style={{
                        color: delivery.complete ? PeacockColors.ok : PeacockColors.muted,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {delivery.complete
                        ? 'All Verified ✓'
                        : `${delivery.approved_count}/${delivery.expected_count} Approved`}
                    </Text>
                  </View>

                  {liveSubmissions.map((s) => (
                    <View
                      key={s.id}
                      style={{
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: PeacockColors.line,
                        padding: 10,
                        gap: 6,
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                        <Text style={{ color: PeacockColors.text, fontSize: 13, fontWeight: '600', flex: 1 }}>
                          {s.label}
                        </Text>
                        <Text
                          style={{
                            color:
                              s.status === 'approved'
                                ? PeacockColors.ok
                                : s.status === 'changes_requested'
                                ? PeacockColors.danger
                                : PeacockColors.gold,
                            fontSize: 11,
                            fontWeight: '700',
                            textTransform: 'capitalize',
                          }}
                        >
                          {s.status.replace('_', ' ')}
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => Linking.openURL(s.url)}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                      >
                        <ExternalLink size={12} color={PeacockColors.teal} />
                        <Text style={{ color: PeacockColors.teal, fontSize: 12, flex: 1 }} numberOfLines={1}>
                          {s.url}
                        </Text>
                      </TouchableOpacity>

                      {s.feedback ? (
                        <Text style={{ color: PeacockColors.danger, fontSize: 12 }}>{s.feedback}</Text>
                      ) : null}

                      {delivery.can_review && s.status === 'submitted' ? (
                        changesForId === s.id ? (
                          <View style={{ gap: 8, marginTop: 4 }}>
                            <TextInput
                              value={changesText}
                              onChangeText={setChangesText}
                              placeholder="What needs changing?"
                              placeholderTextColor={PeacockColors.muted}
                              style={inputStyle}
                            />
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <Button
                                title="Send Feedback"
                                variant="danger"
                                size="sm"
                                loading={busy}
                                onPress={() => handleReviewDeliverable(s.id, false)}
                                style={{ flex: 1 }}
                              />
                              <Button
                                title="Cancel"
                                variant="outline"
                                size="sm"
                                onPress={() => {
                                  setChangesForId(null);
                                  setChangesText('');
                                }}
                              />
                            </View>
                          </View>
                        ) : (
                          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                            <Button
                              title="Approve"
                              variant="primary"
                              size="sm"
                              loading={busy}
                              icon={<CheckCircle2 size={13} color={PeacockColors.onTeal} />}
                              onPress={() => handleReviewDeliverable(s.id, true)}
                              style={{ flex: 1 }}
                            />
                            <Button
                              title="Changes"
                              variant="outline"
                              size="sm"
                              icon={<RotateCcw size={13} color={PeacockColors.teal} />}
                              onPress={() => setChangesForId(s.id)}
                            />
                          </View>
                        )
                      ) : null}
                    </View>
                  ))}

                  {delivery.can_submit && delivery.outstanding.length > 0 ? (
                    <View style={{ gap: 8, paddingTop: 4 }}>
                      {delivery.outstanding.map((label) =>
                        submittingLabel === label ? (
                          <View
                            key={label}
                            style={{
                              borderRadius: 10,
                              borderWidth: 1,
                              borderColor: PeacockColors.teal,
                              padding: 10,
                              gap: 8,
                            }}
                          >
                            <Text style={{ color: PeacockColors.text, fontSize: 13, fontWeight: '600' }}>
                              Submit: {label}
                            </Text>
                            <TextInput
                              value={deliveryUrl}
                              onChangeText={setDeliveryUrl}
                              placeholder="https://instagram.com/p/..."
                              placeholderTextColor={PeacockColors.muted}
                              autoCapitalize="none"
                              style={inputStyle}
                            />
                            <TextInput
                              value={deliveryNote}
                              onChangeText={setDeliveryNote}
                              placeholder="Optional note"
                              placeholderTextColor={PeacockColors.muted}
                              style={inputStyle}
                            />
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <Button
                                title="Submit Work"
                                variant="primary"
                                size="sm"
                                loading={busy}
                                onPress={() => handleSubmitDeliverable(label)}
                                style={{ flex: 1 }}
                              />
                              <Button
                                title="Cancel"
                                variant="outline"
                                size="sm"
                                onPress={() => {
                                  setSubmittingLabel(null);
                                  setDeliveryUrl('');
                                  setDeliveryNote('');
                                }}
                              />
                            </View>
                          </View>
                        ) : (
                          <TouchableOpacity
                            key={label}
                            onPress={() => {
                              setSubmittingLabel(label);
                              setDeliveryUrl('');
                              setDeliveryNote('');
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              borderRadius: 10,
                              borderWidth: 1,
                              borderStyle: 'dashed',
                              borderColor: PeacockColors.line,
                              padding: 10,
                            }}
                          >
                            <Text style={{ color: PeacockColors.text, fontSize: 13, flex: 1 }}>{label}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              <Upload size={13} color={PeacockColors.teal} />
                              <Text style={{ color: PeacockColors.teal, fontSize: 12, fontWeight: '700' }}>
                                Submit
                              </Text>
                            </View>
                          </TouchableOpacity>
                        )
                      )}
                    </View>
                  ) : null}

                  {delivery.can_submit && delivery.outstanding.length === 0 ? (
                    <View style={{ gap: 8, paddingTop: 4 }}>
                      {submittingLabel === '__custom__' ? (
                        <View
                          style={{
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: PeacockColors.teal,
                            padding: 10,
                            gap: 8,
                          }}
                        >
                          <Text style={{ color: PeacockColors.text, fontSize: 13, fontWeight: '600' }}>
                            Add Deliverable
                          </Text>
                          <TextInput
                            value={customLabel}
                            onChangeText={setCustomLabel}
                            placeholder="Deliverable title (e.g. 1x Instagram Reel)"
                            placeholderTextColor={PeacockColors.muted}
                            style={inputStyle}
                          />
                          <TextInput
                            value={deliveryUrl}
                            onChangeText={setDeliveryUrl}
                            placeholder="https://instagram.com/p/..."
                            placeholderTextColor={PeacockColors.muted}
                            autoCapitalize="none"
                            style={inputStyle}
                          />
                          <TextInput
                            value={deliveryNote}
                            onChangeText={setDeliveryNote}
                            placeholder="Optional note"
                            placeholderTextColor={PeacockColors.muted}
                            style={inputStyle}
                          />
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <Button
                              title="Submit Work"
                              variant="primary"
                              size="sm"
                              loading={busy}
                              onPress={() => handleSubmitDeliverable(customLabel)}
                              style={{ flex: 1 }}
                            />
                            <Button
                              title="Cancel"
                              variant="outline"
                              size="sm"
                              onPress={() => {
                                setSubmittingLabel(null);
                                setCustomLabel('');
                                setDeliveryUrl('');
                                setDeliveryNote('');
                              }}
                            />
                          </View>
                        </View>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            setSubmittingLabel('__custom__');
                            setCustomLabel('Campaign Deliverable');
                            setDeliveryUrl('');
                            setDeliveryNote('');
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            borderRadius: 10,
                            borderWidth: 1,
                            borderStyle: 'dashed',
                            borderColor: PeacockColors.teal,
                            padding: 10,
                          }}
                        >
                          <Text style={{ color: PeacockColors.text, fontSize: 13, flex: 1 }}>
                            Add Deliverable Link
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Upload size={13} color={PeacockColors.teal} />
                            <Text style={{ color: PeacockColors.teal, fontSize: 12, fontWeight: '700' }}>
                              Add Delivery
                            </Text>
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* TAB 3: INVOICE */}
              {activeTab === 'invoice' && !termsAgreed ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: PeacockColors.line,
                    padding: 18,
                    gap: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: PeacockColors.text, fontSize: 14, fontWeight: '700' }}>
                    Terms Not Agreed Yet
                  </Text>
                  <Text style={{ color: PeacockColors.muted, fontSize: 12, textAlign: 'center' }}>
                    Agree on terms first, then verify deliverables to unlock invoicing.
                  </Text>
                  <Button
                    title="Go to 1. Terms"
                    variant="primary"
                    size="sm"
                    onPress={() => setActiveTab('terms')}
                  />
                </View>
              ) : null}

              {activeTab === 'invoice' && termsAgreed && invoiceState ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: PeacockColors.line,
                    backgroundColor: PeacockColors.deep,
                    padding: 14,
                    gap: 12,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <FileText size={16} color={PeacockColors.teal} />
                    <Text style={{ color: PeacockColors.text, fontSize: 14, fontWeight: '700' }}>
                      Direct Invoice for Payment
                    </Text>
                  </View>

                  {!activeInvoice && !invoiceState.delivery_complete ? (
                    <Text style={{ color: PeacockColors.muted, fontSize: 12, lineHeight: 18 }}>
                      {invoiceState.blocked_reason ||
                        'Once the brand verifies all deliverables, creator can send a direct invoice here.'}
                    </Text>
                  ) : null}

                  {!activeInvoice && invoiceState.delivery_complete && !invoiceState.can_create ? (
                    <Text style={{ color: PeacockColors.teal, fontSize: 12, lineHeight: 18 }}>
                      All deliverables verified. Waiting for {counterpartName} to send the invoice.
                    </Text>
                  ) : null}

                  {/* Creator Invoice Composer */}
                  {!activeInvoice && invoiceState.can_create ? (
                    <View style={{ gap: 10 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ color: PeacockColors.muted, fontSize: 11, fontWeight: '700' }}>
                          LINE ITEMS
                        </Text>
                        <Pressable
                          onPress={() =>
                            setLineItems((prev) => [...prev, { description: '', quantity: 1, unit_price: '' }])
                          }
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                        >
                          <Plus size={13} color={PeacockColors.teal} />
                          <Text style={{ color: PeacockColors.teal, fontSize: 12, fontWeight: '700' }}>Add</Text>
                        </Pressable>
                      </View>

                      {lineItems.map((item, idx) => (
                        <View
                          key={idx}
                          style={{
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: PeacockColors.line,
                            padding: 10,
                            gap: 8,
                          }}
                        >
                          <TextInput
                            value={item.description}
                            onChangeText={(v) =>
                              setLineItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, description: v } : it))
                              )
                            }
                            placeholder="Deliverable description"
                            placeholderTextColor={PeacockColors.muted}
                            style={inputStyle}
                          />
                          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                            <TextInput
                              value={String(item.quantity)}
                              onChangeText={(v) =>
                                setLineItems((prev) =>
                                  prev.map((it, i) =>
                                    i === idx ? { ...it, quantity: Math.max(1, Number(v) || 1) } : it
                                  )
                                )
                              }
                              keyboardType="numeric"
                              placeholder="Qty"
                              placeholderTextColor={PeacockColors.muted}
                              style={[inputStyle, { width: 64 }]}
                            />
                            <TextInput
                              value={item.unit_price}
                              onChangeText={(v) =>
                                setLineItems((prev) =>
                                  prev.map((it, i) => (i === idx ? { ...it, unit_price: v } : it))
                                )
                              }
                              keyboardType="numeric"
                              placeholder={`Price (${currency})`}
                              placeholderTextColor={PeacockColors.muted}
                              style={[inputStyle, { flex: 1 }]}
                            />
                            {lineItems.length > 1 ? (
                              <Pressable
                                onPress={() =>
                                  setLineItems((prev) => prev.filter((_, i) => i !== idx))
                                }
                                style={{ padding: 6 }}
                              >
                                <Trash2 size={16} color={PeacockColors.danger} />
                              </Pressable>
                            ) : null}
                          </View>
                        </View>
                      ))}

                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TextInput
                          value={taxRatePct}
                          onChangeText={setTaxRatePct}
                          keyboardType="numeric"
                          placeholder="Tax %"
                          placeholderTextColor={PeacockColors.muted}
                          style={[inputStyle, { flex: 1 }]}
                        />
                        <TextInput
                          value={dueDate}
                          onChangeText={setDueDate}
                          placeholder="Due YYYY-MM-DD"
                          placeholderTextColor={PeacockColors.muted}
                          style={[inputStyle, { flex: 1.4 }]}
                        />
                      </View>

                      <TextInput
                        value={creatorTaxId}
                        onChangeText={setCreatorTaxId}
                        placeholder="Your PAN / GSTIN (optional)"
                        placeholderTextColor={PeacockColors.muted}
                        style={inputStyle}
                      />

                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {(['upi', 'bank_transfer', 'other'] as const).map((m) => (
                          <Pressable
                            key={m}
                            onPress={() => setPaymentMethod(m)}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 7,
                              borderRadius: 8,
                              backgroundColor:
                                paymentMethod === m ? PeacockColors.teal : PeacockColors.surface,
                              borderWidth: 1,
                              borderColor:
                                paymentMethod === m ? PeacockColors.teal : PeacockColors.line,
                            }}
                          >
                            <Text
                              style={{
                                color:
                                  paymentMethod === m ? PeacockColors.onTeal : PeacockColors.text,
                                fontSize: 11,
                                fontWeight: '700',
                              }}
                            >
                              {m === 'upi' ? 'UPI' : m === 'bank_transfer' ? 'Bank Transfer' : 'Other'}
                            </Text>
                          </Pressable>
                        ))}
                      </View>

                      {paymentMethod === 'upi' ? (
                        <TextInput
                          value={upiId}
                          onChangeText={setUpiId}
                          placeholder="UPI ID * (e.g. name@oksbi)"
                          placeholderTextColor={PeacockColors.muted}
                          autoCapitalize="none"
                          style={inputStyle}
                        />
                      ) : null}

                      {paymentMethod === 'bank_transfer' ? (
                        <View style={{ gap: 8 }}>
                          <TextInput
                            value={bankAccountName}
                            onChangeText={setBankAccountName}
                            placeholder="Account holder name *"
                            placeholderTextColor={PeacockColors.muted}
                            style={inputStyle}
                          />
                          <TextInput
                            value={bankAccountNumber}
                            onChangeText={setBankAccountNumber}
                            placeholder="Account number *"
                            placeholderTextColor={PeacockColors.muted}
                            style={inputStyle}
                          />
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TextInput
                              value={bankIfsc}
                              onChangeText={setBankIfsc}
                              placeholder="IFSC *"
                              placeholderTextColor={PeacockColors.muted}
                              autoCapitalize="characters"
                              style={[inputStyle, { flex: 1 }]}
                            />
                            <TextInput
                              value={bankName}
                              onChangeText={setBankName}
                              placeholder="Bank name"
                              placeholderTextColor={PeacockColors.muted}
                              style={[inputStyle, { flex: 1 }]}
                            />
                          </View>
                        </View>
                      ) : null}

                      <TextInput
                        value={paymentTerms}
                        onChangeText={setPaymentTerms}
                        placeholder="Payment terms & conditions"
                        placeholderTextColor={PeacockColors.muted}
                        style={inputStyle}
                      />
                      <TextInput
                        value={notes}
                        onChangeText={setNotes}
                        placeholder="Invoice notes (optional)"
                        placeholderTextColor={PeacockColors.muted}
                        style={inputStyle}
                      />

                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ color: PeacockColors.muted, fontSize: 13 }}>Total Due</Text>
                        <Text style={{ color: PeacockColors.gold, fontSize: 17, fontWeight: '800' }}>
                          {currency === 'INR' ? '₹' : `${currency} `}
                          {computedTotal.toFixed(2)}
                        </Text>
                      </View>

                      <Button
                        title={busy ? 'Sending…' : 'Send Invoice to Brand'}
                        variant="primary"
                        loading={busy}
                        icon={<Send size={14} color={PeacockColors.onTeal} />}
                        onPress={handleSendInvoice}
                      />
                    </View>
                  ) : null}

                  {/* Active Invoice Display */}
                  {activeInvoice ? (
                    <View style={{ gap: 10 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ color: PeacockColors.text, fontSize: 15, fontWeight: '800' }}>
                          {activeInvoice.invoice_number}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          {activeInvoice.status === 'paid' ? (
                            <ShieldCheck size={14} color={PeacockColors.ok} />
                          ) : null}
                          <Text
                            style={{
                              color:
                                activeInvoice.status === 'paid'
                                  ? PeacockColors.ok
                                  : PeacockColors.gold,
                              fontSize: 12,
                              fontWeight: '700',
                              textTransform: 'uppercase',
                            }}
                          >
                            {activeInvoice.status}
                          </Text>
                        </View>
                      </View>

                      <Text style={{ color: PeacockColors.muted, fontSize: 11 }}>
                        From {activeInvoice.creator_name} → To {activeInvoice.brand_name}
                        {activeInvoice.due_date ? ` · Due ${activeInvoice.due_date}` : ''}
                      </Text>

                      {activeInvoice.line_items.map((item, i) => (
                        <View
                          key={i}
                          style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}
                        >
                          <Text style={{ color: PeacockColors.text, fontSize: 12, flex: 1 }}>
                            {item.description} × {item.quantity}
                          </Text>
                          <Text style={{ color: PeacockColors.text, fontSize: 12, fontWeight: '700' }}>
                            {activeInvoice.currency === 'INR' ? '₹' : `${activeInvoice.currency} `}
                            {item.amount}
                          </Text>
                        </View>
                      ))}

                      <View
                        style={{
                          borderTopWidth: 1,
                          borderTopColor: PeacockColors.line,
                          paddingTop: 8,
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Text style={{ color: PeacockColors.text, fontSize: 14, fontWeight: '700' }}>
                          Total {Number(activeInvoice.tax_rate_pct) > 0 ? `(incl. ${activeInvoice.tax_rate_pct}% tax)` : ''}
                        </Text>
                        <Text style={{ color: PeacockColors.teal, fontSize: 16, fontWeight: '800' }}>
                          {activeInvoice.currency === 'INR' ? '₹' : `${activeInvoice.currency} `}
                          {activeInvoice.total_amount}
                        </Text>
                      </View>

                      <View
                        style={{
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: PeacockColors.line,
                          backgroundColor: PeacockColors.surface,
                          padding: 10,
                          gap: 4,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                          <IndianRupee size={13} color={PeacockColors.teal} />
                          <Text style={{ color: PeacockColors.muted, fontSize: 11, fontWeight: '700' }}>
                            PAYOUT DETAILS
                          </Text>
                        </View>
                        {activeInvoice.upi_id ? (
                          <Text style={{ color: PeacockColors.text, fontSize: 12 }}>
                            UPI: {activeInvoice.upi_id}
                          </Text>
                        ) : null}
                        {activeInvoice.bank_account_number ? (
                          <Text style={{ color: PeacockColors.text, fontSize: 12 }}>
                            Bank: {activeInvoice.bank_account_name} · A/C {activeInvoice.bank_account_number} · IFSC {activeInvoice.bank_ifsc}
                          </Text>
                        ) : null}
                        {activeInvoice.payment_terms ? (
                          <Text style={{ color: PeacockColors.muted, fontSize: 11 }}>
                            Terms: {activeInvoice.payment_terms}
                          </Text>
                        ) : null}
                      </View>

                      {activeInvoice.status === 'paid' && activeInvoice.payment_reference ? (
                        <Text style={{ color: PeacockColors.ok, fontSize: 12, fontWeight: '600' }}>
                          Payment Ref: {activeInvoice.payment_reference}
                        </Text>
                      ) : null}

                      {invoiceState.can_mark_paid ? (
                        markingPaid ? (
                          <View style={{ gap: 8 }}>
                            <TextInput
                              value={paymentRef}
                              onChangeText={setPaymentRef}
                              placeholder="UTR / Transaction Reference (optional)"
                              placeholderTextColor={PeacockColors.muted}
                              style={inputStyle}
                            />
                            <TextInput
                              value={paymentNote}
                              onChangeText={setPaymentNote}
                              placeholder="Payment note (optional)"
                              placeholderTextColor={PeacockColors.muted}
                              style={inputStyle}
                            />
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <Button
                                title="Confirm Paid"
                                variant="primary"
                                size="sm"
                                loading={busy}
                                onPress={handleMarkPaid}
                                style={{ flex: 1 }}
                              />
                              <Button
                                title="Cancel"
                                variant="outline"
                                size="sm"
                                onPress={() => setMarkingPaid(false)}
                              />
                            </View>
                          </View>
                        ) : (
                          <Button
                            title="Mark Invoice as Paid"
                            variant="primary"
                            icon={<CheckCircle2 size={14} color={PeacockColors.onTeal} />}
                            onPress={() => setMarkingPaid(true)}
                          />
                        )
                      ) : null}

                      {invoiceState.can_cancel ? (
                        <Button
                          title="Cancel & Reissue Invoice"
                          variant="danger"
                          size="sm"
                          loading={busy}
                          icon={<XCircle size={14} color={PeacockColors.danger} />}
                          onPress={handleCancelInvoice}
                        />
                      ) : null}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
