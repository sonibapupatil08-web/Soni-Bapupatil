import React, { useMemo, useState } from 'react';
import {
  Users,
  Sparkles,
  Plus,
  Calendar,
  Trash2,
  Megaphone,
  AlertCircle,
  X,
} from 'lucide-react';
import type {
  BusinessProfile,
  CampaignStatus,
  CustomerSegment,
  MarketingCampaign,
  MarketingChannel,
  ProductItem,
} from '../types/marketing';
import { generateCampaignPlan, generateCustomerSegments } from '../utils/aiClient';

interface CampaignsSegmentsViewProps {
  profile: BusinessProfile;
  products: ProductItem[];
  segments: CustomerSegment[];
  campaigns: MarketingCampaign[];
  preselectedProductId?: string | null;
  onReplaceSegments: (segments: CustomerSegment[]) => void;
  onAddCampaign: (campaign: MarketingCampaign) => void;
  onUpdateCampaignStatus: (id: string, status: CampaignStatus) => void;
  onDeleteCampaign: (id: string) => void;
}

const CHANNELS: MarketingChannel[] = [
  'Instagram',
  'Facebook Local',
  'Google Business',
  'Email Newsletter',
  'WhatsApp Broadcast',
];

const STATUS_FILTERS: Array<'All' | CampaignStatus> = [
  'All',
  'Active',
  'Scheduled',
  'Completed',
  'Draft',
];

