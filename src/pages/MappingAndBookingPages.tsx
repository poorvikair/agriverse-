import React, { useMemo, useState } from 'react';
import { CloudSun, LocateFixed, MapPin, Navigation, RotateCcw, Trash2, WifiOff } from 'lucide-react';
import { FieldBoundaryMap } from '../components/gps/FieldBoundaryMap';
import { useAgri } from '../context/AgriContext';
import { LatLng, PricingModel } from '../types';
import { calculateSmartBill, computePolygonArea } from '../utils/geospatial';

export const FarmRegistrationPage: React.FC = () => {
  const { fields, addField, navigate } = useAgri();
  const [name, setName] = useState('South Canal Paddy Block');
  const [cropType, setCropType] = useState('Paddy (Sona Masoori)');
  const [soilType, setSoilType] = useState('Alluvial Clay Loam');
  const [village, setVillage] = useState('Maddur');
  const [approxAcres, setApproxAcres] = useState(3.2);
  const [saving, setSaving] = useState(false);

  const handleQuickRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Generate an accurate initial rectangular boundary around Maddur center scaled to approxAcres
      const areaSqM = Math.max(400, approxAcres * 4046.8564);
      const sideM = Math.sqrt(areaSqM);
      const dLat = (sideM / 2 / 6378137) * (180 / Math.PI);
      const dLng = (sideM / 2 / (6378137 * Math.cos((12.5218 * Math.PI) / 180))) * (180 / Math.PI);
      const cLat = 12.5218 + (Math.random() - 0.5) * 0.004;
      const cLng = 76.8951 + (Math.random() - 0.5) * 0.004;

      const polygon: LatLng[] = [
        { lat: Number((cLat - dLat).toFixed(6)), lng: Number((cLng - dLng).toFixed(6)) },
        { lat: Number((cLat + dLat).toFixed(6)), lng: Number((cLng - dLng).toFixed(6)) },
        { lat: Number((cLat + dLat).toFixed(6)), lng: Number((cLng + dLng).toFixed(6)) },
        { lat: Number((cLat - dLat).toFixed(6)), lng: Number((cLng + dLng).toFixed(6)) },
      ];
      const computed = computePolygonArea(polygon);
      await addField({
        name,
        cropType,
        soilType,
        village,
        polygon,
        ...computed,
      });
      navigate('boundary-mapping');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-medium text-[#A3E635]">Digital Farm Passport</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
          Farm Registration
        </h1>
        <p className="text-sm text-[#97A89E] mt-1">
          Register agricultural plots with crop and soil history, then refine GPS polygon corners on the boundary map.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleQuickRegister}
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Add Agricultural Plot</h2>

          <label className="block text-xs text-[#97A89E]">
            Plot Name / Survey Reference
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4] focus:outline-none focus:border-[#A3E635]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-[#97A89E]">
              Crop Type
              <input
                type="text"
                required
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
              />
            </label>
            <label className="block text-xs text-[#97A89E]">
              Soil Type
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
              >
                <option>Alluvial Clay Loam</option>
                <option>Red Sandy Loam</option>
                <option>Black Cotton Soil</option>
                <option>Red Laterite Loam</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-[#97A89E]">
              Village
              <input
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
              />
            </label>
            <label className="block text-xs text-[#97A89E]">
              Estimated Acres
              <input
                type="number"
                min={0.25}
                step={0.25}
                value={approxAcres}
                onChange={(e) => setApproxAcres(Number(e.target.value))}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm font-mono text-[#F3F7F4]"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] cursor-pointer"
          >
            {saving ? 'Registering Plot...' : 'Register & Open Boundary Mapper'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">
            Saved Farm Passport Records ({fields.length})
          </h2>
          <div className="space-y-3">
            {fields.map((f) => (
              <div
                key={f.id}
                className="rounded-xl border border-white/10 bg-[#111916] p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#A3E635]" />
                    <span className="font-semibold text-sm text-[#F3F7F4]">{f.name}</span>
                  </div>
                  <div className="text-xs text-[#97A89E]">
                    {f.cropType} · {f.soilType} · {f.village}
                  </div>
                  {f.lastOperation && (
                    <div className="text-xs text-[#7F9187]">History: {f.lastOperation}</div>
                  )}
                </div>
                <div className="text-right space-y-1">
                  <div className="font-mono text-sm font-semibold text-[#A3E635] tabular-nums">
                    {f.areaAcres} acres ({f.areaHectares} ha)
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('booking-checkout')}
                    className="text-xs text-[#F3F7F4] underline hover:text-[#A3E635] cursor-pointer"
                  >
                    Book Service for Plot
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

export const BoundaryMappingPage: React.FC = () => {
  const { fields, addField, showToast, navigate } = useAgri();
  const [name, setName] = useState('Canal Corner Custom Plot');
  const [cropType, setCropType] = useState('Paddy');
  const [soilType, setSoilType] = useState('Clay Loam');
  const [village, setVillage] = useState('Maddur');
  const [centerOrigin, setCenterOrigin] = useState<LatLng>({ lat: 12.522, lng: 76.895 });
  const [polygon, setPolygon] = useState<LatLng[]>([
    { lat: 12.5214, lng: 76.8942 },
    { lat: 12.5226, lng: 76.8944 },
    { lat: 12.5225, lng: 76.8962 },
    { lat: 12.5213, lng: 76.8959 },
  ]);
  const [gpsStatus, setGpsStatus] = useState<string>('Interactive polygon mode ready');

  const area = useMemo(() => computePolygonArea(polygon), [polygon]);

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation unavailable in this browser; using Maddur coordinate grid.');
      return;
    }
    setGpsStatus('Acquiring device GPS fix...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setCenterOrigin(pt);
        setGpsStatus(`GPS centered at ${pt.lat}°, ${pt.lng}° (±${Math.round(pos.coords.accuracy)}m)`);
        showToast('Farm map centered on your real GPS coordinates.');
      },
      () => {
        setGpsStatus('Location permission declined; using default Mandya farmland coordinates.');
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  const handleAddGpsCorner = () => {
    if (!navigator.geolocation) {
      showToast('Use map clicks to plot boundary corners.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setPolygon((prev) => [...prev, pt]);
        showToast(`Added live GPS vertex (${pt.lat}, ${pt.lng}).`);
      },
      () => {
        showToast('Could not read GPS corner; click directly on the boundary map.');
      },
      { enableHighAccuracy: true, timeout: 5000 },
    );
  };

  const handleSavePolygon = async () => {
    if (polygon.length < 3) {
      showToast('Draw at least 3 boundary corners to calculate farm area.');
      return;
    }
    await addField({
      name,
      cropType,
      soilType,
      village,
      polygon,
      ...area,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#A3E635]">Geospatial Polygon Engine</div>
          <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
            Land Boundary Mapping
          </h1>
          <p className="text-sm text-[#97A89E] mt-1">
            Click anywhere on the grid to plot land boundary vertices, or walk corners with live GPS. Area updates automatically.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDetectGps}
            className="px-3.5 py-2 rounded-lg bg-[#16221D] border border-white/15 text-xs font-medium text-[#F3F7F4] hover:border-[#A3E635] flex items-center gap-1.5 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 text-[#A3E635]" />
            <span>Detect My GPS Location</span>
          </button>
          <button
            type="button"
            onClick={handleAddGpsCorner}
            className="px-3.5 py-2 rounded-lg bg-[#16221D] border border-white/15 text-xs font-medium text-[#F3F7F4] hover:border-[#A3E635] flex items-center gap-1.5 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5 text-[#A3E635]" />
            <span>Plot GPS Corner</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          <FieldBoundaryMap
            polygon={polygon}
            editable
            centerOrigin={centerOrigin}
            boundaryStatus="pending"
            onAddPoint={(pt) => setPolygon((prev) => [...prev, pt])}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#97A89E]">
            <span>{gpsStatus}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPolygon((prev) => prev.slice(0, -1))}
                className="px-3 py-1.5 rounded bg-[#111916] border border-white/15 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo Corner</span>
              </button>
              <button
                type="button"
                onClick={() => setPolygon([])}
                className="px-3 py-1.5 rounded bg-[#111916] border border-white/15 hover:text-red-400 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Polygon</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-white/10 bg-[#111916] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#F3F7F4]">
              Computed Geodesic Area
            </h2>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="p-2.5 rounded-lg bg-[#0B100E] border border-white/10">
                <div className="text-[11px] text-[#97A89E]">Acres</div>
                <div className="font-mono text-base font-semibold text-[#A3E635] tabular-nums">
                  {area.areaAcres}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B100E] border border-white/10">
                <div className="text-[11px] text-[#97A89E]">Hectares</div>
                <div className="font-mono text-base font-semibold text-[#F3F7F4] tabular-nums">
                  {area.areaHectares}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B100E] border border-white/10">
                <div className="text-[11px] text-[#97A89E]">Sq. Meters</div>
                <div className="font-mono text-sm font-semibold text-[#F3F7F4] tabular-nums">
                  {Math.round(area.areaSqMeters).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="text-xs text-[#97A89E] pt-1">
              Vertices plotted: <span className="font-mono text-[#F3F7F4]">{polygon.length}</span> (min 3 required)
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111916] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#F3F7F4]">Save Boundary Plot</h2>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Field Name"
              className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                placeholder="Crop"
                className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs text-[#F3F7F4]"
              />
              <input
                type="text"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                placeholder="Soil"
                className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs text-[#F3F7F4]"
              />
            </div>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="Village"
              className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs text-[#F3F7F4]"
            />
            <button
              type="button"
              onClick={() => void handleSavePolygon()}
              className="w-full py-2.5 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] cursor-pointer"
            >
              Save Field Boundary
            </button>
            <button
              type="button"
              onClick={() => navigate('booking-checkout')}
              className="w-full py-2 rounded-lg border border-white/15 text-xs text-[#F3F7F4] hover:border-[#A3E635] cursor-pointer"
            >
              Proceed to Booking ({fields.length} saved fields)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BookingCheckoutPage: React.FC = () => {
  const {
    equipment,
    fields,
    selectedEquipmentId,
    profile,
    createBooking,
    createOrUpdateInvoice,
    navigate,
  } = useAgri();

  const [eqId, setEqId] = useState(selectedEquipmentId || equipment[0].id);
  const [fieldId, setFieldId] = useState(fields[0]?.id || '');
  const [pricingModel, setPricingModel] = useState<PricingModel>('per_acre');
  const [includeOperator, setIncludeOperator] = useState(true);
  const [scheduledDate, setScheduledDate] = useState('2026-12-13');
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherInfo, setWeatherInfo] = useState<{
    suitable: boolean;
    temperatureC: number;
    windSpeedKmh: number;
    rainProbabilityPct: number;
    warnings: string[];
  } | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedEq = equipment.find((e) => e.id === eqId) || equipment[0];
  const selectedField = fields.find((f) => f.id === fieldId) || fields[0];

  const transportCharge = Math.round(selectedEq.distanceKm * 65);
  const operatorCharge =
    includeOperator && !selectedEq.operatorIncluded ? selectedEq.operatorRatePerHour * 2 : 0;

  const estimate = useMemo(() => {
    return calculateSmartBill({
      pricingModel,
      verifiedAcres: selectedField?.areaAcres || 3.5,
      elapsedMinutes: Math.round((selectedField?.areaAcres || 3.5) * 35),
      ratePerAcre: selectedEq.perAcreRate,
      hourlyRate: selectedEq.hourlyRate,
      transportCharge,
      operatorCharge,
    });
  }, [pricingModel, selectedField, selectedEq, transportCharge, operatorCharge]);

  const checkWeather = async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const pt = selectedField?.polygon[0] || { lat: 12.5218, lng: 76.8951 };
      const resp = await fetch('/api/weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: pt.lat,
          lng: pt.lng,
          operation: selectedEq.category,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Weather lookup failed');
      setWeatherInfo(data);
    } catch (err) {
      setWeatherError(err instanceof Error ? err.message : 'Unable to fetch live weather forecast');
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleConfirmBooking = async (offlineMode = false) => {
    if (!selectedField) return;
    setSubmitting(true);
    try {
      if (!offlineMode) {
        const orderResp = await fetch('/api/payments/razorpay-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountInr: estimate.advancePaid,
            bookingId: 'pending',
            stage: 'advance',
          }),
        });
        const orderData = await orderResp.json();
        await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: orderData.orderId,
            method: 'Razorpay Test Mode UPI',
            amountInr: estimate.advancePaid,
          }),
        });
      }

      const created = await createBooking(
        {
          farmerId: profile.uid,
          farmerName: profile.displayName,
          ownerId: selectedEq.ownerId,
          ownerName: selectedEq.ownerName,
          operatorId: 'op-karthik',
          operatorName: 'Karthik Shetty',
          equipmentId: selectedEq.id,
          equipmentName: selectedEq.name,
          equipmentCategory: selectedEq.category,
          workingWidthMeters: selectedEq.workingWidthMeters,
          fieldId: selectedField.id,
          fieldName: selectedField.name,
          pricingModel,
          agreedPerAcreRate: selectedEq.perAcreRate,
          agreedHourlyRate: selectedEq.hourlyRate,
          transportCharge,
          operatorCharge,
          assignedAcres: selectedField.areaAcres,
          completedAcres: 0,
          elapsedMinutes: 0,
          distanceTraveledKm: 0,
          scheduledDate,
          status: 'accepted',
          boundaryStatus: 'pending',
          violationCount: 0,
          fraudFlags: [],
          activityLog: [],
        },
        offlineMode,
      );

      if (!offlineMode) {
        createOrUpdateInvoice({
          id: `INV-${Date.now().toString().slice(-6)}`,
          bookingId: created.id,
          farmerId: profile.uid,
          farmerName: profile.displayName,
          ownerId: selectedEq.ownerId,
          ownerName: selectedEq.ownerName,
          equipmentName: selectedEq.name,
          fieldName: selectedField.name,
          pricingModel,
          assignedAcres: selectedField.areaAcres,
          verifiedAcres: 0,
          ratePerAcre: selectedEq.perAcreRate,
          hourlyCharge: 0,
          transportCharge,
          operatorCharge,
          platformFee: estimate.platformFee,
          finalAmount: estimate.finalAmount,
          advancePaid: estimate.advancePaid,
          balanceDue: estimate.balanceDue,
          paymentMethod: 'Razorpay Test Mode (Advance 20%)',
          paymentStatus: 'advance_paid',
          createdAt: new Date().toISOString().slice(0, 10),
        });
        navigate('live-tracking', { bookingId: created.id });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-medium text-[#A3E635]">Smart Dispatch & Checkout</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
          Book Equipment & Operator
        </h1>
        <p className="text-sm text-[#97A89E] mt-1">
          Pay 20% advance now. Final settlement adjusts automatically to the actual GPS-verified land area covered.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">1. Select Field & Machinery</h2>

            <label className="block text-xs text-[#97A89E]">
              Registered Farm Field
              <select
                value={fieldId}
                onChange={(e) => setFieldId(e.target.value)}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2.5 text-sm text-[#F3F7F4]"
              >
                {fields.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} — {f.areaAcres} acres ({f.cropType})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-[#97A89E]">
              Agricultural Machinery
              <select
                value={eqId}
                onChange={(e) => setEqId(e.target.value)}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2.5 text-sm text-[#F3F7F4]"
              >
                {equipment.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.name} ({eq.category}) — ₹{eq.perAcreRate}/ac · {eq.distanceKm} km
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs text-[#97A89E]">
                Scheduled Service Date
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm font-mono text-[#F3F7F4]"
                />
              </label>

              <label className="flex items-center gap-2.5 pt-5 text-xs text-[#F3F7F4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeOperator}
                  onChange={(e) => setIncludeOperator(e.target.checked)}
                  className="accent-[#A3E635] w-4 h-4"
                />
                <span>Include Verified Machine Operator</span>
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">2. Choose Pricing Model</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: 'per_acre',
                    title: 'Per-Acre (Default)',
                    desc: 'Pay strictly for unique verified acres covered.',
                  },
                  {
                    id: 'hourly',
                    title: 'Hourly Rental',
                    desc: 'Billed on actual GPS-verified engine runtime.',
                  },
                  {
                    id: 'hybrid',
                    title: 'Hybrid Policy',
                    desc: 'Base hourly minimum + 75% verified acre rate.',
                  },
                ] as const
              ).map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPricingModel(pm.id)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    pricingModel === pm.id
                      ? 'bg-[#16221D] border-[#A3E635] text-[#F3F7F4]'
                      : 'bg-[#0B100E] border-white/10 text-[#97A89E]'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#F3F7F4]">{pm.title}</div>
                  <div className="text-xs mt-1 text-[#7F9187]">{pm.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Weather-Based Booking Check */}
          <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CloudSun className="w-4 h-4 text-[#A3E635]" />
                <h2 className="font-display text-base font-semibold text-[#F3F7F4]">
                  Weather-Based Booking Suitability
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void checkWeather()}
                disabled={weatherLoading}
                className="px-3.5 py-1.5 rounded-lg bg-[#16221D] border border-white/15 text-xs font-medium text-[#A3E635] cursor-pointer"
              >
                {weatherLoading ? 'Checking Forecast...' : 'Check Field Weather'}
              </button>
            </div>

            {weatherError && <div className="text-xs text-amber-300">{weatherError}</div>}
            {weatherInfo && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  weatherInfo.suitable
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                }`}
              >
                <div className="font-semibold">
                  {weatherInfo.suitable
                    ? `Suitable Conditions for ${selectedEq.category}`
                    : `Weather Advisory for ${selectedEq.category}`}
                </div>
                <div className="font-mono tabular-nums">
                  Temp {weatherInfo.temperatureC}°C · Wind {weatherInfo.windSpeedKmh} km/h · Rain Chance {weatherInfo.rainProbabilityPct}%
                </div>
                {weatherInfo.warnings.map((w, i) => (
                  <div key={i}>{w}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Transparent Bill Estimate & Checkout */}
        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Live Estimated Bill</h2>

          <div className="space-y-2.5 text-xs border-b border-white/10 pb-4">
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Assigned Boundary Area</span>
              <span className="font-mono text-[#F3F7F4] tabular-nums">{selectedField?.areaAcres || 0} acres</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Estimated Area Charge</span>
              <span className="font-mono text-[#F3F7F4] tabular-nums">₹{estimate.areaCharge.toLocaleString('en-IN')}</span>
            </div>
            {estimate.hourlyCharge > 0 && (
              <div className="flex justify-between">
                <span className="text-[#97A89E]">Hourly Usage Charge</span>
                <span className="font-mono text-[#F3F7F4] tabular-nums">₹{estimate.hourlyCharge.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Equipment Transport ({selectedEq.distanceKm} km)</span>
              <span className="font-mono text-[#F3F7F4] tabular-nums">₹{transportCharge.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Operator Charge</span>
              <span className="font-mono text-[#F3F7F4] tabular-nums">₹{operatorCharge.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Platform & GPS Audit Fee (3%)</span>
              <span className="font-mono text-[#F3F7F4] tabular-nums">₹{estimate.platformFee.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-semibold text-[#F3F7F4]">Max Estimated Total</span>
              <span className="font-mono text-2xl font-bold text-[#A3E635] tabular-nums">
                ₹{estimate.finalAmount.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-xs text-[#97A89E]">
              <span>20% Advance Due Now (Test Mode)</span>
              <span className="font-mono text-[#F3F7F4] tabular-nums">₹{estimate.advancePaid.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmBooking(false)}
              className="w-full py-3 px-4 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] cursor-pointer"
            >
              {submitting ? 'Processing Test Payment...' : `Pay ₹${estimate.advancePaid} Advance & Launch Live GPS`}
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmBooking(true)}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B100E] border border-white/15 text-xs font-medium text-[#97A89E] hover:text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <WifiOff className="w-3.5 h-3.5" />
              <span>Save Request Offline (Weak Signal Mode)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
