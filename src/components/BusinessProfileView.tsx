import React, { useState } from 'react';
import { Check, RotateCcw, Store } from 'lucide-react';
import type { BrandTone, BusinessCategory, BusinessProfile } from '../types/marketing';
import { HERO_BANNER_IMAGE } from '../data/sampleBusiness';

interface BusinessProfileViewProps {
  profile: BusinessProfile;
  ownerName: string;
  ownerEmail: string;
  productCount: number;
  activeCampaignCount: number;
  onSaveProfile: (updated: BusinessProfile) => void;
  onResetSample: () => void;
}

const CATEGORIES: BusinessCategory[] = [
  'Bakery & Café',
  'Restaurant & Bistro',
  'Retail & Boutique',
  'Home-Based Craft',
  'Salon & Wellness',
  'Local Service',
];

const TONES: BrandTone[] = [
  'Warm & Neighborly',
  'Crisp & Modern',
  'Playful & Bold',
  'Craft & Heritage',
  'Value-Focused',
];

const BUDGET_OPTIONS = [
  'Under $150 / mo',
  '$150 – $300 / mo',
  '$300 – $600 / mo',
  '$600 – $1,200 / mo',
];

export const BusinessProfileView: React.FC<BusinessProfileViewProps> = ({
  profile,
  ownerName,
  ownerEmail,
  productCount,
  activeCampaignCount,
  onSaveProfile,
  onResetSample,
}) => {
  const [form, setForm] = useState<BusinessProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  // Sync if workspace is reset
  React.useEffect(() => {
    setForm(profile);
  }, [profile]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSaveProfile(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  return (
    <div className="space-y-6">
      {/* Business Header Summary */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[200px] bg-slate-100">
            {!bannerError && (form.heroImageUrl || HERO_BANNER_IMAGE) ? (
              <img
                src={form.heroImageUrl || HERO_BANNER_IMAGE}
                alt={form.businessName}
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-500">
                <Store className="w-8 h-8 text-emerald-700 mb-2" />
                <span className="text-sm font-medium text-slate-700">{form.businessName}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {form.category} · {form.location} · Owner: {ownerName} ({ownerEmail})
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-1.5">
                {form.businessName}
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {form.tagline}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Brand Voice</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{form.brandTone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Catalog Items</p>
                <p className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                  {productCount} items
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Active Campaigns</p>
                <p className="text-sm font-semibold text-emerald-700 font-mono tabular-nums mt-0.5">
                  {activeCampaignCount} running
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Editable Business Profile Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Brand Identity &amp; Marketing Goals
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Every AI caption, promo offer, and campaign plan automatically grounds itself in these details.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Sample Bakery Data
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Business Name</label>
            <input
              type="text"
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Business Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as BusinessCategory })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">City / State</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Neighborhood / District</label>
            <input
              type="text"
              value={form.neighborhood}
              onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
              placeholder="e.g. Hawthorne & Sunnyside"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Brand Voice &amp; Tone</label>
            <select
              value={form.brandTone}
              onChange={(e) => setForm({ ...form, brandTone: e.target.value as BrandTone })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Monthly Marketing Budget</label>
            <select
              value={form.monthlyBudget}
              onChange={(e) => setForm({ ...form, monthlyBudget: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {BUDGET_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Short Tagline / Value Proposition
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              90-Day Primary Marketing Goal
            </label>
            <textarea
              rows={2}
              value={form.primaryGoal}
              onChange={(e) => setForm({ ...form, primaryGoal: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Social Handle or Website</label>
            <input
              type="text"
              value={form.websiteOrHandle}
              onChange={(e) => setForm({ ...form, websiteOrHandle: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
          <div className="text-sm text-emerald-700 font-medium flex items-center gap-1.5">
            {savedNotice && (
              <>
                <Check className="w-4 h-4" />
                <span>Business profile saved to workspace</span>
              </>
            )}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Save Profile Changes
          </button>
        </div>
      </form>
    </div>
  );
};
