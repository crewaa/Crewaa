/**
 * Shared API & Domain Types for Crewaa Mobile
 * Mirrored from frontend/lib/types.ts and backend schemas
 */

export type Role = 'BRAND' | 'INFLUENCER' | 'ADMIN';

export interface CurrentUser {
  id: number;
  email: string;
  role: Role;
}

export interface ProfileStatus {
  has_profile: boolean;
  has_social_handles: boolean;
  is_complete: boolean;
  missing?: string[];
}

export interface RateCardItem {
  id?: string | null;
  platform: string;
  deliverable: string;
  price: number;
  turnaround_days?: number | null;
  notes?: string | null;
}

export interface RateCard {
  currency: string;
  items: RateCardItem[];
  usage_rights_charge?: string | null;
  exclusivity_charge?: string | null;
  rush_fee?: string | null;
  included_revisions?: number | null;
  payment_terms?: string | null;
  additional_notes?: string | null;
}

export interface CreatorProfile {
  id?: number;
  user_id?: number;
  full_name: string;
  location: string;
  primary_platform: string;
  category: string;
  instagram_username?: string | null;
  instagram_profile_link?: string | null;
  youtube_username?: string | null;
  youtube_profile_link?: string | null;
  bio?: string | null;
  rate_card?: RateCard | null;
}

export interface BrandProfile {
  id?: number;
  user_id?: number;
  brand_name: string;
  industry: string;
  description?: string | null;
  website?: string | null;
  logo_url?: string | null;
  campaign_goal: string;
  budget_range: string;
  target_location?: string | null;
  target_languages?: string | null;
  platform_preferences?: string | null;
}

export type SignalStatus = 'good' | 'warn' | 'bad' | 'unknown';
export type AuthenticityLevel = 'high' | 'medium' | 'low' | 'insufficient';

export interface AuthenticitySignal {
  key: string;
  label: string;
  status: SignalStatus;
  value?: string | null;
  detail: string;
}

export interface AuthenticityPlatformReport {
  platform: 'instagram' | 'youtube';
  score: number | null;
  level: AuthenticityLevel;
  signals: AuthenticitySignal[];
  audience?: number | null;
  computed_at: string;
}

export interface AuthenticityReportResponse {
  creator_id: number;
  reports: AuthenticityPlatformReport[];
  disclaimer?: string;
}

export interface AuthenticitySummary {
  level: AuthenticityLevel;
  score?: number | null;
  flagged_signals?: string[];
  disclaimer: string;
}

export interface SavedCreator {
  id: number;
  brand_id: number;
  creator_id: number;
  fit_level: string;
  score_reasoning?: string | null;
  saved_at: string;
  creator_name?: string | null;
  creator_category?: string | null;
  creator_platform?: string | null;
  authenticity?: AuthenticitySummary | null;
}

export interface ScrapeStatus {
  status: 'none' | 'running' | 'success' | 'error';
  message?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
}

export interface InstagramProfile {
  id: number;
  full_name: string;
  username: string;
  profile_picture?: string | null;
  followers: number;
  following: number;
  posts_count: number;
  bio?: string | null;
  is_verified: boolean;
  scraped_at: string;
}

export interface InstagramPost {
  id: number;
  shortcode: string;
  likes: number;
  comments: number;
  views?: number | null;
  caption?: string | null;
  posted_at: string;
  is_video: boolean;
  scraped_at: string;
}

export interface InstagramAnalyticsResponse {
  status: 'success' | 'no_data' | 'error';
  message?: string;
  profile: InstagramProfile | null;
  posts: InstagramPost[];
}

export interface YouTubeChannel {
  id: number;
  channel_id?: string;
  username?: string | null;
  title: string;
  description?: string | null;
  profile_picture?: string | null;
  custom_url?: string | null;
  subscribers: number;
  total_views: number;
  video_count?: number;
  total_videos?: number;
  is_verified?: boolean;
  scraped_at: string;
}

export interface YouTubeVideo {
  id: number;
  video_id: string;
  title: string;
  description?: string | null;
  thumbnail?: string | null;
  views: number;
  likes: number;
  comments: number;
  duration?: string | null;
  published_at: string;
  scraped_at?: string;
}