export const CampaignsSegmentsView: React.FC<CampaignsSegmentsViewProps> = ({
  profile,
  products,
  segments,
  campaigns,
  preselectedProductId,
  onReplaceSegments,
  onAddCampaign,
  onUpdateCampaignStatus,
  onDeleteCampaign,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | CampaignStatus>('All');
  const [loadingSegments, setLoadingSegments] = useState(false);
  const [segmentError, setSegmentError] = useState<string | null>(null);

  // AI campaign planner state
  const [aiProductId, setAiProductId] = useState(preselectedProductId || products[0]?.id || '');
  const [aiSegmentId, setAiSegmentId] = useState(segments[0]?.id || '');
  const [aiBudget, setAiBudget] = useState('100');
  const [aiDays, setAiDays] = useState('14');
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  // Manual modal
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualObjective, setManualObjective] = useState('');
  const [manualChannel, setManualChannel] = useState<MarketingChannel>('Instagram');
  const [manualBudget, setManualBudget] = useState('80');
  const [manualHook, setManualHook] = useState('');
  const [manualSchedule, setManualSchedule] = useState('');

  React.useEffect(() => {
    if (preselectedProductId) {
      setAiProductId(preselectedProductId);
    }
  }, [preselectedProductId]);

  const filteredCampaigns = useMemo(() => {
    if (statusFilter === 'All') return campaigns;
    return campaigns.filter((c) => c.status === statusFilter);
  }, [campaigns, statusFilter]);

  async function handleRefreshSegments() {
    setSegmentError(null);
    setLoadingSegments(true);
    try {
      const res = await generateCustomerSegments({ profile, products });
      const mapped: CustomerSegment[] = (res.segments || []).map((s, idx) => ({
        ...s,
        id: `seg-ai-${Date.now()}-${idx}`,
        isAiGenerated: true,
      }));
      if (mapped.length > 0) {
        onReplaceSegments(mapped);
        setAiSegmentId(mapped[0].id);
      }
    } catch (err) {
      setSegmentError(err instanceof Error ? err.message : 'Unable to generate customer segments.');
    } finally {
      setLoadingSegments(false);
    }
  }

  async function handleGenerateAiCampaign(e: React.FormEvent) {
    e.preventDefault();
    const product = products.find((p) => p.id === aiProductId) || products[0];
    if (!product) {
      setPlanError('Add at least one product in your catalog to plan a campaign.');
      return;
    }
    const segment = segments.find((s) => s.id === aiSegmentId);
    const budgetNum = Math.max(10, Number(aiBudget) || 75);
    const daysNum = Math.max(7, Number(aiDays) || 14);

    setPlanError(null);
    setGeneratingPlan(true);
    try {
      const plan = await generateCampaignPlan({
        profile,
        product,
        segment,
        budget: budgetNum,
        durationDays: daysNum,
      });

      const start = new Date();
      const end = new Date(Date.now() + daysNum * 86400000);
      const safeChannel = CHANNELS.includes(plan.channel) ? plan.channel : 'Instagram';

      onAddCampaign({
        id: `camp-${Date.now()}`,
        title: plan.title,
        objective: plan.objective,
        channel: safeChannel,
        productId: product.id,
        segmentId: segment?.id,
        status: 'Scheduled',
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        budget: budgetNum,
        promoHook: plan.promoHook,
        scheduleSummary: plan.scheduleSummary,
        impressions: 0,
        clicks: 0,
        engagements: 0,
        conversions: 0,
        revenueGenerated: 0,
      });
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Failed to generate campaign plan.');
    } finally {
      setGeneratingPlan(false);
    }
  }

  function handleCreateManualCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const start = new Date();
    const end = new Date(Date.now() + 14 * 86400000);
    onAddCampaign({
      id: `camp-${Date.now()}`,
      title: manualTitle.trim(),
      objective: manualObjective.trim() || 'Drive local customer visits',
      channel: manualChannel,
      status: 'Draft',
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      budget: Math.max(0, Number(manualBudget) || 0),
      promoHook: manualHook.trim() || 'Limited-time neighborhood special',
      scheduleSummary: manualSchedule.trim() || '2 posts per week + weekend reminder',
      impressions: 0,
      clicks: 0,
      engagements: 0,
      conversions: 0,
      revenueGenerated: 0,
    });
    setManualModalOpen(false);
    setManualTitle('');
    setManualObjective('');
    setManualHook('');
    setManualSchedule('');
  }

  return (
    <div className="space-y-8">
      {/* Section 1: Customer Segmentation */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Customer Segments &amp; Local Personas
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              High-potential buyer groups derived from your offerings and neighborhood profile.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefreshSegments}
            disabled={loadingSegments}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Users className="w-4 h-4" />
            {loadingSegments ? 'Analyzing Segments...' : 'Identify Segments with AI'}
          </button>
        </div>

        {segmentError && (
          <div className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{segmentError}</span>
          </div>
        )}

        {segments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Users className="w-8 h-8 text-slate-400 mx-auto mb-2.5" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              No customer segments mapped yet
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Click &ldquo;Identify Segments with AI&rdquo; to build tailored local buyer personas from your catalog.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {segments.map((seg) => (
              <div
                key={seg.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        Ages {seg.ageRange} · {seg.preferredChannels.join(' / ')}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                        {seg.name}
                      </h3>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-emerald-700 shrink-0">
                      {seg.estimatedSharePct}%
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 text-sm text-slate-600">
                    <p>
                      <span className="font-medium text-slate-800">Habits:</span> {seg.habits}
                    </p>
                    <p>
                      <span className="font-medium text-slate-800">Friction:</span> {seg.painPoints}
                    </p>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-200">
                  <p className="text-xs font-medium text-slate-500">Recommended Hook</p>
                  <p className="text-sm font-medium text-slate-900 mt-0.5">{seg.recommendedOffer}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: AI Campaign Planner Generator */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              AI Campaign Schedule Generator
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Pair a product and customer persona to generate a structured multi-week campaign plan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setManualModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Blank Campaign
          </button>
        </div>

        <form onSubmit={handleGenerateAiCampaign} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Product / Service</label>
            <select
              value={aiProductId}
              onChange={(e) => setAiProductId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {products.length === 0 ? (
                <option value="">Add a product first</option>
              ) : (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Target Segment</label>
            <select
              value={aiSegmentId}
              onChange={(e) => setAiSegmentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">General local audience</option>
              {segments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Budget ($)</label>
            <input
              type="number"
              min="10"
              value={aiBudget}
              onChange={(e) => setAiBudget(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Days</label>
            <input
              type="number"
              min="7"
              max="60"
              value={aiDays}
              onChange={(e) => setAiDays(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={generatingPlan || products.length === 0}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {generatingPlan ? 'Planning...' : 'Generate Plan'}
            </button>
          </div>
        </form>

        {planError && (
          <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{planError}</span>
          </div>
        )}
      </section>

      {/* Section 3: Campaign Tracker */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Campaign Schedule &amp; Tracker ({filteredCampaigns.length})
          </h2>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredCampaigns.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Megaphone className="w-8 h-8 text-slate-400 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-700">No campaigns in this status view</p>
            <p className="text-xs text-slate-500 mt-1">
              Use the generator above to schedule a new campaign or switch filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredCampaigns.map((camp) => (
              <article
                key={camp.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {camp.channel} · Budget{' '}
                        <span className="font-mono tabular-nums">${camp.budget}</span> ·{' '}
                        <span className="font-mono tabular-nums">
                          {camp.startDate} to {camp.endDate}
                        </span>
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                        {camp.title}
                      </h3>
                    </div>

                    <select
                      value={camp.status}
                      onChange={(e) =>
                        onUpdateCampaignStatus(camp.id, e.target.value as CampaignStatus)
                      }
                      aria-label={`Status for ${camp.title}`}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer focus:outline-none ${
                        camp.status === 'Active'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : camp.status === 'Scheduled'
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : camp.status === 'Completed'
                          ? 'bg-slate-100 border-slate-200 text-slate-700'
                          : 'bg-white border-slate-300 text-slate-600'
                      }`}
                    >
                      <option value="Active">Active</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Completed">Completed</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>

                  <p className="text-sm text-slate-600 mt-2.5">{camp.objective}</p>

                  <div className="mt-3 pt-3 border-t border-slate-200 space-y-1.5 text-xs text-slate-600">
                    <p>
                      <span className="font-medium text-slate-800">Offer Hook:</span> {camp.promoHook}
                    </p>
                    <p className="flex items-start gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{camp.scheduleSummary}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-4 text-slate-600 font-mono tabular-nums">
                    <span>{camp.impressions.toLocaleString()} impr</span>
                    <span>{camp.clicks.toLocaleString()} clicks</span>
                    <span>{camp.conversions} conv</span>
                    <span className="font-semibold text-slate-900">
                      ${camp.revenueGenerated.toLocaleString()} rev
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteCampaign(camp.id)}
                    aria-label={`Delete ${camp.title}`}
                    className="p-1.5 text-slate-400 hover:text-red-700 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Manual Campaign Modal */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Create Custom Campaign
              </h3>
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManualCampaign} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Campaign Title
                </label>
                <input
                  type="text"
                  required
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g. Rainy Day Espresso & Scone Special"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Channel</label>
                  <select
                    value={manualChannel}
                    onChange={(e) => setManualChannel(e.target.value as MarketingChannel)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {CHANNELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Budget ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={manualBudget}
                    onChange={(e) => setManualBudget(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Objective</label>
                <input
                  type="text"
                  value={manualObjective}
                  onChange={(e) => setManualObjective(e.target.value)}
                  placeholder="What measurable outcome do you want?"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Promotional Hook</label>
                <input
                  type="text"
                  value={manualHook}
                  onChange={(e) => setManualHook(e.target.value)}
                  placeholder="e.g. Free drip upgrade before 10 AM"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Posting Schedule</label>
                <input
                  type="text"
                  value={manualSchedule}
                  onChange={(e) => setManualSchedule(e.target.value)}
                  placeholder="e.g. Tue/Thu morning stories + Friday reminder"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setManualModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Save Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
