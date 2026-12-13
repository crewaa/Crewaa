import { api } from "./axios"
import { RateCard, normalizeRateCardPayload } from "./rate-card"

export interface Counterpart {
  user_id: number
  name: string
  subtitle?: string
  location?: string
  avatar_url?: string | null
}

export interface MessageOut {
  id: number
  sender_id: number
  body: string
  rate_card?: RateCard | null
  created_at: string
  read_at?: string
  is_mine: boolean
}

export interface ThreadSummary {
  interest_id: number
  counterpart: Counterpart
  last_message?: string
  last_message_at?: string
  unread_count: number
  interest_status: string
}

export interface ThreadDetail {
  interest_id: number
  counterpart: Counterpart
  interest_status: string
  messages: MessageOut[]
  shared_rate_card?: RateCard | null
  creator_rate_card?: RateCard | null
}

export async function listThreads(): Promise<ThreadSummary[]> {
  const res = await api.get("/messages/threads")
  return res.data
}

export async function getThread(interestId: number): Promise<ThreadDetail> {
  const res = await api.get(`/messages/threads/${interestId}`)
  return res.data
}

export async function sendMessage(
  interestId: number,
  body: string,
  options?: { attach_saved_rate_card?: boolean; rate_card?: RateCard | null }
): Promise<MessageOut> {
  const res = await api.post(`/messages/threads/${interestId}`, {
    body,
    attach_saved_rate_card: options?.attach_saved_rate_card ?? false,
    rate_card: options?.rate_card ? normalizeRateCardPayload(options.rate_card) : undefined,
  })
  return res.data
}

export async function markRead(interestId: number): Promise<void> {
  await api.post(`/messages/threads/${interestId}/read`)
}

export async function getUnreadCount(): Promise<number> {
  const res = await api.get("/messages/unread-count")
  return res.data.unread_count
}

export async function startThread(
  creatorId: number,
  message?: string,
  campaignId?: number
): Promise<ThreadDetail> {
  const res = await api.post("/messages/start", {
    creator_id: creatorId,
    message: message?.trim() || undefined,
    campaign_id: campaignId,
  })
  return res.data
}

export async function getThreadByCreator(creatorId: number): Promise<{ interest_id: number | null }> {
  const res = await api.get(`/messages/threads/by-creator/${creatorId}`)
  return res.data
}
