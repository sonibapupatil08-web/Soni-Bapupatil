export type BrandTone =
  | 'Warm & Neighborly'
  | 'Crisp & Modern'
  | 'Playful & Bold'
  | 'Craft & Heritage'
  | 'Value-Focused';

export type BusinessCategory =
  | 'Bakery & Café'
  | 'Restaurant & Bistro'
  | 'Retail & Boutique'
  | 'Home-Based Craft'
  | 'Salon & Wellness'
  | 'Local Service';

export type MarketingChannel =
  | 'Instagram'
  | 'Facebook Local'
  | 'Google Business'
  | 'Email Newsletter'
  | 'WhatsApp Broadcast';

export type CampaignStatus = 'Active' | 'Scheduled' | 'Completed' | 'Draft';

export interface UserAccount {
  id: string;
  ownerName: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface BusinessProfile {
  id: string;
  businessName: string;
  category: BusinessCategory;
  location: string;
  neighborhood: string;
  brandTone: BrandTone;
  primaryGoal: string;
  monthlyBudget: string;
  tagline: string;
  websiteOrHandle: string;
  heroImageUrl?: string;
}

export interface ProductItem {
  id: string;
  name: string;
  description: string;
  price: number;
  targetCategory: string;
  marginNote?: string;
  imageUrl?: string;
  featured: boolean;
}

export interface CustomerSegment {
  id: string;
  name: string;
  ageRange: string;
  habits: string;
  painPoints: string;
  preferredChannels: MarketingChannel[];
  recommendedOffer: string;
  estimatedSharePct: number;
  isAiGenerated?: boolean;
}

export interface MarketingCampaign {
  id: string;
  title: string;
  objective: string;
  channel: MarketingChannel;
  productId?: string;
  segmentId?: string;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  budget: number;
  promoHook: string;
  scheduleSummary: string;
  impressions: number;
  clicks: number;
  engagements: number;
  conversions: number;
  revenueGenerated: number;
}

export interface SavedContentPost {
  id: string;
  createdAt: string;
  channel: MarketingChannel;
  productName: string;
  hook: string;
  caption: string;
  callToAction: string;
  hashtags: string[];
  visualIdea: string;
  bestTimeToPost: string;
  offerCopy?: string;
}

export interface PromoOfferIdea {
  id: string;
  discountType: string;
  title: string;
  headline: string;
  mechanics: string;
  targetSegment: string;
  marginProtectionTip: string;
  promoCode: string;
}

export interface DailyMetricPoint {
  date: string;
  label: string;
  impressions: number;
  clicks: number;
  conversions: number;
}

export interface OptimizationInsight {
  priority: 'High' | 'Medium' | 'Low';
  focusArea: string;
  finding: string;
  recommendedAction: string;
  expectedImpact: string;
  suggestedCampaignTitle: string;
  suggestedChannel: MarketingChannel;
}

export interface WorkspaceData {
  profile: BusinessProfile;
  products: ProductItem[];
  segments: CustomerSegment[];
  campaigns: MarketingCampaign[];
  savedPosts: SavedContentPost[];
  savedOffers: PromoOfferIdea[];
  dailyMetrics: DailyMetricPoint[];
  insights: OptimizationInsight[];
}
