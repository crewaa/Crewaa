import { api } from './api';
import { DealTerms, DeliveryState, InvoiceState } from '../types';

export interface CreateInvoiceInput {
  currency: string;
  line_items: { description: string; quantity: number; unit_price: string }[];
  tax_rate_pct: string;
  issue_date?: string | null;
  due_date?: string | null;
  payment_terms?: string | null;
  payment_method: 'upi' | 'bank_transfer' | 'other';
  upi_id?: string | null;
  bank_account_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  bank_name?: string | null;
  creator_tax_id?: string | null;
  brand_tax_id?: string | null;
  notes?: string | null;
}

export async function getTerms(interestId: number): Promise<DealTerms> {
  const res = await api.get<DealTerms>(`/deals/${interestId}/terms`);
  return res.data;
}

export async function respondToOffer(
  interestId: number,
  offerId: number,
  action: 'accept' | 'decline' | 'withdraw'
): Promise<DealTerms> {
  const res = await api.post<DealTerms>(`/deals/${interestId}/terms/${offerId}/${action}`);
  return res.data;
}

export async function getDelivery(interestId: number): Promise<DeliveryState> {
  const res = await api.get<DeliveryState>(`/deals/${interestId}/delivery`);
  return res.data;
}

export async function submitDelivery(
  interestId: number,
  data: { label: string; url: string; note?: string | null }
): Promise<DeliveryState> {
  const res = await api.post<DeliveryState>(`/deals/${interestId}/delivery`, data);
  return res.data;
}

export async function reviewDelivery(
  interestId: number,
  deliveryId: number,
  approve: boolean,
  feedback?: string
): Promise<DeliveryState> {
  const res = await api.post<DeliveryState>(
    `/deals/${interestId}/delivery/${deliveryId}/review`,
    { approve, feedback }
  );
  return res.data;
}

export async function getInvoiceState(interestId: number): Promise<InvoiceState> {
  const res = await api.get<InvoiceState>(`/deals/${interestId}/invoice`);
  return res.data;
}

export async function createInvoice(
  interestId: number,
  data: CreateInvoiceInput
): Promise<InvoiceState> {
  const res = await api.post<InvoiceState>(`/deals/${interestId}/invoice`, data);
  return res.data;
}

export async function markInvoicePaid(
  interestId: number,
  invoiceId: number,
  data: { payment_reference?: string | null; payment_note?: string | null }
): Promise<InvoiceState> {
  const res = await api.post<InvoiceState>(
    `/deals/${interestId}/invoice/${invoiceId}/mark-paid`,
    data
  );
  return res.data;
}

export async function cancelInvoice(
  interestId: number,
  invoiceId: number
): Promise<InvoiceState> {
  const res = await api.post<InvoiceState>(
    `/deals/${interestId}/invoice/${invoiceId}/cancel`
  );
  return res.data;
}
