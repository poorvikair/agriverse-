import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, ShieldCheck, Sprout, Tractor } from 'lucide-react';
import { HeroFarmScene } from '../components/three/HeroFarmScene';
import { useAgri } from '../context/AgriContext';
import { ASSET_IMAGES } from '../data/seedData';

export const HomePage: React.FC = () => {
  const { navigate, equipment } = useAgri();
  const [cropType, setCropType] = useState('Paddy');
  const [soilType, setSoilType] = useState('Clay Loam');
  const [acres, setAcres] = useState(4);
  const [operation, setOperation] = useState('Land preparation & puddling');
  const [budgetInr, setBudgetInr] = useState(7500);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    recommendations?: Array<{
      equipmentId: string;
      matchReason: string;
      recommendedPricingModel: string;
      estimatedCostInr: number;
      estimatedHours: number;
    }>;
    agronomySummary?: string;
    soilTip?: string;
  } | null>(null);

  const handleRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropType,
          soilType,
          farmSizeAcres: acres,
          operation,
          season: 'Kharif / Rabi',
          budgetInr,
          catalogSummary: equipment.slice(0, 12).map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category,
            perAcreRate: item.perAcreRate,
            hourlyRate: item.hourlyRate,
            horsepower: item.horsepower,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Recommendation failed');
      setAiResult(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI recommender');
    } finally {
      setAiLoading(false);
    }
  };

  const spotlight = equipment.slice(0, 3);

  return (
    <div className="space-y-16 pb-16">
      {/* Full-screen 3D Agricultural Landscape Hero */}
      <section className="relative h-[620px] lg:h-[680px] w-full border-b border-white/10 overflow-hidden">
        <HeroFarmScene />

        {/* Semantic DOM Overlay (Top-Left Focal Anchor, Zero Center Occlusion) */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B100E]/92 via-[#0B100E]/45 to-transparent" />
        <div className="absolute inset-x-0 top-0 max-w-[1280px] mx-auto px-6 lg:px-8 pt-14 lg:pt-20 z-10 pointer-events-none">
          <div className="max-w-xl pointer-events-auto space-y-5">
            <div className="text-xs font-medium text-[#A3E635] tracking-wide">
              GPS-Verified Field Services · Pay Per Covered Acre
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight text-[#F3F7F4]">
              Rent Farm Machinery. Pay Only for Verified Land Covered.
            </h1>
            <p className="text-sm sm:text-base text-[#C2D0C7] leading-relaxed max-w-lg">
              Connect with verified tractors, rotavators, harvesters, and spray drones. Live GPS field boundaries prevent overlap billing and boundary drift in real time.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => navigate('marketplace')}
                className="px-6 py-3 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>Explore 18+ Machinery Types</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('live-tracking')}
                className="px-5 py-3 rounded-lg bg-[#111916] border border-white/15 text-[#F3F7F4] text-sm font-medium hover:border-[#A3E635]/60 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#A3E635]" />
                <span>Launch Live GPS Tracker</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Quantitative Proof Strip */}
      <section className="max-w-[1280px] mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border border-white/10 rounded-2xl bg-[#111916] p-6">
          <div>
            <div className="text-xs text-[#97A89E]">Verified Billing Formula</div>
            <div className="font-mono text-2xl font-semibold text-[#A3E635] mt-1 tabular-nums">
              3.5 ac × ₹1,500
            </div>
            <div className="text-xs text-[#7F9187] mt-1">Pay ₹5,250 for actual coverage, never blind flat fees</div>
          </div>
          <div>
            <div className="text-xs text-[#97A89E]">Machinery Catalog</div>
            <div className="font-mono text-2xl font-semibold text-[#F3F7F4] mt-1 tabular-nums">
              18 Categories
            </div>
            <div className="text-xs text-[#7F9187] mt-1">Tractors, rotavators, harvesters, spray drones & implements</div>
          </div>
          <div>
            <div className="text-xs text-[#97A89E]">Duplicate Swath Guard</div>
            <div className="font-mono text-2xl font-semibold text-[#F3F7F4] mt-1 tabular-nums">
              0% Double Billing
            </div>
            <div className="text-xs text-[#7F9187] mt-1">Rasterized GPS coverage grid deduplicates overlapping passes</div>
          </div>
          <div>
            <div className="text-xs text-[#97A89E]">Multilingual AI Agronomy</div>
            <div className="font-mono text-2xl font-semibold text-[#F3F7F4] mt-1 tabular-nums">
              EN · ಕನ್ನಡ · हिन्दी
            </div>
            <div className="text-xs text-[#7F9187] mt-1">Voice-ready guidance & weather-aware dispatch checks</div>
          </div>
        </div>
      </section>

      {/* AI Equipment Recommendation + Featured Collection */}
      <section className="max-w-[1280px] mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#F3F7F4]">
              AI Equipment Recommender
            </h2>
            <p className="text-xs text-[#97A89E]">
              Enter crop, soil, and farm size to match ideal machinery and pricing model.
            </p>
          </div>

          <form onSubmit={handleRecommend} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs text-[#97A89E]">
                Crop Type
                <input
                  type="text"
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                  className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
                />
              </label>
              <label className="block text-xs text-[#97A89E]">
                Soil Type
                <select
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value)}
                  className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
                >
                  <option>Clay Loam</option>
                  <option>Red Sandy Loam</option>
                  <option>Black Cotton Soil</option>
                  <option>Alluvial Wet Paddy</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs text-[#97A89E]">
                Farm Size (Acres)
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={acres}
                  onChange={(e) => setAcres(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4] font-mono tabular-nums focus:outline-none focus:border-[#A3E635]"
                />
              </label>
              <label className="block text-xs text-[#97A89E]">
                Target Budget (₹)
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4] font-mono tabular-nums focus:outline-none focus:border-[#A3E635]"
                />
              </label>
            </div>

            <label className="block text-xs text-[#97A89E]">
              Agricultural Operation
              <input
                type="text"
                value={operation}
                onChange={(e) => setOperation(e.target.value)}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
              />
            </label>

            <button
              type="submit"
              disabled={aiLoading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {aiLoading ? 'Analyzing Soil & Fleet...' : 'Get AI Machinery Match'}
            </button>
          </form>

          {aiError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {aiError}
            </div>
          )}

          {aiResult && (
            <div className="pt-3 border-t border-white/10 space-y-3">
              {aiResult.agronomySummary && (
                <p className="text-xs text-[#C2D0C7] leading-relaxed">{aiResult.agronomySummary}</p>
              )}
              <div className="space-y-2">
                {aiResult.recommendations?.map((rec) => {
                  const found = equipment.find((eq) => eq.id === rec.equipmentId);
                  return (
                    <div
                      key={rec.equipmentId}
                      className="p-3 rounded-lg bg-[#0B100E] border border-white/10 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-[#F3F7F4]">
                          {found?.name || rec.equipmentId}
                        </div>
                        <div className="text-xs text-[#97A89E]">{rec.matchReason}</div>
                        <div className="text-xs font-mono text-[#A3E635] tabular-nums">
                          Est. ₹{rec.estimatedCostInr?.toLocaleString('en-IN')} · {rec.recommendedPricingModel}
                        </div>
                      </div>
                      {found && (
                        <button
                          type="button"
                          onClick={() => navigate('equipment-details', { equipmentId: found.id })}
                          className="px-2.5 py-1.5 rounded bg-[#16221D] text-xs font-medium text-[#A3E635] hover:bg-[#1E2E27] shrink-0 cursor-pointer"
                        >
                          Inspect
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F3F7F4]">
                Featured Field Machinery
              </h2>
              <p className="text-xs text-[#97A89E] mt-1">
                Verified owners, transparent per-acre & hourly rates, and live 3D inspection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('marketplace')}
              className="text-xs font-semibold text-[#A3E635] hover:underline whitespace-nowrap cursor-pointer"
            >
              View All 18 Categories
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {spotlight.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-[#111916] overflow-hidden flex flex-col hover:border-[#A3E635]/40 transition-colors"
              >
                <div className="aspect-[4/3] bg-[#0E1512] relative overflow-hidden">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                      <Tractor className="w-8 h-8 text-[#A3E635] mb-2" />
                      <span className="text-xs text-[#97A89E]">{item.category}</span>
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-xs text-[#97A89E]">
                      {item.category} · {item.distanceKm} km · ★ {item.rating}
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[#F3F7F4] mt-1">
                      {item.name}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <div className="font-mono text-sm font-semibold text-[#A3E635] tabular-nums">
                      ₹{item.perAcreRate.toLocaleString('en-IN')}/ac
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('equipment-details', { equipmentId: item.id })}
                      className="px-3 py-1.5 rounded-lg bg-[#16221D] text-xs font-medium text-[#F3F7F4] hover:bg-[#A3E635] hover:text-[#0B100E] transition-colors cursor-pointer"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Portal Quick Launchers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {(
              [
                { route: 'boundary-mapping', label: 'Map Farm Polygon', sub: 'Geodesic Area', icon: Compass },
                { route: 'community-sharing', label: 'Village Pools', sub: 'Split Transport', icon: Sprout },
                { route: 'operator-dashboard', label: 'Operator Portal', sub: 'Route & GPS', icon: Tractor },
                { route: 'admin-dashboard', label: 'Admin Console', sub: 'Audit & KYC', icon: ShieldCheck },
              ] as const
            ).map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.route}
                  type="button"
                  onClick={() => navigate(card.route)}
                  className="p-4 rounded-xl border border-white/10 bg-[#111916] hover:border-[#A3E635]/40 text-left transition-colors cursor-pointer"
                >
                  <Icon className="w-4 h-4 text-[#A3E635] mb-2" />
                  <div className="text-xs font-semibold text-[#F3F7F4]">{card.label}</div>
                  <div className="text-xs text-[#7F9187] mt-0.5">{card.sub}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export const AboutPage: React.FC = () => {
  const { navigate } = useAgri();
  const [sliderPct, setSliderPct] = useState(52);

  return (
    <div className="space-y-10">
      <div className="space-y-3 max-w-3xl">
        <div className="text-xs font-medium text-[#A3E635]">About AgriVerse</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4]">
          Transparent Agricultural Mechanization Built Around Verified Field Boundaries
        </h1>
        <p className="text-sm text-[#97A89E] leading-relaxed">
          Traditional equipment rentals charge farmers flat per-hour or unverified acre estimates regardless of actual field completion. AgriVerse combines geospatial boundary enforcement, non-overlapping coverage grids, and real-time 3D telemetry so farmers pay strictly for verified land covered.
        </p>
      </div>

      {/* Before and After Field Comparison Interactive Slider */}
      <section className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">
              Before & After Service Verification Comparison
            </h2>
            <p className="text-xs text-[#97A89E]">
              Drag the divider to compare untouched stubble plot vs laser-levelled and tilled terrain.
            </p>
          </div>
          <span className="font-mono text-xs text-[#A3E635] tabular-nums">{sliderPct}% Split</span>
        </div>

        <div className="relative aspect-[16/9] max-h-[420px] w-full rounded-xl overflow-hidden border border-white/10 select-none">
          <img
            src={ASSET_IMAGES.hero}
            alt="Post-service lush terraced agricultural farmland"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-y-0 left-0 overflow-hidden"
            style={{ width: `${sliderPct}%` }}
          >
            <img
              src={ASSET_IMAGES.beforeAfter}
              alt="Aerial before and after field preparation view"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover max-w-none"
              style={{ width: '100vw', maxWidth: '1150px' }}
            />
          </div>
          <div
            className="absolute inset-y-0 w-0.5 bg-[#A3E635]"
            style={{ left: `${sliderPct}%` }}
          />
        </div>

        <input
          type="range"
          min={10}
          max={90}
          value={sliderPct}
          onChange={(e) => setSliderPct(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="w-full accent-[#A3E635]"
        />
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: '01. Geodesic Polygon Boundaries',
            body: 'Farmers map exact plots using live browser GPS walk-mode or polygon tools, computing exact acres, hectares, and square meters.',
          },
          {
            title: '02. Zero Double-Counting',
            body: 'CoverageGridEngine divides each polygon into discrete swath cells. Turning around or crossing an already-tilled row never adds duplicate charges.',
          },
          {
            title: '03. Four Synchronized Portals',
            body: 'Dedicated workspaces for Farmers, Equipment Owners, Machine Operators, and Platform Administrators ensure end-to-end accountability.',
          },
        ].map((card) => (
          <div key={card.title} className="rounded-xl border border-white/10 bg-[#111916] p-5 space-y-2">
            <CheckCircle2 className="w-5 h-5 text-[#A3E635]" />
            <h3 className="font-display text-base font-semibold text-[#F3F7F4]">{card.title}</h3>
            <p className="text-xs text-[#97A89E] leading-relaxed">{card.body}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate('marketplace')}
          className="px-5 py-2.5 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold cursor-pointer"
        >
          Browse Marketplace
        </button>
        <button
          type="button"
          onClick={() => navigate('register-farmer')}
          className="px-5 py-2.5 rounded-lg border border-white/15 bg-[#111916] text-sm text-[#F3F7F4] cursor-pointer"
        >
          Register as Farmer
        </button>
      </div>
    </div>
  );
};
