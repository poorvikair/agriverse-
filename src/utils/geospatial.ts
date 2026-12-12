import { LatLng, PricingModel } from '../types';

const EARTH_RADIUS_M = 6378137;
const SQ_METERS_PER_ACRE = 4046.8564224;
const SQ_METERS_PER_HECTARE = 10000;

export function toLocalMeters(point: LatLng, origin: LatLng): { x: number; y: number } {
  const latRad = (origin.lat * Math.PI) / 180;
  const x = ((point.lng - origin.lng) * Math.PI * EARTH_RADIUS_M * Math.cos(latRad)) / 180;
  const y = ((point.lat - origin.lat) * Math.PI * EARTH_RADIUS_M) / 180;
  return { x, y };
}

export function fromLocalMeters(x: number, y: number, origin: LatLng): LatLng {
  const latRad = (origin.lat * Math.PI) / 180;
  const lat = origin.lat + (y * 180) / (Math.PI * EARTH_RADIUS_M);
  const lng = origin.lng + (x * 180) / (Math.PI * EARTH_RADIUS_M * Math.cos(latRad));
  return { lat, lng };
}

export function computePolygonArea(polygon: LatLng[]): {
  areaSqMeters: number;
  areaAcres: number;
  areaHectares: number;
} {
  if (polygon.length < 3) {
    return { areaSqMeters: 0, areaAcres: 0, areaHectares: 0 };
  }
  const origin = polygon[0];
  const pts = polygon.map((p) => toLocalMeters(p, origin));

  let twiceArea = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    twiceArea += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }

  const areaSqMeters = Math.abs(twiceArea) / 2;
  return {
    areaSqMeters: Math.round(areaSqMeters * 100) / 100,
    areaAcres: Math.round((areaSqMeters / SQ_METERS_PER_ACRE) * 1000) / 1000,
    areaHectares: Math.round((areaSqMeters / SQ_METERS_PER_HECTARE) * 1000) / 1000,
  };
}

export function pointInPolygon(point: LatLng, polygon: LatLng[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;

    const intersect =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function haversineDistanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * (EARTH_RADIUS_M / 1000) * Math.asin(Math.sqrt(h));
}

export function getPolygonCenter(polygon: LatLng[]): LatLng {
  if (polygon.length === 0) return { lat: 12.5218, lng: 76.8951 };
  const sum = polygon.reduce(
    (acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }),
    { lat: 0, lng: 0 },
  );
  return { lat: sum.lat / polygon.length, lng: sum.lng / polygon.length };
}

/**
 * Rasterizes the assigned field polygon into non-overlapping interior grid cells.
 * Guarantees overlapping tractor passes never double-count completed agricultural area.
 */
export class CoverageGridEngine {
  readonly polygon: LatLng[];
  readonly origin: LatLng;
  readonly cellSizeM: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly cols: number;
  readonly rows: number;
  readonly interiorCells: Set<number>;
  readonly coveredCells: Set<number>;
  readonly cellAreaSqM: number;
  readonly exactTotalAcres: number;

  constructor(polygon: LatLng[], exactTotalAcres: number, cellSizeM = 4) {
    this.polygon = polygon;
    this.origin = polygon[0] ?? { lat: 12.5218, lng: 76.8951 };
    this.cellSizeM = cellSizeM;
    this.exactTotalAcres = Math.max(0.01, exactTotalAcres);

    const localPts = polygon.map((p) => toLocalMeters(p, this.origin));
    const xs = localPts.map((p) => p.x);
    const ys = localPts.map((p) => p.y);
    this.minX = Math.min(...xs);
    this.maxX = Math.max(...xs);
    this.minY = Math.min(...ys);
    this.maxY = Math.max(...ys);

    this.cols = Math.max(4, Math.ceil((this.maxX - this.minX) / cellSizeM));
    this.rows = Math.max(4, Math.ceil((this.maxY - this.minY) / cellSizeM));
    this.cellAreaSqM = cellSizeM * cellSizeM;
    this.interiorCells = new Set<number>();
    this.coveredCells = new Set<number>();

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cx = this.minX + (c + 0.5) * cellSizeM;
        const cy = this.minY + (r + 0.5) * cellSizeM;
        const latLng = fromLocalMeters(cx, cy, this.origin);
        if (pointInPolygon(latLng, polygon)) {
          this.interiorCells.add(r * this.cols + c);
        }
      }
    }
  }

  stampSwath(point: LatLng, workingWidthMeters: number): { addedCells: number; duplicateCells: number } {
    if (!pointInPolygon(point, this.polygon)) {
      return { addedCells: 0, duplicateCells: 0 };
    }
    const { x, y } = toLocalMeters(point, this.origin);
    const halfWidth = Math.max(2, workingWidthMeters / 2 + 1.5);
    const minC = Math.max(0, Math.floor((x - halfWidth - this.minX) / this.cellSizeM));
    const maxC = Math.min(this.cols - 1, Math.floor((x + halfWidth - this.minX) / this.cellSizeM));
    const minR = Math.max(0, Math.floor((y - halfWidth - this.minY) / this.cellSizeM));
    const maxR = Math.min(this.rows - 1, Math.floor((y + halfWidth - this.minY) / this.cellSizeM));

    let addedCells = 0;
    let duplicateCells = 0;

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const idx = r * this.cols + c;
        if (!this.interiorCells.has(idx)) continue;
        const cx = this.minX + (c + 0.5) * this.cellSizeM;
        const cy = this.minY + (r + 0.5) * this.cellSizeM;
        if ((cx - x) * (cx - x) + (cy - y) * (cy - y) <= halfWidth * halfWidth) {
          if (this.coveredCells.has(idx)) {
            duplicateCells++;
          } else {
            this.coveredCells.add(idx);
            addedCells++;
          }
        }
      }
    }

    return { addedCells, duplicateCells };
  }

  stampSegment(from: LatLng, to: LatLng, workingWidthMeters: number): { addedCells: number; duplicateCells: number } {
    const distM = haversineDistanceKm(from, to) * 1000;
    const steps = Math.max(1, Math.min(30, Math.ceil(distM / (this.cellSizeM * 0.6))));
    let addedCells = 0;
    let duplicateCells = 0;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = {
        lat: from.lat + (to.lat - from.lat) * t,
        lng: from.lng + (to.lng - from.lng) * t,
      };
      const res = this.stampSwath(p, workingWidthMeters);
      addedCells += res.addedCells;
      duplicateCells += res.duplicateCells;
    }

    return { addedCells, duplicateCells };
  }

  getMetrics(): {
    completionPercent: number;
    completedAcres: number;
    remainingAcres: number;
  } {
    const totalInterior = Math.max(1, this.interiorCells.size);
    const ratio = Math.min(1, this.coveredCells.size / totalInterior);
    const completedAcres = Math.round(this.exactTotalAcres * ratio * 1000) / 1000;
    const remainingAcres = Math.max(0, Math.round((this.exactTotalAcres - completedAcres) * 1000) / 1000);
    return {
      completionPercent: Math.round(ratio * 1000) / 10,
      completedAcres,
      remainingAcres,
    };
  }

  getCoveredNormalizedBoxes(): Array<{ x: number; y: number; w: number; h: number }> {
    const boxes: Array<{ x: number; y: number; w: number; h: number }> = [];
    const spanX = Math.max(1, this.maxX - this.minX);
    const spanY = Math.max(1, this.maxY - this.minY);
    const w = this.cellSizeM / spanX;
    const h = this.cellSizeM / spanY;

    this.coveredCells.forEach((idx) => {
      const r = Math.floor(idx / this.cols);
      const c = idx % this.cols;
      const cx = this.minX + c * this.cellSizeM;
      const cy = this.minY + r * this.cellSizeM;
      boxes.push({
        x: (cx - this.minX) / spanX,
        y: (cy - this.minY) / spanY,
        w,
        h,
      });
    });

    return boxes;
  }
}

