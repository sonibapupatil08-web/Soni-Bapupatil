/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  Store,
  Package,
  Sparkles,
  Megaphone,
  BarChart3,
  LogOut,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import type {
  BusinessProfile,
  CampaignStatus,
  CustomerSegment,
  MarketingCampaign,
  OptimizationInsight,
  ProductItem,
  PromoOfferIdea,
  SavedContentPost,
  UserAccount,
  WorkspaceData,
} from './types/marketing';
import {
  enterDemoWorkspace,
  getActiveSessionUser,
  loadOrInitializeWorkspace,
  registerBusinessAccount,
  resetWorkspaceToSample,
  saveWorkspace,
  setActiveSessionUser,
  signInBusinessAccount,
} from './utils/storage';
import { LandingOnboarding } from './components/LandingOnboarding';
import { BusinessProfileView } from './components/BusinessProfileView';
import { ProductCatalogView } from './components/ProductCatalogView';
import { ContentOfferStudioView } from './components/ContentOfferStudioView';
import { CampaignsSegmentsView } from './components/CampaignsSegmentsView';
import { AnalyticsInsightsView } from './components/AnalyticsInsightsView';

type DashboardTab = 'analytics' | 'studio' | 'campaigns' | 'catalog' | 'profile';

const NAV_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  icon: typeof BarChart3;
  breadcrumb: string;
}> = [
  { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3, breadcrumb: 'Performance & AI Insights' },
  { id: 'studio', label: 'AI Content & Offers', icon: Sparkles, breadcrumb: 'AI Content & Offer Studio' },
  { id: 'campaigns', label: 'Campaigns & Segments', icon: Megaphone, breadcrumb: 'Campaign Planner & Personas' },
  { id: 'catalog', label: 'Product Catalog', icon: Package, breadcrumb: 'Products & Services' },
  { id: 'profile', label: 'Business Profile', icon: Store, breadcrumb: 'Business Profile & Brand Voice' },
];

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(() => getActiveSessionUser());
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(() => {
    const active = getActiveSessionUser();
    return active ? loadOrInitializeWorkspace(active.id) : null;
  });
  const [activeTab, setActiveTab] = useState<DashboardTab>('analytics');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [preselectedProductId, setPreselectedProductId] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user && workspace) {
      saveWorkspace(user.id, workspace);
    }
  }, [user, workspace]);

  function showToast(msg: string) {
    setBannerMessage(msg);
    setTimeout(() => setBannerMessage(null), 3000);
  }

  function handleEnterDemo() {
    const demoUser = enterDemoWorkspace();
    const ws = loadOrInitializeWorkspace(demoUser.id);
    setUser(demoUser);
    setWorkspace(ws);
    setActiveTab('analytics');
  }

  async function handleRegister(params: {
    ownerName: string;
    email: string;
    password: string;
    businessName: string;
    location: string;
    seedSample: boolean;
  }) {
    const newUser = await registerBusinessAccount(params);
    const ws = loadOrInitializeWorkspace(newUser.id);
    setUser(newUser);
    setWorkspace(ws);
    setActiveTab(params.seedSample ? 'analytics' : 'profile');
  }

  async function handleSignIn(email: string, password: string) {
    const found = await signInBusinessAccount(email, password);
    const ws = loadOrInitializeWorkspace(found.id);
    setUser(found);
    setWorkspace(ws);
    setActiveTab('analytics');
  }

  function handleSignOut() {
    setActiveSessionUser(null);
    setUser(null);
    setWorkspace(null);
    setMobileNavOpen(false);
  }

  if (!user || !workspace) {
    return (
      <LandingOnboarding
        onEnterDemo={handleEnterDemo}
        onRegister={handleRegister}
        onSignIn={handleSignIn}
      />
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const activeCampaignCount = workspace.campaigns.filter((c) => c.status === 'Active').length;

  function updateWorkspace(updater: (prev: WorkspaceData) => WorkspaceData) {
    setWorkspace((prev) => (prev ? updater(prev) : prev));
  }

  function handleSaveProfile(updated: BusinessProfile) {
    updateWorkspace((prev) => ({ ...prev, profile: updated }));
    showToast('Business profile updated.');
  }

  function handleResetSample() {
    if (!user) return;
    const reset = resetWorkspaceToSample(user.id);
    setWorkspace(reset);
    showToast('Restored sample business data (The Daily Knead).');
  }

  function handleAddProduct(item: Omit<ProductItem, 'id'>) {
    const created: ProductItem = { ...item, id: `prod-${Date.now()}` };
    updateWorkspace((prev) => ({ ...prev, products: [created, ...prev.products] }));
    showToast(`Added "${created.name}" to catalog.`);
  }

  function handleUpdateProduct(updated: ProductItem) {
    updateWorkspace((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === updated.id ? updated : p)),
    }));
    showToast(`Updated "${updated.name}".`);
  }

  function handleDeleteProduct(id: string) {
    updateWorkspace((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  }

  function handleSavePost(post: SavedContentPost) {
    updateWorkspace((prev) => ({ ...prev, savedPosts: [post, ...prev.savedPosts] }));
    showToast('Saved post to your Copy Library.');
  }

  function handleDeletePost(id: string) {
    updateWorkspace((prev) => ({
      ...prev,
      savedPosts: prev.savedPosts.filter((p) => p.id !== id),
    }));
  }

  function handleSaveOffer(offer: PromoOfferIdea) {
    updateWorkspace((prev) => ({ ...prev, savedOffers: [offer, ...prev.savedOffers] }));
    showToast(`Saved offer "${offer.title}".`);
  }

  function handleDeleteOffer(id: string) {
    updateWorkspace((prev) => ({
      ...prev,
      savedOffers: prev.savedOffers.filter((o) => o.id !== id),
    }));
  }

  function handleCreateCampaignFromOffer(offer: PromoOfferIdea) {
    const start = new Date();
    const end = new Date(Date.now() + 14 * 86400000);
    const created: MarketingCampaign = {
      id: `camp-${Date.now()}`,
      title: offer.title,
      objective: `Promote ${offer.headline} to ${offer.targetSegment}`,
      channel: 'Instagram',
      status: 'Scheduled',
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      budget: 85,
      promoHook: `${offer.headline} (Code: ${offer.promoCode})`,
      scheduleSummary: offer.mechanics,
      impressions: 0,
      clicks: 0,
      engagements: 0,
      conversions: 0,
      revenueGenerated: 0,
    };
    updateWorkspace((prev) => ({ ...prev, campaigns: [created, ...prev.campaigns] }));
    setActiveTab('campaigns');
    showToast(`Created campaign "${created.title}".`);
  }

  function handleReplaceSegments(segments: CustomerSegment[]) {
    updateWorkspace((prev) => ({ ...prev, segments }));
    showToast('Customer segments updated from your business profile.');
  }

  function handleAddCampaign(campaign: MarketingCampaign) {
    updateWorkspace((prev) => ({ ...prev, campaigns: [campaign, ...prev.campaigns] }));
    showToast(`Added campaign "${campaign.title}".`);
  }

  function handleUpdateCampaignStatus(id: string, status: CampaignStatus) {
    updateWorkspace((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => (c.id === id ? { ...c, status } : c)),
    }));
  }

  function handleDeleteCampaign(id: string) {
    updateWorkspace((prev) => ({
      ...prev,
      campaigns: prev.campaigns.filter((c) => c.id !== id),
    }));
  }

  function handleUpdateCampaignMetrics(
    id: string,
    metrics: Pick<
      MarketingCampaign,
      'impressions' | 'clicks' | 'engagements' | 'conversions' | 'revenueGenerated'
    >
  ) {
    updateWorkspace((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => (c.id === id ? { ...c, ...metrics } : c)),
    }));
    showToast('Campaign performance metrics updated.');
  }

  function handleLaunchInsightCampaign(insight: OptimizationInsight) {
    const start = new Date();
    const end = new Date(Date.now() + 14 * 86400000);
    const created: MarketingCampaign = {
      id: `camp-${Date.now()}`,
      title: insight.suggestedCampaignTitle,
      objective: insight.expectedImpact,
      channel: insight.suggestedChannel,
      status: 'Scheduled',
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      budget: 90,
      promoHook: insight.recommendedAction,
      scheduleSummary: `Follow-up to "${insight.focusArea}" · 2-week optimization sprint`,
      impressions: 0,
      clicks: 0,
      engagements: 0,
      conversions: 0,
      revenueGenerated: 0,
    };
    updateWorkspace((prev) => ({ ...prev, campaigns: [created, ...prev.campaigns] }));
    setActiveTab('campaigns');
    showToast(`Created follow-up campaign "${created.title}".`);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar (256px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-slate-200 flex items-center justify-between">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              MarketMate AI
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-5 py-4 border-b border-slate-200">
            <p className="text-xs text-slate-500 truncate">{workspace.profile.category}</p>
            <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
              {workspace.profile.businessName}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">{workspace.profile.location}</p>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs text-slate-500">
            <p className="font-medium text-slate-800 truncate">{user.ownerName}</p>
            <p className="truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Switch Account / Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                {workspace.profile.businessName} / {currentNav.label}
              </p>
              <h1 className="font-display text-lg font-semibold text-slate-900 truncate">
                {currentNav.breadcrumb}
              </h1>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New AI Post
            </button>
          </div>
        </header>

        {/* Action Feedback Banner */}
        {bannerMessage && (
          <div className="mx-6 mt-4 px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-900 font-medium">
            {bannerMessage}
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'analytics' && (
            <AnalyticsInsightsView
              profile={workspace.profile}
              products={workspace.products}
              campaigns={workspace.campaigns}
              dailyMetrics={workspace.dailyMetrics}
              insights={workspace.insights}
              onSaveInsights={(insights) => updateWorkspace((prev) => ({ ...prev, insights }))}
              onUpdateCampaignMetrics={handleUpdateCampaignMetrics}
              onLaunchInsightCampaign={handleLaunchInsightCampaign}
            />
          )}

          {activeTab === 'studio' && (
            <ContentOfferStudioView
              profile={workspace.profile}
              products={workspace.products}
              savedPosts={workspace.savedPosts}
              savedOffers={workspace.savedOffers}
              preselectedProductId={preselectedProductId}
              onSavePost={handleSavePost}
              onDeletePost={handleDeletePost}
              onSaveOffer={handleSaveOffer}
              onDeleteOffer={handleDeleteOffer}
              onCreateCampaignFromOffer={handleCreateCampaignFromOffer}
            />
          )}

          {activeTab === 'campaigns' && (
            <CampaignsSegmentsView
              profile={workspace.profile}
              products={workspace.products}
              segments={workspace.segments}
              campaigns={workspace.campaigns}
              preselectedProductId={preselectedProductId}
              onReplaceSegments={handleReplaceSegments}
              onAddCampaign={handleAddCampaign}
              onUpdateCampaignStatus={handleUpdateCampaignStatus}
              onDeleteCampaign={handleDeleteCampaign}
            />
          )}

          {activeTab === 'catalog' && (
            <ProductCatalogView
              products={workspace.products}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onJumpToStudio={(pid) => {
                setPreselectedProductId(pid);
                setActiveTab('studio');
              }}
              onJumpToCampaign={(pid) => {
                setPreselectedProductId(pid);
                setActiveTab('campaigns');
              }}
            />
          )}

          {activeTab === 'profile' && (
            <BusinessProfileView
              profile={workspace.profile}
              ownerName={user.ownerName}
              ownerEmail={user.email}
              productCount={workspace.products.length}
              activeCampaignCount={activeCampaignCount}
              onSaveProfile={handleSaveProfile}
              onResetSample={handleResetSample}
            />
          )}
        </main>
      </div>
    </div>
  );
}
