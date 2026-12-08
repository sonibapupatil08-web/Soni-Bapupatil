import type {
  BusinessProfile,
  CustomerSegment,
  MarketingCampaign,
  MarketingChannel,
  OptimizationInsight,
  ProductItem,
  PromoOfferIdea,
} from '../types/marketing';

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface GeneratedContentResponse {
  hook: string;
  caption: string;
  callToAction: string;
  hashtags: string[];
  visualIdea: string;
  bestTimeToPost: string;
  offerCopy: string;
}

export function generateMarketingCopy(params: {
  profile: BusinessProfile;
  product: ProductItem;
  channel: MarketingChannel;
  goal: string;
  offerAngle: string;
  extraContext?: string;
}) {
  return postJson<GeneratedContentResponse>('/api/ai/content', params);
}

export function generatePromoOffers(params: {
  profile: BusinessProfile;
  products: ProductItem[];
  focusProduct?: ProductItem;
  goal: string;
}) {
  return postJson<{ offers: Omit<PromoOfferIdea, 'id'>[] }>('/api/ai/offers', params);
}

export function generateCustomerSegments(params: {
  profile: BusinessProfile;
  products: ProductItem[];
}) {
  return postJson<{ segments: Omit<CustomerSegment, 'id'>[] }>('/api/ai/segments', params);
}

export function generateCampaignPlan(params: {
  profile: BusinessProfile;
  product: ProductItem;
  segment?: CustomerSegment;
  budget: number;
  durationDays: number;
}) {
  return postJson<{
    title: string;
    objective: string;
    channel: MarketingChannel;
    promoHook: string;
    scheduleSummary: string;
  }>('/api/ai/campaigns', params);
}

export function generateOptimizationInsights(params: {
  profile: BusinessProfile;
  campaigns: MarketingCampaign[];
  products: ProductItem[];
}) {
  return postJson<{ insights: OptimizationInsight[] }>('/api/ai/optimize', params);
}
