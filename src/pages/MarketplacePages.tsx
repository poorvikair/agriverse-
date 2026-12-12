import React, { useMemo, useState } from 'react';
import { Calendar, MapPin, Search, SlidersHorizontal, Star, Tractor } from 'lucide-react';
import { Equipment3DPreview } from '../components/three/Equipment3DPreview';
import { useAgri } from '../context/AgriContext';
import { EquipmentCategory, EquipmentListing } from '../types';

const ALL_CATEGORIES: Array<'All' | EquipmentCategory> = [
  'All',
  'Tractor',
  'Cultivator',
  'Rotavator',
  'Disc Plough',
  'Harvester',
  'Seed Drill',
  'Power Tiller',
  'Sprayer',
  'Drone Sprayer',
  'Thresher',
  'Planter',
  'Weeder',
  'Irrigation Equipment',
  'Land Leveller',
  'Excavator',
  'Straw Reaper',
  'Agricultural Trailer',
  'Fertilizer Spreader',
];

const TechnicalMachineryIllustration: React.FC<{ item: EquipmentListing }> = ({ item }) => (
  <div className="w-full h-full bg-gradient-to-br from-[#12201A] via-[#0E1613] to-[#0B100E] flex flex-col justify-between p-4 border-b border-white/10">
    <div className="flex items-center justify-between text-xs text-[#97A89E]">
      <span>{item.category}</span>
      <span className="font-mono tabular-nums">{item.horsepower} HP</span>
    </div>
    <div className="flex items-center justify-center py-2">
      <svg viewBox="0 0 120 64" className="w-32 h-16" aria-hidden="true">
        <rect x="12" y="28" width="76" height="16" rx="3" fill="#059669" fillOpacity="0.35" stroke="#A3E635" strokeWidth="1.5" />
        <circle cx="30" cy="46" r="10" fill="#0B100E" stroke="#A3E635" strokeWidth="1.5" />
        <circle cx="78" cy="48" r="8" fill="#0B100E" stroke="#34D399" strokeWidth="1.5" />
        <path d="M88 32 L106 32 L112 44 L88 44 Z" fill="#10B981" fillOpacity="0.25" stroke="#34D399" strokeWidth="1.2" />
        <line x1="22" y1="20" x2="62" y2="20" stroke="#A3E635" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
    </div>
    <div className="text-xs font-mono text-[#7F9187] tabular-nums">
      Swath {item.workingWidthMeters}m · {item.village}
    </div>
  </div>
);

