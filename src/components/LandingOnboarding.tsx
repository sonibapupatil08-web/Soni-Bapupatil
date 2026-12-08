import React, { useState } from 'react';
import { ArrowRight, Store, CheckCircle2, BarChart3, Sparkles, Megaphone } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/sampleBusiness';

interface LandingOnboardingProps {
  onEnterDemo: () => void;
  onRegister: (params: {
    ownerName: string;
    email: string;
    password: string;
    businessName: string;
    location: string;
    seedSample: boolean;
  }) => Promise<void>;
  onSignIn: (email: string, password: string) => Promise<void>;
}

export const LandingOnboarding: React.FC<LandingOnboardingProps> = ({
  onEnterDemo,
  onRegister,
  onSignIn,
}) => {
  const [authMode, setAuthMode] = useState<'register' | 'signin'>('register');
  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [location, setLocation] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [seedSample, setSeedSample] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (authMode === 'register') {
        if (!ownerName.trim() || !businessName.trim() || !email.trim() || password.length < 6) {
          throw new Error('Please fill in your name, business name, email, and a password of at least 6 characters.');
        }
        await onRegister({
          ownerName,
          email,
          password,
          businessName,
          location: location || 'Local Area',
          seedSample,
        });
      } else {
        if (!email.trim() || !password) {
          throw new Error('Please enter both your email and password.');
        }
        await onSignIn(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones */}
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            MarketMate AI
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#workflow" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#capabilities" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#account-form" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Get Started
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onEnterDemo}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Sample Workspace
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Copy & Quick Start */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div>
                <p className="text-sm font-medium text-emerald-700 mb-3">
                  Built for cafés, local shops, restaurants &amp; independent makers
                </p>
                <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-xl [text-wrap:balance]">
                  Agency-grade local marketing without the agency retainer
                </h1>
                <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                  Turn your actual product catalog and neighborhood voice into ready-to-post social captions, margin-safe offers, targeted buyer personas, and weekly campaign plans in minutes.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onEnterDemo}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Explore The Daily Knead Demo
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#account-form"
                    className="inline-flex items-center px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Register Your Business
                  </a>
                </div>
              </div>

              {/* Hero Image Card */}
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-200 aspect-video">
                {!heroImgFailed ? (
                  <img
                    src={HERO_BANNER_IMAGE}
                    alt="Sunlit local artisan bakery and coffee counter using MarketMate AI"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-6">
                    <Store className="w-8 h-8 mb-2 text-emerald-700" />
                    <span className="text-sm font-medium text-slate-700">The Daily Knead — Portland, OR</span>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-5">
                  <p className="text-xs text-slate-200">
                    Sample Workspace · The Daily Knead · Hawthorne &amp; Sunnyside, Portland
                  </p>
                  <p className="text-sm font-medium text-white mt-0.5">
                    4 active &amp; planned campaigns · $3,555 tracked revenue this month
                  </p>
                </div>
              </div>
            </div>

            {/* Right Account Registration / Sign In Card */}
            <div id="account-form" className="lg:col-span-6 flex">
              <div className="w-full bg-white border border-slate-200 rounded-xl p-6 lg:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-slate-900">
                        {authMode === 'register' ? 'Create Your Business Workspace' : 'Sign In to MarketMate AI'}
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        {authMode === 'register'
                          ? 'Set up your shop profile and start generating local campaigns.'
                          : 'Access your saved products, campaigns, and analytics.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register');
                          setError(null);
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          authMode === 'register'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Register
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('signin');
                          setError(null);
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          authMode === 'signin'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Sign In
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    {error && (
                      <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800">
                        {error}
                      </div>
                    )}

                    {authMode === 'register' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">
                            Owner Name
                          </label>
                          <input
                            type="text"
                            value={ownerName}
                            onChange={(e) => setOwnerName(e.target.value)}
                            placeholder="e.g. Maya Patel"
                            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">
                            Business Name
                          </label>
                          <input
                            type="text"
                            value={businessName}
                            onChange={(e) => setBusinessName(e.target.value)}
                            placeholder="e.g. Cedar Street Roasters"
                            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                          />
                        </div>
                      </div>
                    )}

                    {authMode === 'register' && (
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          City / Neighborhood
                        </label>
                        <input
                          type="text"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="e.g. Austin, TX — South Congress"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Work Email
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@yourshop.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Password
                      </label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={authMode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                      />
                    </div>

                    {authMode === 'register' && (
                      <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={seedSample}
                          onChange={(e) => setSeedSample(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                        />
                        <span className="text-sm text-slate-600">
                          Pre-populate with sample catalog items, campaigns &amp; analytics so I can test dashboards right away.
                        </span>
                      </label>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                    >
                      {submitting
                        ? 'Setting up workspace...'
                        : authMode === 'register'
                        ? 'Create Account & Launch Workspace'
                        : 'Sign In to Workspace'}
                    </button>
                  </form>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between gap-4 text-xs text-slate-500">
                  <span>All data persists in your browser workspace</span>
                  <button
                    type="button"
                    onClick={onEnterDemo}
                    className="font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
                  >
                    Skip &amp; Try Demo →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mechanism-to-Outcome Strip */}
        <section id="workflow" className="border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-12">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                From your counter menu to measurable neighborhood growth
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Designed around what small-business owners actually have time for—no complicated ad managers or agency jargon.
              </p>
            </div>

            <div id="capabilities" className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50">
                <Store className="w-5 h-5 text-emerald-700 mb-3" />
                <h3 className="text-base font-semibold text-slate-900">01. Grounded Catalog</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Add your products, pricing, and brand tone once so every AI post reflects real items and margins.
                </p>
              </div>
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50">
                <Sparkles className="w-5 h-5 text-emerald-700 mb-3" />
                <h3 className="text-base font-semibold text-slate-900">02. Copy &amp; Offer Studio</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Generate channel-specific captions, shot briefs, and off-peak bundle discounts in one click.
                </p>
              </div>
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50">
                <Megaphone className="w-5 h-5 text-emerald-700 mb-3" />
                <h3 className="text-base font-semibold text-slate-900">03. Buyer Personas &amp; Plans</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Map local customer groups and turn them into scheduled multi-week neighborhood campaigns.
                </p>
              </div>
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50">
                <BarChart3 className="w-5 h-5 text-emerald-700 mb-3" />
                <h3 className="text-base font-semibold text-slate-900">04. ROI &amp; AI Coaching</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Track impressions, clicks, and conversions, then get data-backed next moves from Gemini AI.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-6 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                Zero ad-agency retainer
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                Channel-specific formatting for Instagram, Google Business, Email &amp; WhatsApp
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                Live Gemini AI orchestration
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
