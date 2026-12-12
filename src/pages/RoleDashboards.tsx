import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  MapPin,
  Navigation,
  Plus,
  Route,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAgri } from '../context/AgriContext';
import { EquipmentCategory, Model3DType } from '../types';
import { getPolygonCenter, optimizeOperatorRoute } from '../utils/geospatial';

export const FarmerDashboardPage: React.FC = () => {
  const { profile, fields, bookings, invoices, navigate } = useAgri();
  const totalAcres = fields.reduce((s, f) => s + f.areaAcres, 0);
  const totalSpent = invoices.reduce((s, i) => s + i.finalAmount, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#A3E635]">Farmer Portal & Digital Farm Passport</div>
          <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
            Welcome back, {profile.displayName}
          </h1>
          <div className="text-xs text-[#97A89E] mt-1">
            {profile.village}, {profile.district} · {fields.length} Mapped Plots
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('boundary-mapping')}
            className="px-4 py-2 rounded-lg border border-white/15 bg-[#111916] text-xs font-medium text-[#F3F7F4] hover:border-[#A3E635] cursor-pointer"
          >
            Map New Land Boundary
          </button>
          <button
            type="button"
            onClick={() => navigate('marketplace')}
            className="px-4 py-2 rounded-lg bg-[#A3E635] text-[#0B100E] text-xs font-semibold hover:bg-[#bef264] cursor-pointer"
          >
            Book Machinery
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#111916] p-4">
          <div className="text-xs text-[#97A89E]">Registered Farmland</div>
          <div className="font-mono text-2xl font-bold text-[#A3E635] mt-1 tabular-nums">
            {totalAcres.toFixed(2)} ac
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111916] p-4">
          <div className="text-xs text-[#97A89E]">Active Field Bookings</div>
          <div className="font-mono text-2xl font-bold text-[#F3F7F4] mt-1 tabular-nums">
            {bookings.filter((b) => b.status === 'in_progress' || b.status === 'accepted').length}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111916] p-4">
          <div className="text-xs text-[#97A89E]">Total Verified Spend</div>
          <div className="font-mono text-2xl font-bold text-[#F3F7F4] mt-1 tabular-nums">
            ₹{totalSpent.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111916] p-4">
          <div className="text-xs text-[#97A89E]">Village Sharing Pools</div>
          <div className="font-mono text-2xl font-bold text-[#F3F7F4] mt-1 tabular-nums">
            Active
          </div>
        </div>
      </div>

      {/* Active Bookings Table */}
      <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Your Field Service Bookings</h2>
          <button
            type="button"
            onClick={() => navigate('payment-history')}
            className="text-xs text-[#A3E635] hover:underline cursor-pointer"
          >
            View Payment History
          </button>
        </div>

        <div className="space-y-3">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="p-4 rounded-xl bg-[#0B100E] border border-white/10 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F3F7F4]">
                  <span>{b.equipmentName}</span>
                  <span className="text-xs font-mono text-[#A3E635]">· {b.status.replace('_', ' ')}</span>
                </div>
                <div className="text-xs text-[#97A89E]">
                  Plot: {b.fieldName} · Operator: {b.operatorName} · Covered:{' '}
                  <span className="font-mono text-[#F3F7F4] tabular-nums">
                    {b.completedAcres} / {b.assignedAcres} ac
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('live-tracking', { bookingId: b.id })}
                  className="px-3.5 py-2 rounded-lg bg-[#16221D] text-xs font-semibold text-[#A3E635] hover:bg-[#1E2E27] cursor-pointer"
                >
                  Track Live GPS
                </button>
                <button
                  type="button"
                  onClick={() => navigate('work-verification', { bookingId: b.id })}
                  className="px-3.5 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#F3F7F4] hover:border-[#A3E635] cursor-pointer"
                >
                  Verify & Pay
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Digital Farm Passport */}
      <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Digital Farm Passport</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {fields.map((f) => (
            <div key={f.id} className="p-4 rounded-xl bg-[#0B100E] border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-[#F3F7F4]">{f.name}</span>
                <MapPin className="w-4 h-4 text-[#A3E635]" />
              </div>
              <div className="text-xs text-[#97A89E]">
                {f.cropType} · {f.soilType}
              </div>
              <div className="font-mono text-xs text-[#A3E635] tabular-nums">
                {f.areaAcres} acres ({f.areaHectares} ha)
              </div>
              <div className="text-[11px] text-[#7F9187]">{f.lastOperation || 'Boundary verified'}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const OwnerDashboardPage: React.FC = () => {
  const { equipment, bookings, addEquipment, updateEquipment, updateBooking, showToast } = useAgri();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('Tractor');
  const [hp, setHp] = useState(55);
  const [widthM, setWidthM] = useState(2.2);
  const [perAcre, setPerAcre] = useState(1400);
  const [hourly, setHourly] = useState(950);
  const [specs, setSpecs] = useState('GPS-ready hydraulic hitch · Verified operator available');

  const maintenanceDue = equipment.filter(
    (e) => e.nextServiceHours - e.maintenanceHours <= 25,
  );

  const handleAddMachine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const modelMap: Record<string, Model3DType> = {
      Tractor: 'tractor',
      Rotavator: 'rotavator',
      'Power Tiller': 'rotavator',
      Weeder: 'rotavator',
      Harvester: 'harvester',
      'Straw Reaper': 'harvester',
      'Drone Sprayer': 'drone',
      Sprayer: 'sprayer',
      'Irrigation Equipment': 'sprayer',
      'Fertilizer Spreader': 'sprayer',
      Excavator: 'excavator',
      'Agricultural Trailer': 'trailer',
    };
    await addEquipment({
      name: name.trim(),
      category,
      horsepower: hp,
      workingWidthMeters: widthM,
      village: 'Mandya',
      district: 'Mandya',
      distanceKm: 2.4,
      perAcreRate: perAcre,
      hourlyRate: hourly,
      operatorIncluded: true,
      operatorRatePerHour: 200,
      available: true,
      availableDates: ['2026-12-13', '2026-12-14', '2026-12-15'],
      modelType: modelMap[category] || 'implement',
      specs,
      maintenanceHours: 12,
      nextServiceHours: 200,
    });
    setName('');
  };

  const weeklyEarnings = [12400, 18900, 15200, 24600, 21500, 29400];

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-medium text-[#A3E635]">Equipment Owner Fleet Portal</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
          Fleet Earnings, Bookings & Predictive Maintenance
        </h1>
      </div>

      {/* Predictive Maintenance Alerts */}
      {maintenanceDue.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <Wrench className="w-4 h-4" />
            <span>Predictive Maintenance Alerts ({maintenanceDue.length} machines approaching service interval)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {maintenanceDue.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-xl bg-[#0B100E] border border-white/10 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#F3F7F4]">{m.name}</div>
                  <div className="text-amber-300 font-mono tabular-nums mt-0.5">
                    {m.maintenanceHours} / {m.nextServiceHours} engine hrs ({m.nextServiceHours - m.maintenanceHours} hrs left)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateEquipment(m.id, { nextServiceHours: m.maintenanceHours + 200 });
                    showToast(`Logged scheduled maintenance for ${m.name}. Next service +200 hrs.`);
                  }}
                  className="px-3 py-1.5 rounded bg-[#A3E635] text-[#0B100E] font-semibold shrink-0 cursor-pointer"
                >
                  Log Service Done
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Add Machinery Form */}
        <form
          onSubmit={handleAddMachine}
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#A3E635]" />
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">List New Machinery</h2>
          </div>

          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mahindra Novo 605DI 4WD"
            className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
              className="rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs text-[#F3F7F4]"
            >
              {[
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
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={hp}
              onChange={(e) => setHp(Number(e.target.value))}
              placeholder="HP"
              className="rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs font-mono text-[#F3F7F4]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="text-[11px] text-[#97A89E]">
              ₹ / Acre
              <input
                type="number"
                value={perAcre}
                onChange={(e) => setPerAcre(Number(e.target.value))}
                className="mt-1 w-full rounded bg-[#0B100E] border border-white/15 px-2.5 py-1.5 text-xs font-mono text-[#F3F7F4]"
              />
            </label>
            <label className="text-[11px] text-[#97A89E]">
              ₹ / Hour
              <input
                type="number"
                value={hourly}
                onChange={(e) => setHourly(Number(e.target.value))}
                className="mt-1 w-full rounded bg-[#0B100E] border border-white/15 px-2.5 py-1.5 text-xs font-mono text-[#F3F7F4]"
              />
            </label>
            <label className="text-[11px] text-[#97A89E]">
              Width (m)
              <input
                type="number"
                step={0.1}
                value={widthM}
                onChange={(e) => setWidthM(Number(e.target.value))}
                className="mt-1 w-full rounded bg-[#0B100E] border border-white/15 px-2.5 py-1.5 text-xs font-mono text-[#F3F7F4]"
              />
            </label>
          </div>

          <textarea
            rows={2}
            value={specs}
            onChange={(e) => setSpecs(e.target.value)}
            className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs text-[#F3F7F4]"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] cursor-pointer"
          >
            Publish to Marketplace
          </button>
        </form>

        {/* Bookings & Earnings Chart */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">
                6-Week Fleet Revenue (INR)
              </h2>
              <span className="font-mono text-sm font-semibold text-[#A3E635] tabular-nums">
                ₹1,12,000 Total
              </span>
            </div>
            <div className="flex items-end gap-3 h-36 pt-4">
              {weeklyEarnings.map((val, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="font-mono text-[10px] text-[#97A89E] tabular-nums">
                    {(val / 1000).toFixed(1)}k
                  </span>
                  <div
                    className="w-full rounded-t-md bg-emerald-600/80 border-t-2 border-[#A3E635]"
                    style={{ height: `${Math.round((val / 32000) * 100)}%` }}
                  />
                  <span className="text-[11px] text-[#7F9187]">W{idx + 1}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Incoming Booking Requests</h2>
            {bookings.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-xl bg-[#0B100E] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#F3F7F4]">{b.equipmentName}</div>
                  <div className="text-[#97A89E]">
                    Farmer: {b.farmerName} · {b.fieldName} ({b.assignedAcres} ac) · Status: {b.status}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateBooking(b.id, { status: 'accepted' });
                      showToast(`Accepted booking ${b.id}`);
                    }}
                    className="px-3 py-1.5 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateBooking(b.id, { status: 'cancelled' });
                      showToast(`Declined booking ${b.id}`);
                    }}
                    className="px-3 py-1.5 rounded border border-white/15 text-red-300 cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const OperatorDashboardPage: React.FC = () => {
  const { bookings, fields, profile, navigate, updateBooking, showToast } = useAgri();

  const optimizedRoute = useMemo(() => {
    const stops = fields.map((f) => ({
      id: f.id,
      name: `${f.name} (${f.village})`,
      location: getPolygonCenter(f.polygon),
      acres: f.areaAcres,
    }));
    return optimizeOperatorRoute({ lat: 12.521, lng: 76.893 }, stops);
  }, [fields]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#A3E635]">Certified Machine Operator Portal</div>
          <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
            Assigned Jobs & Smart Route Optimization
          </h1>
          <div className="text-xs text-[#97A89E] mt-1">
            Operator: {profile.displayName} · KYC {profile.verified ? 'Verified' : 'Pending Review'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('register-operator')}
          className="px-4 py-2 rounded-lg border border-white/15 bg-[#111916] text-xs font-medium text-[#F3F7F4] cursor-pointer"
        >
          Update KYC Documents
        </button>
      </div>

      {/* Smart Route Optimization */}
      <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Route className="w-5 h-5 text-[#A3E635]" />
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">
              Smart Multi-Farm Dispatch Route
            </h2>
          </div>
          <span className="font-mono text-xs text-[#A3E635] tabular-nums">
            Optimal Distance: {optimizedRoute.totalDistanceKm} km across {optimizedRoute.ordered.length} plots
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {optimizedRoute.ordered.map((stop, idx) => (
            <div key={stop.id} className="p-4 rounded-xl bg-[#0B100E] border border-white/10 space-y-1.5">
              <div className="text-xs font-mono text-[#A3E635]">Stop 0{idx + 1}</div>
              <div className="text-sm font-semibold text-[#F3F7F4]">{stop.name}</div>
              <div className="text-xs font-mono text-[#97A89E] tabular-nums">
                {stop.location.lat.toFixed(4)}°N, {stop.location.lng.toFixed(4)}°E · {stop.acres} ac
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Operator Job Queue */}
      <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Assigned Field Operations</h2>
        <div className="space-y-3">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="p-4 rounded-xl bg-[#0B100E] border border-white/10 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[#F3F7F4]">
                  {b.fieldName} — {b.equipmentName}
                </div>
                <div className="text-xs text-[#97A89E]">
                  Farmer: {b.farmerName} · Assigned Area: {b.assignedAcres} ac · Status: {b.status}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateBooking(b.id, { status: 'accepted' });
                    showToast(`Accepted operator assignment ${b.id}`);
                  }}
                  className="px-3 py-2 rounded-lg border border-white/15 text-xs text-[#F3F7F4] cursor-pointer"
                >
                  Accept Job
                </button>
                <button
                  type="button"
                  onClick={() => navigate('live-tracking', { bookingId: b.id })}
                  className="px-4 py-2 rounded-lg bg-[#A3E635] text-[#0B100E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Navigate & Start GPS</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AdminDashboardPage: React.FC = () => {
  const { allUsersDemo, bookings, disputes, invoices, verifyDemoUser, resolveDispute, navigate } = useAgri();
  const [resolutionText, setResolutionText] = useState('Verified GPS track; refund/adjustment processed.');

  const totalGmv = invoices.reduce((s, i) => s + i.finalAmount, 0);
  const platformRevenue = invoices.reduce((s, i) => s + i.platformFee, 0);
  const totalViolations = bookings.reduce((s, b) => s + (b.violationCount || 0), 0);

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-medium text-[#A3E635]">Platform Operations & Compliance</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
          Administrator Console
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#111916] p-4">
          <div className="text-xs text-[#97A89E]">Gross Service Volume</div>
          <div className="font-mono text-2xl font-bold text-[#F3F7F4] mt-1 tabular-nums">
            ₹{totalGmv.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111916] p-4">
          <div className="text-xs text-[#97A89E]">Platform Fee Revenue (3%)</div>
          <div className="font-mono text-2xl font-bold text-[#A3E635] mt-1 tabular-nums">
            ₹{platformRevenue.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111916] p-4">
          <div className="text-xs text-[#97A89E]">GPS Boundary Violations</div>
          <div className="font-mono text-2xl font-bold text-red-400 mt-1 tabular-nums">
            {totalViolations}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111916] p-4">
          <div className="text-xs text-[#97A89E]">Open Disputes</div>
          <div className="font-mono text-2xl font-bold text-amber-300 mt-1 tabular-nums">
            {disputes.filter((d) => d.status === 'open').length}
          </div>
        </div>
      </div>

      {/* User & KYC Verification */}
      <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">
          User Verification & Role Registry
        </h2>
        <div className="space-y-2.5">
          {allUsersDemo.map((u) => (
            <div
              key={u.uid}
              className="p-3.5 rounded-xl bg-[#0B100E] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-semibold text-[#F3F7F4]">{u.displayName}</div>
                <div className="text-[#97A89E] capitalize">
                  Role: {u.role} · {u.village}, {u.district} {u.kycDocRef ? `· Doc: ${u.kycDocRef}` : ''}
                </div>
              </div>
              {u.verified ? (
                <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                  <ShieldCheck className="w-4 h-4" /> Verified
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => verifyDemoUser(u.uid)}
                  className="px-3 py-1.5 rounded bg-[#A3E635] text-[#0B100E] font-semibold cursor-pointer"
                >
                  Approve Verification
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Boundary Violations & Dispute Resolution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">
            Live Bookings & Violation Monitor
          </h2>
          {bookings.map((b) => (
            <div key={b.id} className="p-3.5 rounded-xl bg-[#0B100E] border border-white/10 flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-semibold text-[#F3F7F4]">{b.equipmentName}</div>
                <div className="text-[#97A89E]">
                  {b.fieldName} · Violations:{' '}
                  <span className={b.violationCount > 0 ? 'text-red-400 font-bold' : 'text-emerald-400'}>
                    {b.violationCount}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('live-tracking', { bookingId: b.id })}
                className="px-3 py-1.5 rounded border border-white/15 text-[#A3E635] flex items-center gap-1 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Inspect GPS</span>
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Disputes & Refund Desk</h2>
          {disputes.map((d) => (
            <div key={d.id} className="p-4 rounded-xl bg-[#0B100E] border border-white/10 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[#A3E635]">{d.bookingId}</span>
                <span className="capitalize text-amber-300 font-semibold">{d.status}</span>
              </div>
              <p className="text-[#C2D0C7]">{d.reason}</p>
              {d.status === 'open' ? (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                    className="w-full rounded bg-[#111916] border border-white/15 px-2.5 py-1.5 text-xs text-[#F3F7F4]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveDispute(d.id, 'resolved', resolutionText)}
                      className="px-3 py-1.5 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveDispute(d.id, 'refunded', resolutionText)}
                      className="px-3 py-1.5 rounded bg-amber-500 text-[#0B100E] font-semibold cursor-pointer"
                    >
                      Issue Partial Refund
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{d.resolutionNote}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