export const MarketplacePage: React.FC = () => {
  const { equipment, navigate } = useAgri();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | EquipmentCategory>('All');
  const [villageFilter, setVillageFilter] = useState('All');
  const [maxPerAcre, setMaxPerAcre] = useState(3000);
  const [sortBy, setSortBy] = useState<'nearest' | 'price_low' | 'rating'>('nearest');
  const [preview3DId, setPreview3DId] = useState<string | null>(null);

  const villages = useMemo(() => {
    return ['All', ...Array.from(new Set(equipment.map((e) => e.village)))];
  }, [equipment]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipment
      .filter((item) => {
        if (category !== 'All' && item.category !== category) return false;
        if (villageFilter !== 'All' && item.village !== villageFilter) return false;
        if (item.perAcreRate > maxPerAcre) return false;
        if (
          q &&
          !item.name.toLowerCase().includes(q) &&
          !item.category.toLowerCase().includes(q) &&
          !item.specs.toLowerCase().includes(q) &&
          !item.village.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'nearest') return a.distanceKm - b.distanceKm;
        if (sortBy === 'price_low') return a.perAcreRate - b.perAcreRate;
        return b.rating - a.rating;
      });
  }, [equipment, search, category, villageFilter, maxPerAcre, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3F7F4]">
            Agricultural Equipment Marketplace
          </h1>
          <p className="text-sm text-[#97A89E] mt-1">
            All 18 machinery categories with verified operators, 3D inspection, and GPS-measured per-acre rates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('community-sharing')}
          className="px-4 py-2 rounded-lg border border-white/15 bg-[#111916] text-xs font-semibold text-[#A3E635] hover:border-[#A3E635] cursor-pointer"
        >
          Share Equipment in Village Pool
        </button>
      </div>

      {/* Filters Bar */}
      <div className="rounded-xl border border-white/10 bg-[#111916] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7F9187] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search tractors, drones, rotavators..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg bg-[#0B100E] border border-white/15 pl-9 pr-3 py-2 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
            />
          </div>

          <select
            value={villageFilter}
            onChange={(e) => setVillageFilter(e.target.value)}
            aria-label="Filter by village"
            className="rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
          >
            {villages.map((v) => (
              <option key={v} value={v}>
                {v === 'All' ? 'All Locations' : v}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'nearest' | 'price_low' | 'rating')}
            aria-label="Sort machinery"
            className="rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
          >
            <option value="nearest">Sort: Nearest Distance</option>
            <option value="price_low">Sort: Lowest Per-Acre Rate</option>
            <option value="rating">Sort: Highest Rated</option>
          </select>

          <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#0B100E] border border-white/15">
            <SlidersHorizontal className="w-4 h-4 text-[#A3E635] shrink-0" />
            <div className="flex-1">
              <div className="flex justify-between text-xs text-[#97A89E]">
                <span>Max ₹/acre</span>
                <span className="font-mono text-[#F3F7F4] tabular-nums">₹{maxPerAcre}</span>
              </div>
              <input
                type="range"
                min={400}
                max={3000}
                step={100}
                value={maxPerAcre}
                onChange={(e) => setMaxPerAcre(Number(e.target.value))}
                className="w-full accent-[#A3E635]"
              />
            </div>
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#A3E635] text-[#0B100E] font-semibold'
                  : 'bg-[#0B100E] text-[#97A89E] hover:text-white border border-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="text-xs text-[#97A89E]">
        Showing <span className="font-mono text-[#F3F7F4] tabular-nums">{filtered.length}</span> verified agricultural machines
      </div>

      {/* 3-Column Equipment Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#111916] p-10 text-center space-y-3">
          <Tractor className="w-8 h-8 text-[#97A89E] mx-auto" />
          <div className="text-sm font-semibold text-[#F3F7F4]">No machinery matched your filters</div>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setVillageFilter('All');
              setSearch('');
              setMaxPerAcre(3000);
            }}
            className="px-4 py-2 rounded-lg bg-[#A3E635] text-[#0B100E] text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-[#111916] overflow-hidden flex flex-col hover:border-[#A3E635]/40 transition-colors"
            >
              <div className="aspect-[4/3] relative bg-[#0B100E] overflow-hidden">
                {preview3DId === item.id ? (
                  <Equipment3DPreview modelType={item.modelType} heightClass="h-full" />
                ) : item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <TechnicalMachineryIllustration item={item} />
                )}

                <button
                  type="button"
                  onClick={() => setPreview3DId((curr) => (curr === item.id ? null : item.id))}
                  className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-[#0B100E]/90 border border-white/15 text-xs font-medium text-[#A3E635] hover:bg-[#16221D] cursor-pointer"
                >
                  {preview3DId === item.id ? 'Show Photo' : '3D View'}
                </button>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs text-[#97A89E]">
                    {item.category} · {item.village} ({item.distanceKm} km) · ★ {item.rating} ({item.reviewCount})
                  </div>
                  <h2 className="font-display text-base font-semibold text-[#F3F7F4]">{item.name}</h2>
                  <p className="text-xs text-[#7F9187] line-clamp-2">{item.specs}</p>
                  <div className="text-xs text-[#B5C4BC]">
                    Owner: {item.ownerName} · {item.operatorIncluded ? 'Operator Included' : 'Operator Optional'}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-base font-semibold text-[#A3E635] tabular-nums">
                      ₹{item.perAcreRate.toLocaleString('en-IN')}/acre
                    </div>
                    <div className="font-mono text-xs text-[#97A89E] tabular-nums">
                      or ₹{item.hourlyRate.toLocaleString('en-IN')}/hr
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('equipment-details', { equipmentId: item.id })}
                      className="px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#F3F7F4] hover:border-[#A3E635] cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('booking-checkout', { equipmentId: item.id })}
                      className="px-3.5 py-2 rounded-lg bg-[#A3E635] text-[#0B100E] text-xs font-semibold hover:bg-[#bef264] cursor-pointer"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const EquipmentDetailsPage: React.FC = () => {
  const { equipment, selectedEquipmentId, reviews, navigate } = useAgri();
  const item = equipment.find((e) => e.id === selectedEquipmentId) || equipment[0];
  const itemReviews = reviews.filter((r) => r.equipmentId === item.id);

  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [acresForEst, setAcresForEst] = useState(4);
  const [estLoading, setEstLoading] = useState(false);
  const [priceEstimate, setPriceEstimate] = useState<{
    fairRatePerAcre?: number;
    minRatePerAcre?: number;
    maxRatePerAcre?: number;
    suggestedTransportCharge?: number;
    demandLevel?: string;
    rationale?: string;
  } | null>(null);
  const [estError, setEstError] = useState<string | null>(null);

  const runPriceEstimator = async () => {
    setEstLoading(true);
    setEstError(null);
    try {
      const resp = await fetch('/api/ai/price-estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: item.category,
          acres: acresForEst,
          distanceKm: item.distanceKm,
          cropType: 'Paddy / Sugarcane',
          terrainDifficulty: 'Irrigated Plains',
          basePerAcreRate: item.perAcreRate,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Price estimator error');
      setPriceEstimate(data);
    } catch (err) {
      setEstError(err instanceof Error ? err.message : 'Unable to estimate price');
    } finally {
      setEstLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('marketplace')}
            className="text-xs text-[#A3E635] hover:underline cursor-pointer"
          >
            Back to Marketplace
          </button>
          <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">{item.name}</h1>
          <div className="text-xs text-[#97A89E] mt-1">
            {item.category} · {item.ownerName} · {item.village}, {item.district} ({item.distanceKm} km away)
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('booking-checkout', { equipmentId: item.id })}
          className="px-6 py-3 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] cursor-pointer"
        >
          Book Now
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: 3D Preview & Photo */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === '3d' ? 'bg-[#A3E635] text-[#0B100E]' : 'bg-[#111916] text-[#97A89E] border border-white/10'
              }`}
            >
              Interactive 3D Model
            </button>
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'photo' ? 'bg-[#A3E635] text-[#0B100E]' : 'bg-[#111916] text-[#97A89E] border border-white/10'
              }`}
            >
              Field Photograph
            </button>
          </div>

          {viewMode === '3d' ? (
            <Equipment3DPreview modelType={item.modelType} heightClass="h-[360px]" />
          ) : (
            <div className="h-[360px] rounded-xl overflow-hidden border border-white/10 bg-[#111916]">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <TechnicalMachineryIllustration item={item} />
              )}
            </div>
          )}

          {/* Customer Reviews */}
          <div className="rounded-xl border border-white/10 bg-[#111916] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Verified Farmer Reviews</h2>
              <div className="flex items-center gap-1 text-xs font-mono text-[#A3E635]">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{item.rating} / 5 ({item.reviewCount} jobs)</span>
              </div>
            </div>
            {itemReviews.length === 0 ? (
              <p className="text-xs text-[#97A89E]">No written reviews yet for this machine. Complete a verified booking to leave the first rating.</p>
            ) : (
              <div className="space-y-3">
                {itemReviews.map((rev) => (
                  <div key={rev.id} className="pt-3 border-t border-white/10 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F3F7F4]">{rev.reviewerName}</span>
                      <span className="text-[#97A89E] font-mono">★ {rev.rating} · {rev.createdAt}</span>
                    </div>
                    <p className="text-xs text-[#C2D0C7]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Specs, Availability Calendar & AI Price Estimator */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-white/10 bg-[#111916] p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Specifications & Rates</h2>
            <p className="text-xs text-[#C2D0C7] leading-relaxed">{item.specs}</p>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
              <div>
                <div className="text-[#97A89E]">Per-Acre Rate</div>
                <div className="font-mono text-lg font-semibold text-[#A3E635] tabular-nums">
                  ₹{item.perAcreRate.toLocaleString('en-IN')}
                </div>
              </div>
              <div>
                <div className="text-[#97A89E]">Hourly Rate</div>
                <div className="font-mono text-lg font-semibold text-[#F3F7F4] tabular-nums">
                  ₹{item.hourlyRate.toLocaleString('en-IN')}
                </div>
              </div>
              <div>
                <div className="text-[#97A89E]">Engine Power</div>
                <div className="font-mono text-sm text-[#F3F7F4] tabular-nums">{item.horsepower} HP</div>
              </div>
              <div>
                <div className="text-[#97A89E]">Working Width</div>
                <div className="font-mono text-sm text-[#F3F7F4] tabular-nums">{item.workingWidthMeters} m</div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-[#97A89E]">
                <Calendar className="w-3.5 h-3.5 text-[#A3E635]" />
                <span>Next Available Dates</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {item.availableDates.map((d) => (
                  <span key={d} className="font-mono text-xs px-2.5 py-1 rounded bg-[#0B100E] border border-white/10 text-[#F3F7F4]">
                    {d}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2 text-xs text-[#97A89E]">
              <MapPin className="w-3.5 h-3.5 text-[#A3E635]" />
              <span>Stationed at {item.village}, {item.district} · Operator {item.operatorIncluded ? 'Included' : `₹${item.operatorRatePerHour}/hr`}</span>
            </div>
          </div>

          {/* AI Fair Price Estimator */}
          <div className="rounded-xl border border-white/10 bg-[#111916] p-5 space-y-3">
            <h3 className="font-display text-base font-semibold text-[#F3F7F4]">AI Fair Price Estimator</h3>
            <p className="text-xs text-[#97A89E]">
              Verify fair local market rate based on acreage, transport distance, and seasonal demand.
            </p>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={acresForEst}
                onChange={(e) => setAcresForEst(Number(e.target.value))}
                aria-label="Field acres for estimate"
                className="w-24 rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm font-mono text-[#F3F7F4]"
              />
              <button
                type="button"
                onClick={() => void runPriceEstimator()}
                disabled={estLoading}
                className="flex-1 py-2 px-4 rounded-lg bg-[#16221D] border border-[#A3E635]/40 text-xs font-semibold text-[#A3E635] hover:bg-[#1E2E27] cursor-pointer"
              >
                {estLoading ? 'Estimating...' : 'Estimate Fair Local Rate'}
              </button>
            </div>
            {estError && <div className="text-xs text-red-400">{estError}</div>}
            {priceEstimate && (
              <div className="p-3 rounded-lg bg-[#0B100E] border border-white/10 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#97A89E]">Fair Local Rate</span>
                  <span className="font-mono font-semibold text-[#A3E635] tabular-nums">
                    ₹{priceEstimate.fairRatePerAcre}/acre (Range ₹{priceEstimate.minRatePerAcre}–₹{priceEstimate.maxRatePerAcre})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#97A89E]">Suggested Transport</span>
                  <span className="font-mono text-[#F3F7F4] tabular-nums">₹{priceEstimate.suggestedTransportCharge}</span>
                </div>
                <div className="text-[#C2D0C7] pt-1">{priceEstimate.rationale}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
