import React, { useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  BookmarkPlus,
  Trash2,
  Tag,
  Camera,
  Clock,
  Megaphone,
  AlertCircle,
} from 'lucide-react';
import type {
  BusinessProfile,
  MarketingChannel,
  ProductItem,
  PromoOfferIdea,
  SavedContentPost,
} from '../types/marketing';
import {
  generateMarketingCopy,
  generatePromoOffers,
  type GeneratedContentResponse,
} from '../utils/aiClient';

interface ContentOfferStudioViewProps {
  profile: BusinessProfile;
  products: ProductItem[];
  savedPosts: SavedContentPost[];
  savedOffers: PromoOfferIdea[];
  preselectedProductId?: string | null;
  onSavePost: (post: SavedContentPost) => void;
  onDeletePost: (id: string) => void;
  onSaveOffer: (offer: PromoOfferIdea) => void;
  onDeleteOffer: (id: string) => void;
  onCreateCampaignFromOffer: (offer: PromoOfferIdea) => void;
}

const CHANNELS: MarketingChannel[] = [
  'Instagram',
  'Facebook Local',
  'Google Business',
  'Email Newsletter',
  'WhatsApp Broadcast',
];

const OFFER_ANGLES = [
  'Product spotlight (no discount)',
  'Off-peak afternoon perk ($1.50 or 15% off)',
  'Two-item morning bundle',
  'Pre-order bonus gift',
  'First-time neighborhood visitor welcome',
];

