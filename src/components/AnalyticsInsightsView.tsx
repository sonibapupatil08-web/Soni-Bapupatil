import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Sparkles,
  ArrowUpRight,
  AlertCircle,
  Pencil,
  X,
  BarChart3,
} from 'lucide-react';
import type {
  BusinessProfile,
  DailyMetricPoint,
  MarketingCampaign,
  OptimizationInsight,
  ProductItem,
} from '../types/marketing';
import { generateOptimizationInsights } from '../utils/aiClient';

interface AnalyticsInsightsViewProps {
  profile: BusinessProfile;
  products: ProductItem[];
  campaigns: MarketingCampaign[];
  dailyMetrics: DailyMetricPoint[];
  insights: OptimizationInsight[];
  onSaveInsights: (insights: OptimizationInsight[]) => void;
  onUpdateCampaignMetrics: (
    id: string,
    metrics: Pick<
      MarketingCampaign,
      'impressions' | 'clicks' | 'engagements' | 'conversions' | 'revenueGenerated'
    >
  ) => void;
  onLaunchInsightCampaign: (insight: OptimizationInsight) => void;
}

type ChartMetricKey = 'impressions' | 'clicks' | 'conversions';

export const AnalyticsInsightsView: React.FC<AnalyticsInsightsViewProps> = ({
  profile,
  products,
  campaigns,
  dailyMetrics,
  insights,
  onSaveInsights,
  onUpdateCampaignMetrics,
  onLaunchInsightCampaign,
}) => {
  const [chartMetric, setChartMetric] = useState<ChartMetricKey>('impressions');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Metrics editor modal
  const [editingCampaign, setEditingCampaign] = useState<MarketingCampaign | null>(null);
  const [editImpr, setEditImpr] = useState('0');
  const [editClicks, setEditClicks] = useState('0');
  const [editEng, setEditEng] = useState('0');
  const [editConv, setEditConv] = useState('0');
  const [editRev, setEditRev] = useState('0');

  const totals = useMemo(() => {
    const impressions = campaigns.reduce((acc, c) => acc + c.impressions, 0);
    const clicks = campaigns.reduce((acc, c) => acc + c.clicks, 0);
    const engagements = campaigns.reduce((acc, c) => acc + c.engagements, 0);
    const conversions = campaigns.reduce((acc, c) => acc + c.conversions, 0);
    const spend = campaigns.reduce((acc, c) => acc + c.budget, 0);
    const revenue = campaigns.reduce((acc, c) => acc + c.revenueGenerated, 0);
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
    const engagementRate = impressions > 0 ? (engagements / impressions) * 100 : 0;
    const roi = spend > 0 ? ((revenue - spend) / spend) * 100 : 0;

    return { impressions, clicks, engagements, conversions, spend, revenue, ctr, engagementRate, roi };
  }, [campaigns]);

  const channelBreakdown = useMemo(() => {
    const map = new Map<string, { channel: string; revenue: number; conversions: number; impressions: number }>();
    for (const c of campaigns) {
      const existing = map.get(c.channel) || {
        channel: c.channel,
        revenue: 0,
        conversions: 0,
        impressions: 0,
      };
      existing.revenue += c.revenueGenerated;
      existing.conversions += c.conversions;
      existing.impressions += c.impressions;
      map.set(c.channel, existing);
    }
    const list = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
    const maxRev = Math.max(1, ...list.map((i) => i.revenue));
    return list.map((item) => ({ ...item, pct: Math.round((item.revenue / maxRev) * 100) }));
  }, [campaigns]);

  // SVG Chart Geometry
  const svgChart = useMemo(() => {
    const width = 680;
    const height = 220;
    const padLeft = 48;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 30;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const values = dailyMetrics.map((d) => d[chartMetric]);
    const maxVal = Math.max(10, ...values);
    const niceMax = Math.ceil(maxVal * 1.15);

    const points = dailyMetrics.map((d, idx) => {
      const x =
        dailyMetrics.length > 1
          ? padLeft + (idx / (dailyMetrics.length - 1)) * innerW
          : padLeft + innerW / 2;
      const y = padTop + innerH - (d[chartMetric] / niceMax) * innerH;
      return { x, y, d, value: d[chartMetric] };
    });

    const linePath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      y: padTop + innerH - t * innerH,
      label: Math.round(niceMax * t).toLocaleString(),
    }));

    return { width, height, padLeft, padTop, innerH, points, linePath, areaPath, yTicks };
  }, [dailyMetrics, chartMetric]);

  async function handleRunAudit() {
    setAnalyzeError(null);
    setAnalyzing(true);
    try {
      const res = await generateOptimizationInsights({ profile, campaigns, products });
      if (Array.isArray(res.insights)) {
        onSaveInsights(res.insights);
      }
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Unable to run AI performance audit.');
    } finally {
      setAnalyzing(false);
    }
  }

  function openEditMetrics(c: MarketingCampaign) {
    setEditingCampaign(c);
    setEditImpr(String(c.impressions));
    setEditClicks(String(c.clicks));
    setEditEng(String(c.engagements));
    setEditConv(String(c.conversions));
    setEditRev(String(c.revenueGenerated));
  }

  function saveMetricsForm(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCampaign) return;
    onUpdateCampaignMetrics(editingCampaign.id, {
      impressions: Math.max(0, Number(editImpr) || 0),
      clicks: Math.max(0, Number(editClicks) || 0),
      engagements: Math.max(0, Number(editEng) || 0),
      conversions: Math.max(0, Number(editConv) || 0),
      revenueGenerated: Math.max(0, Number(editRev) || 0),
    });
    setEditingCampaign(null);
  }

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Impressions</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {totals.impressions.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Engagement rate{' '}
            <span className="font-mono tabular-nums text-emerald-700 font-medium">
              {totals.engagementRate.toFixed(1)}%
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Link Clicks &amp; CTR</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {totals.clicks.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Click-through rate{' '}
            <span className="font-mono tabular-nums text-emerald-700 font-medium">
              {totals.ctr.toFixed(2)}%
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Attributed Conversions</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {totals.conversions.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {campaigns.length} tracked campaigns
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Revenue &amp; Net ROI</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900">
            ${totals.revenue.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Spend ${totals.spend.toLocaleString()} ·{' '}
            <span className="font-mono tabular-nums text-emerald-700 font-semibold">
              {totals.roi >= 0 ? `+${totals.roi.toFixed(0)}%` : `${totals.roi.toFixed(0)}%`} ROI
            </span>
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 14-Day Trend SVG Chart */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                14-Day Performance Trend
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hover over any day to inspect daily volume
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['impressions', 'clicks', 'conversions'] as ChartMetricKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChartMetric(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                    chartMetric === key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 relative">
            <svg
              viewBox={`0 0 ${svgChart.width} ${svgChart.height}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={`14-day ${chartMetric} trend chart`}
            >
              <defs>
                <linearGradient id="mmChartGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#059669" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {svgChart.yTicks.map((tick, i) => (
                <g key={i}>
                  <line
                    x1={svgChart.padLeft}
                    x2={svgChart.width - 18}
                    y1={tick.y}
                    y2={tick.y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={svgChart.padLeft - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {svgChart.areaPath && <path d={svgChart.areaPath} fill="url(#mmChartGrad)" />}
              {svgChart.linePath && (
                <path
                  d={svgChart.linePath}
                  fill="none"
                  stroke="#047857"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {svgChart.points.map((pt, idx) => {
                const isHovered = hoveredIdx === idx;
                const showLabel = idx % 2 === 0 || idx === svgChart.points.length - 1;
                return (
                  <g key={pt.d.date}>
                    {showLabel && (
                      <text
                        x={pt.x}
                        y={svgChart.height - 6}
                        textAnchor="middle"
                        className="fill-slate-400 text-[10px] font-mono"
                      >
                        {pt.d.label}
                      </text>
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5.5 : 3.5}
                      fill={isHovered ? '#047857' : '#ffffff'}
                      stroke="#047857"
                      strokeWidth="2"
                    />
                    <rect
                      x={pt.x - 18}
                      y={svgChart.padTop}
                      width="36"
                      height={svgChart.innerH + 10}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {hoveredIdx !== null && svgChart.points[hoveredIdx] && (
              <div className="mt-2 px-3 py-2 bg-slate-900 text-white rounded-lg text-xs inline-flex items-center gap-4 font-mono tabular-nums">
                <span>{svgChart.points[hoveredIdx].d.label}</span>
                <span>
                  {chartMetric}: {svgChart.points[hoveredIdx].value.toLocaleString()}
                </span>
                <span className="text-slate-300">
                  conv: {svgChart.points[hoveredIdx].d.conversions}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Channel Attribution Breakdown */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Channel Revenue Mix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Attributed revenue &amp; conversions by channel
            </p>

            {channelBreakdown.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                <BarChart3 className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                No campaign revenue data yet.
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {channelBreakdown.map((ch) => (
                  <div key={ch.channel}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800">{ch.channel}</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        ${ch.revenue.toLocaleString()} · {ch.conversions} conv
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-700 rounded-full transition-all"
                        style={{ width: `${Math.max(4, ch.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-500">
            Update individual campaign results below to keep your channel mix accurate.
          </div>
        </div>
      </div>

      {/* Campaign Performance Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Campaign Performance Ledger
          </h3>
          <span className="text-xs text-slate-500">Click Edit to update logged metrics</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              <tr>
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Spend</th>
                <th className="py-3 px-4 text-right">Impr.</th>
                <th className="py-3 px-4 text-right">Clicks</th>
                <th className="py-3 px-4 text-right">Conv.</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-4 text-right">ROI</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {campaigns.map((c) => {
                const roi =
                  c.budget > 0 ? Math.round(((c.revenueGenerated - c.budget) / c.budget) * 100) : 0;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">{c.title}</td>
                    <td className="py-3 px-4 text-slate-600">{c.channel}</td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700">{c.status}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      ${c.budget}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {c.impressions.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {c.clicks.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {c.conversions}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      ${c.revenueGenerated.toLocaleString()}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        roi > 0 ? 'text-emerald-700' : roi < 0 ? 'text-red-700' : 'text-slate-500'
                      }`}
                    >
                      {c.impressions === 0 ? '—' : `${roi >= 0 ? '+' : ''}${roi}%`}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditMetrics(c)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Optimization Advisor */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-700" />
              AI Optimization &amp; Next-Move Recommendations
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Gemini AI reviews your campaign CTR, conversion efficiency, and catalog to surface concrete improvements.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunAudit}
            disabled={analyzing || campaigns.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {analyzing ? 'Auditing Performance...' : 'Refresh AI Insights'}
          </button>
        </div>

        {analyzeError && (
          <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{analyzeError}</span>
          </div>
        )}

        {insights.length === 0 ? (
          <p className="py-6 text-sm text-slate-500 text-center">
            Click &ldquo;Refresh AI Insights&rdquo; once you have campaign metrics to receive tailored optimization coaching.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {insights.map((ins, i) => (
              <div
                key={`${ins.focusArea}-${i}`}
                className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 bg-slate-50/40"
              >
                <div>
                  <p
                    className={`text-xs font-semibold ${
                      ins.priority === 'High'
                        ? 'text-red-700'
                        : ins.priority === 'Medium'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {ins.priority} Priority · {ins.suggestedChannel}
                  </p>
                  <h4 className="font-display text-base font-semibold text-slate-900 mt-1">
                    {ins.focusArea}
                  </h4>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{ins.finding}</p>
                  <div className="mt-3 pt-3 border-t border-slate-200 text-sm">
                    <p className="font-medium text-slate-900">Recommended Action</p>
                    <p className="text-slate-600 mt-0.5">{ins.recommendedAction}</p>
                    <p className="text-xs font-medium text-emerald-700 mt-2">
                      Expected Lift: {ins.expectedImpact}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchInsightCampaign(ins)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                >
                  Create &ldquo;{ins.suggestedCampaignTitle}&rdquo;
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Edit Metrics Modal */}
      {editingCampaign && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Update Metrics: {editingCampaign.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveMetricsForm} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Impressions</label>
                  <input
                    type="number"
                    min="0"
                    value={editImpr}
                    onChange={(e) => setEditImpr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Clicks</label>
                  <input
                    type="number"
                    min="0"
                    value={editClicks}
                    onChange={(e) => setEditClicks(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Engagements</label>
                  <input
                    type="number"
                    min="0"
                    value={editEng}
                    onChange={(e) => setEditEng(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Conversions</label>
                  <input
                    type="number"
                    min="0"
                    value={editConv}
                    onChange={(e) => setEditConv(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Attributed Revenue ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={editRev}
                  onChange={(e) => setEditRev(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCampaign(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Save Metrics
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