export function detectGpsAnomaly(
  prev: { lat: number; lng: number; timeMs: number } | null,
  next: { lat: number; lng: number; timeMs: number },
  isDrone = false,
): { suspicious: boolean; reason?: string; speedKmh: number } {
  if (!prev) return { suspicious: false, speedKmh: 0 };
  const distKm = haversineDistanceKm(prev, next);
  const dtHours = Math.max(0.00027, (next.timeMs - prev.timeMs) / 3600000);
  const speedKmh = Math.round((distKm / dtHours) * 10) / 10;
  const maxAllowed = isDrone ? 75 : 42;

  if (distKm > 0.25 && next.timeMs - prev.timeMs < 5000) {
    return {
      suspicious: true,
      reason: `Sudden GPS jump of ${(distKm * 1000).toFixed(0)}m detected under 5s.`,
      speedKmh,
    };
  }
  if (speedKmh > maxAllowed) {
    return {
      suspicious: true,
      reason: `Impossible field speed (${speedKmh} km/h > ${maxAllowed} km/h limit).`,
      speedKmh,
    };
  }
  return { suspicious: false, speedKmh };
}

export function calculateSmartBill(params: {
  pricingModel: PricingModel;
  verifiedAcres: number;
  elapsedMinutes: number;
  ratePerAcre: number;
  hourlyRate: number;
  transportCharge: number;
  operatorCharge: number;
  advancePaid?: number;
}): {
  areaCharge: number;
  hourlyCharge: number;
  platformFee: number;
  finalAmount: number;
  advancePaid: number;
  balanceDue: number;
} {
  const hours = Math.max(0, params.elapsedMinutes / 60);
  let areaCharge = 0;
  let hourlyCharge = 0;

  if (params.pricingModel === 'per_acre') {
    areaCharge = Math.round(params.verifiedAcres * params.ratePerAcre);
  } else if (params.pricingModel === 'hourly') {
    hourlyCharge = Math.round(Math.max(0.5, hours) * params.hourlyRate);
  } else {
    // Hybrid: minimum 1 hour base + verified completed area charge at 75% per-acre rate
    hourlyCharge = Math.round(Math.max(1, hours) * params.hourlyRate * 0.45);
    areaCharge = Math.round(params.verifiedAcres * params.ratePerAcre * 0.75);
  }

  const subtotal = areaCharge + hourlyCharge + params.transportCharge + params.operatorCharge;
  const platformFee = Math.round(subtotal * 0.03);
  const finalAmount = subtotal + platformFee;
  const advancePaid = params.advancePaid ?? Math.round(finalAmount * 0.2);
  const balanceDue = Math.max(0, finalAmount - advancePaid);

  return {
    areaCharge,
    hourlyCharge,
    platformFee,
    finalAmount,
    advancePaid,
    balanceDue,
  };
}

export function optimizeOperatorRoute<T extends { id: string; location: LatLng; name: string }>(
  origin: LatLng,
  stops: T[],
): { ordered: T[]; totalDistanceKm: number } {
  const remaining = [...stops];
  const ordered: T[] = [];
  let current = origin;
  let totalDistanceKm = 0;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineDistanceKm(current, remaining[i].location);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const next = remaining.splice(bestIdx, 1)[0];
    totalDistanceKm += bestDist;
    ordered.push(next);
    current = next.location;
  }

  return {
    ordered,
    totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
  };
}