export const ContentOfferStudioView: React.FC<ContentOfferStudioViewProps> = ({
  profile,
  products,
  savedPosts,
  savedOffers,
  preselectedProductId,
  onSavePost,
  onDeletePost,
  onSaveOffer,
  onDeleteOffer,
  onCreateCampaignFromOffer,
}) => {
  const [studioTab, setStudioTab] = useState<'copy' | 'offers'>('copy');

  // Content generator state
  const [selectedProductId, setSelectedProductId] = useState<string>(
    preselectedProductId || products[0]?.id || ''
  );
  const [channel, setChannel] = useState<MarketingChannel>('Instagram');
  const [goal, setGoal] = useState(profile.primaryGoal);
  const [offerAngle, setOfferAngle] = useState(OFFER_ANGLES[1]);
  const [extraContext, setExtraContext] = useState('');
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [generatedPost, setGeneratedPost] = useState<GeneratedContentResponse | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Offer generator state
  const [offerFocusId, setOfferFocusId] = useState<string>(preselectedProductId || '');
  const [offerGoal, setOfferGoal] = useState('Boost repeat visits and average ticket size');
  const [generatingOffers, setGeneratingOffers] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [generatedOffers, setGeneratedOffers] = useState<Omit<PromoOfferIdea, 'id'>[]>([]);

  React.useEffect(() => {
    if (preselectedProductId) {
      setSelectedProductId(preselectedProductId);
      setOfferFocusId(preselectedProductId);
    } else if (!selectedProductId && products[0]) {
      setSelectedProductId(products[0].id);
    }
  }, [preselectedProductId, products, selectedProductId]);

  const activeProduct = products.find((p) => p.id === selectedProductId) || products[0];

  async function handleGenerateCopy(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProduct) {
      setCopyError('Add at least one product in your Product Catalog before generating copy.');
      return;
    }
    setCopyError(null);
    setGeneratingCopy(true);
    try {
      const result = await generateMarketingCopy({
        profile,
        product: activeProduct,
        channel,
        goal,
        offerAngle,
        extraContext,
      });
      setGeneratedPost(result);
    } catch (err) {
      setCopyError(err instanceof Error ? err.message : 'Failed to generate copy.');
    } finally {
      setGeneratingCopy(false);
    }
  }

  async function handleGenerateOffers(e: React.FormEvent) {
    e.preventDefault();
    setOfferError(null);
    setGeneratingOffers(true);
    try {
      const focusProduct = products.find((p) => p.id === offerFocusId);
      const result = await generatePromoOffers({
        profile,
        products,
        focusProduct,
        goal: offerGoal,
      });
      setGeneratedOffers(result.offers || []);
    } catch (err) {
      setOfferError(err instanceof Error ? err.message : 'Failed to generate offers.');
    } finally {
      setGeneratingOffers(false);
    }
  }

  function handleCopyText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function handleSaveCurrentPost() {
    if (!generatedPost || !activeProduct) return;
    onSavePost({
      id: `post-${Date.now()}`,
      createdAt: new Date().toISOString(),
      channel,
      productName: activeProduct.name,
      ...generatedPost,
    });
  }

  return (
    <div className="space-y-6">
      {/* Segmented Mode Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setStudioTab('copy')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              studioTab === 'copy'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            AI Post &amp; Caption Studio
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('offers')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              studioTab === 'offers'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Promotional Offers &amp; Bundles
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Grounded in {profile.businessName} · Tone: {profile.brandTone} · {products.length} catalog items
        </p>
      </div>

      {studioTab === 'copy' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Form */}
          <form
            onSubmit={handleGenerateCopy}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Brief Your AI Copywriter
              </h3>
              <p className="text-sm text-slate-500 mt-0.5">
                Choose a product, channel, and promotional hook.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Featured Product / Service
              </label>
              <select
                value={activeProduct?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                disabled={products.length === 0}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {products.length === 0 ? (
                  <option value="">No catalog products yet</option>
                ) : (
                  products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${p.price.toFixed(2)})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Target Channel
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannel(ch)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors whitespace-nowrap truncate cursor-pointer ${
                      channel === ch
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Promotional Angle
              </label>
              <select
                value={offerAngle}
                onChange={(e) => setOfferAngle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {OFFER_ANGLES.map((angle) => (
                  <option key={angle} value={angle}>
                    {angle}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Campaign Objective
              </label>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Timely Details (optional)
              </label>
              <textarea
                rows={2}
                value={extraContext}
                onChange={(e) => setExtraContext(e.target.value)}
                placeholder="e.g. Fresh batch comes out at 2 PM today, rainy day cozy mood..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {copyError && (
              <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{copyError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={generatingCopy || products.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {generatingCopy ? 'Writing with Gemini AI...' : 'Generate Marketing Copy'}
            </button>
          </form>

          {/* Right Live Preview & Saved Library */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Generated Post Preview
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {channel} · {activeProduct ? activeProduct.name : 'Select a product'}
                  </p>
                </div>

                {generatedPost && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          'preview',
                          `${generatedPost.hook}\n\n${generatedPost.caption}\n\n${generatedPost.callToAction}\n\n${generatedPost.hashtags.join(' ')}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {copiedId === 'preview' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === 'preview' ? 'Copied' : 'Copy All'}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCurrentPost}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      Save to Library
                    </button>
                  </div>
                )}
              </div>

              {generatingCopy ? (
                <div className="py-8 space-y-4 animate-pulse">
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-20 bg-slate-100 rounded w-full" />
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                </div>
              ) : generatedPost ? (
                <div className="mt-5 space-y-5">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Opening Hook</p>
                    <p className="mt-1 text-base font-semibold text-slate-900">{generatedPost.hook}</p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-500">Post Copy</p>
                    <p className="mt-1 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {generatedPost.caption}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Call to Action</p>
                      <p className="mt-1 text-sm font-medium text-slate-900">{generatedPost.callToAction}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">Offer Callout</p>
                      <p className="mt-1 text-sm font-medium text-emerald-800">{generatedPost.offerCopy}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-xs text-slate-600">
                    <div className="flex items-start gap-2">
                      <Camera className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-medium text-slate-800 block">Photo / Reel Idea</span>
                        <span>{generatedPost.visualIdea}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-medium text-slate-800 block">Recommended Post Window</span>
                        <span>{generatedPost.bestTimeToPost}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200">
                    <p className="text-xs text-slate-500">
                      {generatedPost.hashtags.join('  ')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center">
                  <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
                  <p className="text-sm font-medium text-slate-700">
                    Ready to draft your next post
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Click &ldquo;Generate Marketing Copy&rdquo; to create channel-ready captions, photo direction, and promotional hooks.
                  </p>
                </div>
              )}
            </div>

            {/* Saved Copy Library */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Saved Copy Library ({savedPosts.length})
                </h3>
              </div>

              {savedPosts.length === 0 ? (
                <p className="py-6 text-sm text-slate-500 text-center">
                  Saved posts will appear here for quick reuse across weeks.
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {savedPosts.map((post) => (
                    <div key={post.id} className="py-4 first:pt-4 last:pb-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-slate-500">
                            {post.channel} · {post.productName} · {post.bestTimeToPost}
                          </p>
                          <p className="text-sm font-semibold text-slate-900 mt-1">{post.hook}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                post.id,
                                `${post.hook}\n\n${post.caption}\n\n${post.callToAction}\n\n${post.hashtags.join(' ')}`
                              )
                            }
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                            aria-label="Copy saved post"
                          >
                            {copiedId === post.id ? (
                              <Check className="w-4 h-4 text-emerald-700" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePost(post.id)}
                            className="p-1.5 text-slate-500 hover:text-red-700 rounded-lg cursor-pointer"
                            aria-label="Delete saved post"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">{post.caption}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Offers & Bundles Lab */
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateOffers}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-end gap-4"
          >
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Focus Product (optional)
              </label>
              <select
                value={offerFocusId}
                onChange={(e) => setOfferFocusId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">All catalog items (cross-sell bundles)</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (${p.price.toFixed(2)})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-[1.5]">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Promotional Goal
              </label>
              <input
                type="text"
                value={offerGoal}
                onChange={(e) => setOfferGoal(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={generatingOffers}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Tag className="w-4 h-4" />
              {generatingOffers ? 'Designing Offers...' : 'Generate 3 Margin-Safe Offers'}
            </button>
          </form>

          {offerError && (
            <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{offerError}</span>
            </div>
          )}

          {generatedOffers.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Fresh AI Offer Recommendations
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {generatedOffers.map((offer, idx) => {
                  const fullOffer: PromoOfferIdea = { ...offer, id: `offer-gen-${idx}-${Date.now()}` };
                  return (
                    <div
                      key={`${offer.promoCode}-${idx}`}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-emerald-700 font-medium">
                          {offer.discountType} · Code: <span className="font-mono">{offer.promoCode}</span>
                        </p>
                        <h4 className="font-display text-lg font-semibold text-slate-900 mt-1">
                          {offer.title}
                        </h4>
                        <p className="text-sm font-medium text-slate-800 mt-2">{offer.headline}</p>
                        <p className="text-sm text-slate-600 mt-2 leading-relaxed">{offer.mechanics}</p>
                        <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-500 space-y-1">
                          <p>
                            <span className="font-medium text-slate-700">Audience:</span> {offer.targetSegment}
                          </p>
                          <p>
                            <span className="font-medium text-slate-700">Margin Guard:</span>{' '}
                            {offer.marginProtectionTip}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => onSaveOffer(fullOffer)}
                          className="flex-1 py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Save Offer
                        </button>
                        <button
                          type="button"
                          onClick={() => onCreateCampaignFromOffer(fullOffer)}
                          className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Launch Campaign
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Saved Promotional Offers */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 pb-4 border-b border-slate-200">
              Saved Promotional Offers ({savedOffers.length})
            </h3>
            {savedOffers.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 text-center">
                No saved promotional offers yet. Generate offers above to save them here.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
                {savedOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-xs text-slate-500">
                          {offer.discountType} · Code: <span className="font-mono text-slate-800">{offer.promoCode}</span>
                        </p>
                        <button
                          type="button"
                          onClick={() => onDeleteOffer(offer.id)}
                          aria-label={`Delete ${offer.title}`}
                          className="text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <h4 className="font-display text-base font-semibold text-slate-900 mt-1">
                        {offer.headline}
                      </h4>
                      <p className="text-sm text-slate-600 mt-2">{offer.mechanics}</p>
                      <p className="text-xs text-slate-500 mt-2">
                        Target: {offer.targetSegment} · {offer.marginProtectionTip}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(offer.id, `${offer.headline}\n${offer.mechanics}\nUse code: ${offer.promoCode}`)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                      >
                        {copiedId === offer.id ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedId === offer.id ? 'Copied' : 'Copy Offer Text'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCreateCampaignFromOffer(offer)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
                      >
                        <Megaphone className="w-3.5 h-3.5" />
                        Turn into Campaign
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