export interface YouTubeAnalyticsResponse {
  status: 'success' | 'no_data' | 'error';
  message?: string;
  channel: YouTubeChannel | null;
  videos: YouTubeVideo[];
}

export interface BrandDeal {
  opportunity_id: string;
  fit_level?: string;
  industry_hint?: string;
  campaign_type?: string;
  campaign_requirements?: string;
  compensation?: string;
  timeline?: string;
  deliverables?: string[];
  status?: string;
  budget_range?: string;
  terms_are_estimated?: boolean;
  interested?: boolean;
  budget_per_creator?: number | null;
  currency?: string | null;
  deadline?: string | null;
  what_to_expect?: string | null;
  why_it_fits?: string[] | null;
}

export interface Campaign {
  id: number;
  name: string;
  status: 'draft' | 'active' | 'closed';
  niche: string;
  campaign_goal: string;
  campaign_type: string;
  budget_per_creator?: number | null;
  currency: string;
  deliverables?: string[] | null;
  deadline?: string | null;
  brief?: string | null;
  platform_preferences?: string[] | null;
  target_location?: string | null;
  min_followers?: number | null;
  creators_needed?: number | null;
  is_open_to_applications: boolean;
  created_at: string;
  interested_count: number;
}

export interface Offer {
  id: number;
  status: 'proposed' | 'superseded' | 'accepted' | 'declined' | 'withdrawn';
  proposed_by_id: number;
  proposed_by_role: 'brand' | 'creator';
  is_mine: boolean;
  fee: string;
  currency: string;
  deliverables?: string[] | null;
  deadline?: string | null;
  note?: string | null;
  supersedes_id?: number | null;
  created_at: string;
  responded_at?: string | null;
}

export interface DealTerms {
  interest_id: number;
  current?: Offer | null;
  agreed?: Offer | null;
  history: Offer[];
  can_propose: boolean;
  can_respond: boolean;
  can_withdraw: boolean;
}

export interface Delivery {
  id: number;
  label: string;
  url: string;
  note?: string | null;
  status: 'submitted' | 'approved' | 'changes_requested' | 'superseded';
  feedback?: string | null;
  submitted_by_id: number;
  is_mine: boolean;
  supersedes_id?: number | null;
  created_at: string;
  reviewed_at?: string | null;
}

export interface DeliveryState {
  offer_id?: number | null;
  complete: boolean;
  outstanding: string[];
  approved_count: number;
  expected_count: number;
  submissions: Delivery[];
  can_submit: boolean;
  can_review: boolean;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unit_price: string;
  amount: string;
}

export interface DealInvoice {
  id: number;
  invoice_number: string;
  interest_id: number;
  offer_id: number;
  status: 'sent' | 'paid' | 'cancelled';
  is_mine: boolean;
  creator_name: string;
  creator_email: string;
  creator_location?: string | null;
  creator_tax_id?: string | null;
  brand_name: string;
  brand_email: string;
  brand_tax_id?: string | null;
  currency: string;
  line_items: InvoiceLineItem[];
  subtotal: string;
  tax_rate_pct: string;
  tax_amount: string;
  total_amount: string;
  issue_date: string;
  due_date?: string | null;
  payment_terms?: string | null;
  payment_method: 'upi' | 'bank_transfer' | 'other';
  upi_id?: string | null;
  bank_account_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  bank_name?: string | null;
  notes?: string | null;
  payment_reference?: string | null;
  payment_note?: string | null;
  sent_at: string;
  paid_at?: string | null;
  cancelled_at?: string | null;
}

export interface InvoicePrefill {
  creator_name: string;
  creator_email: string;
  creator_location?: string | null;
  brand_name: string;
  brand_email: string;
  currency: string;
  agreed_fee: string;
  line_items: InvoiceLineItem[];
  issue_date: string;
  due_date: string;
  payment_terms?: string | null;
}

export interface InvoiceState {
  offer_id?: number | null;
  delivery_complete: boolean;
  invoice?: DealInvoice | null;
  history: DealInvoice[];
  prefill?: InvoicePrefill | null;
  can_create: boolean;
  can_mark_paid: boolean;
  can_cancel: boolean;
  blocked_reason?: string | null;
}

export interface Counterpart {
  user_id: number;
  name: string;
  subtitle?: string;
  location?: string;
  avatar_url?: string | null;
}

