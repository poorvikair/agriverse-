import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  LocateFixed,
  Pause,
  Play,
  Printer,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { FieldBoundaryMap } from '../components/gps/FieldBoundaryMap';
import { LiveField3DScene } from '../components/three/LiveField3DScene';
import { useAgri } from '../context/AgriContext';
import { ASSET_IMAGES } from '../data/seedData';
import { BoundaryStatus, GpsActivityEntry, LatLng } from '../types';
import {
  calculateSmartBill,
  CoverageGridEngine,
  detectGpsAnomaly,
  getPolygonCenter,
  haversineDistanceKm,
  pointInPolygon,
} from '../utils/geospatial';

export const LiveGpsTrackingPage: React.FC = () => {
  const {
    bookings,
    fields,
    selectedBookingId,
    updateBooking,
    addNotification,
    profile,
    navigate,
    showToast,
  } = useAgri();

  const booking = bookings.find((b) => b.id === selectedBookingId) || bookings[0];
  const field = fields.find((f) => f.id === booking?.fieldId) || fields[0];
  const polygon = field.polygon;

  const [gpsMode, setGpsMode] = useState<'simulated' | 'real'>('simulated');
  const [running, setRunning] = useState(false);
  const [boundaryStatus, setBoundaryStatus] = useState<BoundaryStatus>(
    booking?.boundaryStatus || 'pending',
  );
  const [operatorPos, setOperatorPos] = useState<LatLng>(() => getPolygonCenter(polygon));
  const [pathTrail, setPathTrail] = useState<LatLng[]>(() => [getPolygonCenter(polygon)]);
  const [coveredBoxes, setCoveredBoxes] = useState<Array<{ x: number; y: number; w: number; h: number }>>([]);
  const [completedAcres, setCompletedAcres] = useState(booking?.completedAcres || 0);
  const [completionPct, setCompletionPct] = useState(
    booking ? Math.round((booking.completedAcres / booking.assignedAcres) * 100) : 0,
  );
  const [distanceKm, setDistanceKm] = useState(booking?.distanceTraveledKm || 0);
  const [elapsedSec, setElapsedSec] = useState((booking?.elapsedMinutes || 0) * 60);
  const [activityLog, setActivityLog] = useState<GpsActivityEntry[]>(booking?.activityLog || []);
  const [fraudNotice, setFraudNotice] = useState<string | null>(null);

  const engineRef = useRef<CoverageGridEngine | null>(null);
  const stepIndexRef = useRef(0);
  const prevPingRef = useRef<{ lat: number; lng: number; timeMs: number } | null>(null);

  // Build serpentine path waypoints inside the polygon for realistic simulated GPS demonstration
  const serpentineWaypoints = useMemo(() => {
    if (polygon.length < 3) return [];
    const lats = polygon.map((p) => p.lat);
    const lngs = polygon.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const pts: LatLng[] = [];
    const rows = 8;
    const cols = 10;
    for (let r = 0; r < rows; r++) {
      const lat = minLat + ((r + 0.5) / rows) * (maxLat - minLat);
      for (let c = 0; c < cols; c++) {
        const colIdx = r % 2 === 0 ? c : cols - 1 - c;
        const lng = minLng + ((colIdx + 0.5) / cols) * (maxLng - minLng);
        const candidate = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
        if (pointInPolygon(candidate, polygon)) {
          pts.push(candidate);
        }
      }
    }
    return pts.length > 0 ? pts : [getPolygonCenter(polygon)];
  }, [polygon]);

  useEffect(() => {
    engineRef.current = new CoverageGridEngine(polygon, field.areaAcres, 5);
    // Pre-seed initial coverage boxes proportionally if booking already had completedAcres
    if (booking && booking.completedAcres > 0 && serpentineWaypoints.length > 0) {
      const ratio = Math.min(0.85, booking.completedAcres / booking.assignedAcres);
      const count = Math.floor(serpentineWaypoints.length * ratio);
      for (let i = 1; i < count; i++) {
        engineRef.current.stampSegment(
          serpentineWaypoints[i - 1],
          serpentineWaypoints[i],
          booking.workingWidthMeters || 2.4,
        );
      }
      stepIndexRef.current = count;
      const metrics = engineRef.current.getMetrics();
      setCoveredBoxes(engineRef.current.getCoveredNormalizedBoxes());
      setCompletedAcres(metrics.completedAcres);
      setCompletionPct(metrics.completionPercent);
    }
  }, [polygon, field.areaAcres]);

  const processIncomingPing = (nextPt: LatLng, noteOverride?: string) => {
    const nowMs = Date.now();
    const isDrone = booking?.equipmentCategory === 'Drone Sprayer';
    const anomaly = detectGpsAnomaly(prevPingRef.current, { ...nextPt, timeMs: nowMs }, isDrone);

    if (anomaly.suspicious) {
      const msg = anomaly.reason || 'Suspicious GPS anomaly blocked';
      setFraudNotice(msg);
      const entry: GpsActivityEntry = {
        id: `log-${nowMs}`,
        lat: nextPt.lat,
        lng: nextPt.lng,
        speedKmh: anomaly.speedKmh,
        insideBoundary: pointInPolygon(nextPt, polygon),
        timestamp: new Date().toLocaleTimeString(),
        eventType: 'fraud_alert',
        note: msg,
      };
      setActivityLog((prev) => [entry, ...prev].slice(0, 40));
      addNotification({
        userId: profile.uid,
        title: 'GPS Fraud Prevention Alert',
        message: msg,
        category: 'boundary',
      });
      return;
    }

    const inside = pointInPolygon(nextPt, polygon);
    const nextStatus: BoundaryStatus = inside ? 'inside' : 'outside';
    setBoundaryStatus(nextStatus);

    const prevPos = prevPingRef.current || operatorPos;
    const segDist = haversineDistanceKm(prevPos, nextPt);
    setDistanceKm((d) => Math.round((d + segDist) * 100) / 100);

    if (inside && engineRef.current) {
      engineRef.current.stampSegment(prevPos, nextPt, booking?.workingWidthMeters || 2.5);
      const metrics = engineRef.current.getMetrics();
      setCompletedAcres(metrics.completedAcres);
      setCompletionPct(metrics.completionPercent);
      setCoveredBoxes(engineRef.current.getCoveredNormalizedBoxes());
    }

    setOperatorPos(nextPt);
    setPathTrail((prev) => [...prev, nextPt].slice(-120));
    prevPingRef.current = { ...nextPt, timeMs: nowMs };

    if (!inside) {
      const vEntry: GpsActivityEntry = {
        id: `viol-${nowMs}`,
        lat: nextPt.lat,
        lng: nextPt.lng,
        speedKmh: anomaly.speedKmh || 8.2,
        insideBoundary: false,
        timestamp: new Date().toLocaleTimeString(),
        eventType: 'violation',
        note: noteOverride || 'OUTSIDE BOUNDARY: Operator crossed assigned land perimeter.',
      };
      setActivityLog((prev) => [vEntry, ...prev].slice(0, 40));
      addNotification({
        userId: profile.uid,
        title: 'Boundary Violation Detected',
        message: `Operator moved outside ${field.name} at ${nextPt.lat}, ${nextPt.lng}.`,
        category: 'boundary',
      });
      if (booking) {
        updateBooking(booking.id, {
          boundaryStatus: 'outside',
          violationCount: (booking.violationCount || 0) + 1,
        });
      }
    } else if (noteOverride) {
      setActivityLog((prev) => [
        {
          id: `ping-${nowMs}`,
          lat: nextPt.lat,
          lng: nextPt.lng,
          speedKmh: anomaly.speedKmh || 7.5,
          insideBoundary: true,
          timestamp: new Date().toLocaleTimeString(),
          eventType: 'ping',
          note: noteOverride,
        },
        ...prev,
      ]);
    }
  };

  // Simulated GPS timer OR Real GPS watcher
  useEffect(() => {
    if (!running) return;

    const secTimer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    if (gpsMode === 'simulated') {
      const simTimer = window.setInterval(() => {
        const idx = stepIndexRef.current;
        if (idx >= serpentineWaypoints.length) {
          setRunning(false);
          showToast('Simulated field pass reached 100% of planned waypoints.');
          return;
        }
        const target = serpentineWaypoints[idx];
        stepIndexRef.current = idx + 1;
        processIncomingPing(target);
      }, 900);

      return () => {
        clearInterval(secTimer);
        clearInterval(simTimer);
      };
    }

    if (!navigator.geolocation) {
      showToast('Browser Geolocation unavailable; switched to Simulated GPS mode.');
      setGpsMode('simulated');
      return () => clearInterval(secTimer);
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        processIncomingPing({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {
        showToast('Real GPS signal unavailable indoors; switch to Simulated GPS mode for demo.');
      },
      { enableHighAccuracy: true, maximumAge: 1000 },
    );

    return () => {
      clearInterval(secTimer);
      navigator.geolocation.clearWatch(watchId);
    };
  }, [running, gpsMode, serpentineWaypoints]);

  const handleStartSession = () => {
    setFraudNotice(null);
    setRunning(true);
    const startPt = serpentineWaypoints[stepIndexRef.current] || getPolygonCenter(polygon);
    prevPingRef.current = { ...startPt, timeMs: Date.now() - 2500 };
    processIncomingPing(startPt, 'Service session started inside assigned field.');
    if (booking) {
      updateBooking(booking.id, { status: 'in_progress', boundaryStatus: 'inside' });
    }
  };

  const handleStopAndVerify = () => {
    setRunning(false);
    if (booking) {
      updateBooking(booking.id, {
        status: 'completed',
        completedAcres,
        elapsedMinutes: Math.max(1, Math.round(elapsedSec / 60)),
        distanceTraveledKm: distanceKm,
        boundaryStatus,
        activityLog,
      });
    }
    showToast(`Session stopped. Verified ${completedAcres} acres recorded.`);
    navigate('work-verification', { bookingId: booking?.id });
  };

  const triggerBoundaryViolation = () => {
    const maxLat = Math.max(...polygon.map((p) => p.lat));
    const maxLng = Math.max(...polygon.map((p) => p.lng));
    // Move ~35m outside north-east corner (realistic tractor speed)
    prevPingRef.current = { ...operatorPos, timeMs: Date.now() - 15000 };
    processIncomingPing(
      { lat: Number((maxLat + 0.00035).toFixed(6)), lng: Number((maxLng + 0.00035).toFixed(6)) },
      'Boundary Violation Test: Tractor crossed 38m outside northeast bund.',
    );
  };

  const triggerGpsSpoof = () => {
    prevPingRef.current = { ...operatorPos, timeMs: Date.now() - 1000 };
    processIncomingPing({
      lat: Number((operatorPos.lat + 0.012).toFixed(6)),
      lng: Number((operatorPos.lng + 0.012).toFixed(6)),
    });
  };

  const liveEst = booking
    ? calculateSmartBill({
        pricingModel: booking.pricingModel,
        verifiedAcres: completedAcres,
        elapsedMinutes: Math.max(1, Math.round(elapsedSec / 60)),
        ratePerAcre: booking.agreedPerAcreRate,
        hourlyRate: booking.agreedHourlyRate,
        transportCharge: booking.transportCharge,
        operatorCharge: booking.operatorCharge,
      })
    : null;

  const remainingAcres = Math.max(0, Math.round((field.areaAcres - completedAcres) * 1000) / 1000);
  const violationsOnly = activityLog.filter((l) => l.eventType === 'violation');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#A3E635]">
            Live GPS Field Boundary System · {gpsMode === 'simulated' ? 'Simulated GPS Demo Mode' : 'Live Device GPS Mode'}
          </div>
          <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
            {field.name} — {booking?.equipmentName || 'Field Operation'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#111916] p-1 rounded-lg border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setGpsMode('simulated')}
              className={`px-3 py-1.5 rounded-md cursor-pointer ${
                gpsMode === 'simulated' ? 'bg-[#A3E635] text-[#0B100E] font-semibold' : 'text-[#97A89E]'
              }`}
            >
              Simulated GPS
            </button>
            <button
              type="button"
              onClick={() => setGpsMode('real')}
              className={`px-3 py-1.5 rounded-md flex items-center gap-1 cursor-pointer ${
                gpsMode === 'real' ? 'bg-[#A3E635] text-[#0B100E] font-semibold' : 'text-[#97A89E]'
              }`}
            >
              <LocateFixed className="w-3 h-3" />
              <span>Real Device GPS</span>
            </button>
          </div>

          {!running ? (
            <button
              type="button"
              onClick={handleStartSession}
              className="px-4 py-2 rounded-lg bg-[#A3E635] text-[#0B100E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start GPS Session</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setRunning(false)}
              className="px-4 py-2 rounded-lg bg-[#16221D] border border-white/15 text-xs font-semibold text-[#F3F7F4] flex items-center gap-1.5 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 text-[#A3E635]" />
              <span>Pause</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleStopAndVerify}
            className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" />
            <span>Complete & Bill</span>
          </button>
        </div>
      </div>

      {/* Red Boundary Violation Warning Banner */}
      {boundaryStatus === 'outside' && (
        <div className="p-4 rounded-xl bg-red-600/20 border-2 border-red-500 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-red-400 shrink-0" />
            <div>
              <div className="text-sm font-bold text-red-300">
                OUTSIDE BOUNDARY — Violation Alert Triggered
              </div>
              <div className="text-xs text-red-200">
                Operator moved outside {field.name} at {operatorPos.lat}°, {operatorPos.lng}°. Area outside boundary is excluded from billing.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const c = getPolygonCenter(polygon);
              processIncomingPing(c, 'Operator returned inside assigned boundary.');
            }}
            className="px-3.5 py-2 rounded-lg bg-red-500 text-white text-xs font-semibold cursor-pointer"
          >
            Return Inside Boundary
          </button>
        </div>
      )}

      {fraudNotice && (
        <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/50 flex items-center gap-3 text-xs text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
          <span>
            <strong>GPS Fraud Prevention Blocked Ping:</strong> {fraudNotice}
          </span>
        </div>
      )}

      {/* Separated Location Status vs Work Coverage Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-xl border border-white/10 bg-[#111916]">
          <div className="text-[11px] text-[#97A89E]">Location Status</div>
          <div
            className={`text-sm font-bold mt-1 ${
              boundaryStatus === 'inside'
                ? 'text-emerald-400'
                : boundaryStatus === 'outside'
                  ? 'text-red-400'
                  : 'text-amber-300'
            }`}
          >
            {boundaryStatus === 'inside'
              ? 'INSIDE BOUNDARY'
              : boundaryStatus === 'outside'
                ? 'OUTSIDE BOUNDARY'
                : 'PRE-START (RED)'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-white/10 bg-[#111916]">
          <div className="text-[11px] text-[#97A89E]">Work Coverage</div>
          <div className="font-mono text-lg font-bold text-[#A3E635] tabular-nums mt-0.5">
            {completionPct}%
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-white/10 bg-[#111916]">
          <div className="text-[11px] text-[#97A89E]">Completed Area</div>
          <div className="font-mono text-base font-semibold text-[#F3F7F4] tabular-nums mt-0.5">
            {completedAcres} / {field.areaAcres} ac
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-white/10 bg-[#111916]">
          <div className="text-[11px] text-[#97A89E]">Remaining Area</div>
          <div className="font-mono text-base font-semibold text-[#F3F7F4] tabular-nums mt-0.5">
            {remainingAcres} ac
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-white/10 bg-[#111916]">
          <div className="text-[11px] text-[#97A89E]">Distance / Duration</div>
          <div className="font-mono text-sm font-semibold text-[#F3F7F4] tabular-nums mt-1">
            {distanceKm} km · {Math.floor(elapsedSec / 60)}m {elapsedSec % 60}s
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-white/10 bg-[#111916]">
          <div className="text-[11px] text-[#97A89E]">Live Estimated Bill</div>
          <div className="font-mono text-base font-bold text-[#A3E635] tabular-nums mt-0.5">
            ₹{liveEst?.finalAmount.toLocaleString('en-IN') || 0}
          </div>
        </div>
      </div>

      {/* Synchronized 2D Boundary Map + 3D Field Twin */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-3">
          <FieldBoundaryMap
            polygon={polygon}
            operatorPos={operatorPos}
            boundaryStatus={boundaryStatus}
            pathTrail={pathTrail}
            coveredBoxes={coveredBoxes}
            violations={violationsOnly}
          />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={triggerBoundaryViolation}
              className="px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 hover:bg-red-500/25 cursor-pointer"
            >
              Simulate Boundary Violation
            </button>
            <button
              type="button"
              onClick={triggerGpsSpoof}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 cursor-pointer"
            >
              Test GPS Spoof Fraud Check
            </button>
            <span className="font-mono text-[#97A89E] ml-auto tabular-nums">
              GPS: {operatorPos.lat.toFixed(5)}°, {operatorPos.lng.toFixed(5)}°
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <LiveField3DScene
            polygon={polygon}
            operatorPos={operatorPos}
            boundaryStatus={boundaryStatus}
            coveredBoxes={coveredBoxes}
            isDrone={booking?.equipmentCategory === 'Drone Sprayer'}
          />

          <div className="rounded-xl border border-white/10 bg-[#111916] p-4 space-y-2 max-h-48 overflow-y-auto">
            <div className="text-xs font-semibold text-[#F3F7F4]">Service Activity & Violation Log</div>
            {activityLog.length === 0 ? (
              <div className="text-xs text-[#7F9187]">Press "Start GPS Session" to record live telemetry.</div>
            ) : (
              activityLog.map((log) => (
                <div
                  key={log.id}
                  className="text-xs py-1.5 border-t border-white/10 flex items-start justify-between gap-3"
                >
                  <span
                    className={
                      log.eventType === 'violation'
                        ? 'text-red-300'
                        : log.eventType === 'fraud_alert'
                          ? 'text-amber-300'
                          : 'text-[#C2D0C7]'
                    }
                  >
                    {log.note || 'Verified swath ping inside boundary'}
                  </span>
                  <span className="font-mono text-[11px] text-[#7F9187] shrink-0 tabular-nums">
                    {log.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const WorkVerificationPage: React.FC = () => {
  const {
    bookings,
    selectedBookingId,
    updateBooking,
    createOrUpdateInvoice,
    addReview,
    profile,
    navigate,
  } = useAgri();
  const booking = bookings.find((b) => b.id === selectedBookingId) || bookings[0];
  const [verifiedAcres, setVerifiedAcres] = useState(booking?.completedAcres || 3.5);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('Accurate boundary coverage with clean soil finish.');
  const [splitPct, setSplitPct] = useState(50);

  if (!booking) return null;

  const bill = calculateSmartBill({
    pricingModel: booking.pricingModel,
    verifiedAcres,
    elapsedMinutes: booking.elapsedMinutes || 60,
    ratePerAcre: booking.agreedPerAcreRate,
    hourlyRate: booking.agreedHourlyRate,
    transportCharge: booking.transportCharge,
    operatorCharge: booking.operatorCharge,
  });

  const handleApprove = () => {
    updateBooking(booking.id, {
      completedAcres: verifiedAcres,
      status: 'approved',
    });
    createOrUpdateInvoice({
      id: `INV-${Date.now().toString().slice(-6)}`,
      bookingId: booking.id,
      farmerId: booking.farmerId,
      farmerName: booking.farmerName,
      ownerId: booking.ownerId,
      ownerName: booking.ownerName,
      equipmentName: booking.equipmentName,
      fieldName: booking.fieldName,
      pricingModel: booking.pricingModel,
      assignedAcres: booking.assignedAcres,
      verifiedAcres,
      ratePerAcre: booking.agreedPerAcreRate,
      hourlyCharge: bill.hourlyCharge,
      transportCharge: booking.transportCharge,
      operatorCharge: booking.operatorCharge,
      platformFee: bill.platformFee,
      finalAmount: bill.finalAmount,
      advancePaid: bill.advancePaid,
      balanceDue: bill.balanceDue,
      paymentMethod: 'Pending Final Settlement',
      paymentStatus: 'advance_paid',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    addReview({
      bookingId: booking.id,
      equipmentId: booking.equipmentId,
      farmerId: profile.uid,
      reviewerName: profile.displayName,
      rating,
      comment,
    });
    navigate('smart-billing', { bookingId: booking.id });
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-medium text-[#A3E635]">Completion Audit & Sign-Off</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
          Work Completion Verification
        </h1>
        <p className="text-sm text-[#97A89E] mt-1">
          Inspect field coverage, adjust manually if GPS signal drifted under tree canopy, and approve final billable acreage.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">
              Before & After Field Inspection
            </h2>
            <span className="font-mono text-xs text-[#A3E635]">{splitPct}%</span>
          </div>
          <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-white/10">
            <img
              src={ASSET_IMAGES.hero}
              alt="After service field completion"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${splitPct}%` }}>
              <img
                src={ASSET_IMAGES.beforeAfter}
                alt="Before service aerial field view"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover max-w-none"
                style={{ width: '680px' }}
              />
            </div>
            <div className="absolute inset-y-0 w-0.5 bg-[#A3E635]" style={{ left: `${splitPct}%` }} />
          </div>
          <input
            type="range"
            min={10}
            max={90}
            value={splitPct}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            className="w-full accent-[#A3E635]"
          />
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Verify Covered Acreage</h2>
          <div className="text-xs text-[#97A89E]">
            Assigned Land: <span className="font-mono text-[#F3F7F4]">{booking.assignedAcres} acres</span> ·
            GPS Detected: <span className="font-mono text-[#A3E635]">{booking.completedAcres} acres</span>
          </div>

          <label className="block text-xs text-[#97A89E]">
            Manual Verification Adjustment (Acres)
            <input
              type="range"
              min={0.1}
              max={booking.assignedAcres}
              step={0.05}
              value={verifiedAcres}
              onChange={(e) => setVerifiedAcres(Number(e.target.value))}
              className="mt-2 w-full accent-[#A3E635]"
            />
            <div className="font-mono text-lg font-bold text-[#A3E635] mt-1 tabular-nums">
              {verifiedAcres} acres verified → ₹{bill.finalAmount.toLocaleString('en-IN')}
            </div>
          </label>

          <div className="pt-3 border-t border-white/10 space-y-3">
            <label className="block text-xs text-[#97A89E]">
              Rate Operator & Equipment (1–5)
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-sm text-[#F3F7F4]"
              >
                <option value={5}>5 ★ — Excellent precision</option>
                <option value={4}>4 ★ — Good work</option>
                <option value={3}>3 ★ — Average</option>
                <option value={2}>2 ★ — Needs improvement</option>
              </select>
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs text-[#F3F7F4]"
            />
          </div>

          <button
            type="button"
            onClick={handleApprove}
            className="w-full py-3 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Approve Work & Proceed to Smart Billing</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const SmartBillingPage: React.FC = () => {
  const { invoices, selectedInvoiceId, createOrUpdateInvoice, raiseDispute, showToast, navigate } =
    useAgri();
  const inv = invoices.find((i) => i.id === selectedInvoiceId) || invoices[0];
  const [paying, setPaying] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');

  if (!inv) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#111916] p-8 text-center">
        <p className="text-sm text-[#97A89E]">No invoices generated yet.</p>
      </div>
    );
  }

  const areaBill = Math.round(inv.verifiedAcres * inv.ratePerAcre);

  const handleSettleRazorpay = async () => {
    setPaying(true);
    try {
      const orderResp = await fetch('/api/payments/razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountInr: inv.balanceDue,
          bookingId: inv.bookingId,
          stage: 'final',
        }),
      });
      const orderData = await orderResp.json();
      await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderData.orderId,
          method: 'Razorpay Test Mode UPI',
          amountInr: inv.balanceDue,
        }),
      });
      createOrUpdateInvoice({
        ...inv,
        paymentStatus: 'settled',
        balanceDue: 0,
        paymentMethod: 'Razorpay Test Mode (Settled)',
      });
      showToast(`Invoice ${inv.id} settled cleanly.`);
      navigate('digital-invoices', { invoiceId: inv.id });
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-medium text-[#A3E635]">Smart Area-Based Billing Engine</div>
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4] mt-1">
          Transparent Settlement — {inv.id}
        </h1>
        <p className="text-sm text-[#97A89E] mt-1">
          Final Amount = Verified Completed Area × Agreed Rate + Approved Additional Charges. Overlapping passes are excluded.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-white/10">
            <div>
              <div className="text-xs text-[#97A89E]">Equipment & Plot</div>
              <div className="text-base font-semibold text-[#F3F7F4]">
                {inv.equipmentName} · {inv.fieldName}
              </div>
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded bg-[#16221D] text-[#A3E635] uppercase">
              {inv.paymentStatus.replace('_', ' ')}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-[#0B100E] border border-white/10 space-y-1">
            <div className="text-xs text-[#97A89E]">Verified Area Calculation</div>
            <div className="font-mono text-sm text-[#F3F7F4] tabular-nums">
              {inv.verifiedAcres} verified acres (of {inv.assignedAcres} assigned) × ₹
              {inv.ratePerAcre.toLocaleString('en-IN')}/acre ={' '}
              <span className="text-[#A3E635] font-bold">₹{areaBill.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Verified Area Charge</span>
              <span className="font-mono tabular-nums">₹{areaBill.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Hourly Component ({inv.pricingModel})</span>
              <span className="font-mono tabular-nums">₹{inv.hourlyCharge.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Transport & Mobilization</span>
              <span className="font-mono tabular-nums">₹{inv.transportCharge.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Operator Allowance</span>
              <span className="font-mono tabular-nums">₹{inv.operatorCharge.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#97A89E]">Transparent Platform Fee (3%)</span>
              <span className="font-mono tabular-nums">₹{inv.platformFee.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/10 text-sm font-semibold">
              <span>Final Verified Total</span>
              <span className="font-mono text-[#F3F7F4] tabular-nums">₹{inv.finalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-[#97A89E]">
              <span>Advance Paid</span>
              <span className="font-mono tabular-nums">- ₹{inv.advancePaid.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/10 text-base font-bold">
              <span>Balance Payable</span>
              <span className="font-mono text-[#A3E635] tabular-nums">₹{inv.balanceDue.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F3F7F4]">Final Payment Settlement</h2>
            {inv.paymentStatus === 'settled' ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
                Payment settled cleanly via {inv.paymentMethod}. Download your digital invoice anytime.
              </div>
            ) : (
              <button
                type="button"
                disabled={paying}
                onClick={() => void handleSettleRazorpay()}
                className="w-full py-3 rounded-lg bg-[#A3E635] text-[#0B100E] text-sm font-semibold hover:bg-[#bef264] cursor-pointer"
              >
                {paying
                  ? 'Completing Razorpay Test Mode...'
                  : `Pay Balance ₹${inv.balanceDue.toLocaleString('en-IN')} (Razorpay Test Mode)`}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('digital-invoices', { invoiceId: inv.id })}
              className="w-full py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F3F7F4] hover:border-[#A3E635] cursor-pointer"
            >
              View Digital Invoice
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111916] p-6 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F3F7F4]">Raise Coverage / Billing Dispute</h3>
            <textarea
              rows={2}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Describe GPS overlap or unworked boundary area..."
              className="w-full rounded-lg bg-[#0B100E] border border-white/15 px-3 py-2 text-xs text-[#F3F7F4]"
            />
            <button
              type="button"
              onClick={() => {
                if (!disputeReason.trim()) return;
                raiseDispute(inv.bookingId, disputeReason.trim());
                setDisputeReason('');
              }}
              className="px-4 py-2 rounded-lg bg-red-500/15 border border-red-500/40 text-xs font-medium text-red-300 cursor-pointer"
            >
              Submit Dispute for Admin Audit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PaymentHistoryPage: React.FC = () => {
  const { invoices, navigate } = useAgri();
  const [statusFilter, setStatusFilter] = useState<'all' | 'advance_paid' | 'settled' | 'refunded'>('all');

  const rows = invoices.filter((i) => statusFilter === 'all' || i.paymentStatus === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3F7F4]">Payment History</h1>
          <p className="text-sm text-[#97A89E] mt-1">
            Audit trail of advance bookings, verified final settlements, and refunds.
          </p>
        </div>
        <div className="flex gap-1 bg-[#111916] p-1 rounded-lg border border-white/10 text-xs">
          {(['all', 'advance_paid', 'settled', 'refunded'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md capitalize cursor-pointer ${
                statusFilter === st ? 'bg-[#A3E635] text-[#0B100E] font-semibold' : 'text-[#97A89E]'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111916] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[#97A89E]">
            <tr>
              <th className="py-3 px-4">Invoice ID</th>
              <th className="py-3 px-4">Field & Equipment</th>
              <th className="py-3 px-4 text-right">Verified Acres</th>
              <th className="py-3 px-4 text-right">Final Amount</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((inv) => (
              <tr key={inv.id} className="border-b border-white/5 hover:bg-[#16221D]/40">
                <td className="py-3 px-4 font-mono text-[#A3E635]">{inv.id}</td>
                <td className="py-3 px-4">
                  <div className="font-medium text-[#F3F7F4]">{inv.equipmentName}</div>
                  <div className="text-[#7F9187]">{inv.fieldName} · {inv.createdAt}</div>
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">{inv.verifiedAcres} ac</td>
                <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                  ₹{inv.finalAmount.toLocaleString('en-IN')}
                </td>
                <td className="py-3 px-4 capitalize text-[#C2D0C7]">{inv.paymentStatus.replace('_', ' ')}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => navigate('digital-invoices', { invoiceId: inv.id })}
                    className="text-[#A3E635] hover:underline cursor-pointer"
                  >
                    Open Invoice
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DigitalInvoicesPage: React.FC = () => {
  const { invoices, selectedInvoiceId, showToast } = useAgri();
  const inv = invoices.find((i) => i.id === selectedInvoiceId) || invoices[0];

  if (!inv) return null;

  const downloadInvoiceText = () => {
    const content = [
      'AGRIVERSE SMART AGRICULTURAL SERVICE INVOICE',
      '==============================================',
      `Invoice Number : ${inv.id}`,
      `Date           : ${inv.createdAt}`,
      `Farmer         : ${inv.farmerName}`,
      `Equipment Owner: ${inv.ownerName}`,
      `Machinery      : ${inv.equipmentName}`,
      `Field Plot     : ${inv.fieldName}`,
      `Pricing Model  : ${inv.pricingModel}`,
      `Assigned Acres : ${inv.assignedAcres}`,
      `Verified Acres : ${inv.verifiedAcres}`,
      `Rate Per Acre  : INR ${inv.ratePerAcre}`,
      `Transport Fee  : INR ${inv.transportCharge}`,
      `Operator Fee   : INR ${inv.operatorCharge}`,
      `Platform Fee   : INR ${inv.platformFee}`,
      `Final Amount   : INR ${inv.finalAmount}`,
      `Advance Paid   : INR ${inv.advancePaid}`,
      `Balance Due    : INR ${inv.balanceDue}`,
      `Status         : ${inv.paymentStatus.toUpperCase()}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${inv.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${inv.id}.txt`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-[#F3F7F4]">Digital Invoice</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg border border-white/15 bg-[#111916] text-xs font-medium text-[#F3F7F4] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={downloadInvoiceText}
            className="px-4 py-2 rounded-lg bg-[#A3E635] text-[#0B100E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Receipt</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-white/15 bg-[#111916] p-8 space-y-6">
        <div className="flex flex-wrap justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="font-display text-2xl font-bold text-[#F3F7F4]">AgriVerse</div>
            <div className="text-xs text-[#97A89E]">GPS-Verified Area Agricultural Service Receipt</div>
          </div>
          <div className="text-right font-mono text-xs">
            <div className="text-[#A3E635] font-bold">{inv.id}</div>
            <div className="text-[#97A89E]">Issued: {inv.createdAt}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <div className="text-[#97A89E]">Billed To (Farmer)</div>
            <div className="text-sm font-semibold text-[#F3F7F4] mt-0.5">{inv.farmerName}</div>
            <div className="text-[#97A89E]">Field: {inv.fieldName}</div>
          </div>
          <div className="text-right">
            <div className="text-[#97A89E]">Service Provider (Owner)</div>
            <div className="text-sm font-semibold text-[#F3F7F4] mt-0.5">{inv.ownerName}</div>
            <div className="text-[#97A89E]">Machine: {inv.equipmentName}</div>
          </div>
        </div>

        <table className="w-full text-xs border-t border-b border-white/10">
          <thead>
            <tr className="border-b border-white/10 text-[#97A89E]">
              <th className="py-2.5 text-left">Line Item</th>
              <th className="py-2.5 text-right">Quantity / Verified Metric</th>
              <th className="py-2.5 text-right">Amount (INR)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            <tr>
              <td className="py-2.5">Verified Field Coverage ({inv.pricingModel})</td>
              <td className="py-2.5 text-right font-mono tabular-nums">
                {inv.verifiedAcres} ac × ₹{inv.ratePerAcre}
              </td>
              <td className="py-2.5 text-right font-mono tabular-nums">
                ₹{Math.round(inv.verifiedAcres * inv.ratePerAcre).toLocaleString('en-IN')}
              </td>
            </tr>
            <tr>
              <td className="py-2.5">Mobilization & Transport</td>
              <td className="py-2.5 text-right font-mono">Flat distance tier</td>
              <td className="py-2.5 text-right font-mono tabular-nums">₹{inv.transportCharge.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td className="py-2.5">Operator Service</td>
              <td className="py-2.5 text-right font-mono">Verified operator</td>
              <td className="py-2.5 text-right font-mono tabular-nums">₹{inv.operatorCharge.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td className="py-2.5">GPS Audit & Platform Fee</td>
              <td className="py-2.5 text-right font-mono">3%</td>
              <td className="py-2.5 text-right font-mono tabular-nums">₹{inv.platformFee.toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>

        <div className="flex flex-col items-end space-y-1 text-xs">
          <div>
            Total Verified Bill:{' '}
            <span className="font-mono text-base font-bold text-[#F3F7F4] ml-2 tabular-nums">
              ₹{inv.finalAmount.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="text-[#97A89E]">
            Advance Paid: <span className="font-mono ml-2">₹{inv.advancePaid.toLocaleString('en-IN')}</span>
          </div>
          <div className="text-[#A3E635] font-semibold">
            Balance Due: <span className="font-mono ml-2">₹{inv.balanceDue.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