export interface StartThreadRequest {
  creator_id: number;
  campaign_id?: number | null;
  message?: string | null;
}

export interface MessageOut {
  id: number;
  sender_id: number;
  body: string;
  rate_card?: RateCard | null;
  created_at: string;
  read_at?: string;
  is_mine: boolean;
}

export interface ThreadSummary {
  interest_id: number;
  counterpart: Counterpart;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
  interest_status: string;
}

export interface ThreadDetail {
  interest_id: number;
  counterpart: Counterpart;
  interest_status: string;
  messages: MessageOut[];
  shared_rate_card?: RateCard | null;
  creator_rate_card?: RateCard | null;
}

export interface RankedCreator {
  creator_id: string;
  creator_name?: string;
  avatar_url?: string;
  profile_picture?: string;
  fit_level: string;
  score_reasoning?: string[];
  risks?: string[];
  recommended_campaign_type?: string;
  category?: string;
  location?: string;
  primary_platform?: string;
  bio?: string;
  instagram_username?: string;
  instagram_url?: string;
  youtube_username?: string;
  youtube_url?: string;
  followers?: number;
  subscribers?: number;
  avg_likes?: number;
  avg_comments?: number;
  engagement_rate?: number;
  is_verified?: boolean;
  authenticity?: AuthenticitySummary | null;
}

export interface DiscoverResult {
  ranked_creators: RankedCreator[];
  final_recommendation?: string;
  campaign_id?: number | null;
  campaign_name?: string | null;
  criteria_source?: 'campaign' | 'custom';
  follower_floor_relaxed?: boolean;
}

export interface InterestedCreator {
  interest_id: number;
  creator_id: number;
  creator_name?: string;
  avatar_url?: string | null;
  profile_picture?: string | null;
  email: string;
  category?: string;
  location?: string;
  instagram_username?: string;
  youtube_username?: string;
  followers?: number;
  engagement_rate?: number;
  authenticity?: AuthenticitySummary | null;
  message?: string;
  rate_card?: RateCard | null;
  campaign_id?: number | null;
  campaign_name?: string | null;
  campaign_type?: string;
  created_at: string;
}

export interface InterestedCreatorsResponse {
  creators: InterestedCreator[];
  total: number;
  campaigns?: Array<{ id: number; name: string; count: number }>;
}

export interface CreatorSummary {
  generated_at?: string | null;
  is_stale?: boolean;
  creator_id?: string;
  summary?: string;
  strengths?: string[];
  improvement_areas?: string[];
  best_brand_categories?: string[];
  recommended_content_formats?: string[];
}

export interface NotificationItem {
  id: number;
  kind: 'message' | 'offer' | 'delivery' | 'review' | 'interest' | 'crew' | string;
  title: string;
  body: string;
  link: string;
  created_at: string;
  read: boolean;
}

export interface UnreadCountResponse {
  unread: number;
}

export interface CampaignInput {
  name: string;
  niche: string;
  campaign_goal: string;
  campaign_type: string;
  budget_per_creator?: number | null;
  currency?: string;
  deliverables?: string[] | null;
  deadline?: string | null;
  brief?: string | null;
  platform_preferences?: string[] | null;
  target_location?: string | null;
  min_followers?: number | null;
  creators_needed?: number | null;
  is_open_to_applications?: boolean;
}

export interface CreatorProfileForBrand {
  creator_id: number;
  creator_name: string | null;
  avatar_url?: string | null;
  profile_picture?: string | null;
  bio: string | null;
  category: string | null;
  location: string | null;
  primary_platform: string | null;
  instagram_username: string | null;
  instagram_url: string | null;
  youtube_username: string | null;
  youtube_url: string | null;
  followers: number | null;
  subscribers: number | null;
  avg_likes: number | null;
  avg_comments: number | null;
  engagement_rate: number | null;
  is_verified: boolean | null;
  authenticity: AuthenticitySummary | null;
  rate_card?: RateCard | null;
}

export interface Review {
  id: number;
  deal_id: number;
  author_id: number;
  author_role: 'brand' | 'creator';
  rating: number;
  comment?: string | null;
  created_at: string;
}

export interface PublicReviews {
  average_rating?: number | null;
  review_count: number;
  reviews: Review[];
}
