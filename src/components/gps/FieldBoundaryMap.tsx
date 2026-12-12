import React, { useMemo, useRef } from 'react';
import { BoundaryStatus, GpsActivityEntry, LatLng } from '../../types';
import { getPolygonCenter, toLocalMeters } from '../../utils/geospatial';

interface FieldBoundaryMapProps {
  polygon: LatLng[];
  editable?: boolean;
  onAddPoint?: (point: LatLng) => void;
  operatorPos?: LatLng;
  boundaryStatus?: BoundaryStatus;
  pathTrail?: LatLng[];
  coveredBoxes?: Array<{ x: number; y: number; w: number; h: number }>;
  violations?: GpsActivityEntry[];
  centerOrigin?: LatLng;
}

export const FieldBoundaryMap: React.FC<FieldBoundaryMapProps> = ({
  polygon,
  editable = false,
  onAddPoint,
  operatorPos,
  boundaryStatus = 'pending',
  pathTrail = [],
  coveredBoxes = [],
  violations = [],
  centerOrigin,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewW = 640;
  const viewH = 420;
  const pad = 54;

  const origin = useMemo(() => {
    if (centerOrigin) return centerOrigin;
    if (polygon.length > 0) return getPolygonCenter(polygon);
    return { lat: 12.5218, lng: 76.8951 };
  }, [polygon, centerOrigin]);

  const { toSvg, svgToLatLng, polySvgPoints, bbox } = useMemo(() => {
    const allPts = [...polygon];
    if (operatorPos) allPts.push(operatorPos);
    if (allPts.length === 0) {
      allPts.push(
        { lat: origin.lat - 0.0012, lng: origin.lng - 0.0014 },
        { lat: origin.lat + 0.0012, lng: origin.lng + 0.0014 },
      );
    }
    const localPts = allPts.map((p) => toLocalMeters(p, origin));
    const xs = localPts.map((p) => p.x);
    const ys = localPts.map((p) => p.y);

    const minX = Math.min(...xs, -120);
    const maxX = Math.max(...xs, 120);
    const minY = Math.min(...ys, -90);
    const maxY = Math.max(...ys, 90);

    const spanX = Math.max(80, maxX - minX);
    const spanY = Math.max(80, maxY - minY);
    const scale = Math.min((viewW - pad * 2) / spanX, (viewH - pad * 2) / spanY);

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    const project = (pt: LatLng) => {
      const m = toLocalMeters(pt, origin);
      return {
        x: viewW / 2 + (m.x - cx) * scale,
        y: viewH / 2 - (m.y - cy) * scale,
      };
    };

    const unproject = (sx: number, sy: number): LatLng => {
      const mx = cx + (sx - viewW / 2) / scale;
      const my = cy - (sy - viewH / 2) / scale;
      const latRad = (origin.lat * Math.PI) / 180;
      return {
        lat: Number((origin.lat + (my * 180) / (Math.PI * 6378137)).toFixed(6)),
        lng: Number((origin.lng + (mx * 180) / (Math.PI * 6378137 * Math.cos(latRad))).toFixed(6)),
      };
    };

    // Also compute polygon-only bounding box for normalized coveredBoxes
    const pLocal = polygon.map((p) => toLocalMeters(p, origin));
    const pxs = pLocal.map((p) => p.x);
    const pys = pLocal.map((p) => p.y);
    const pMinX = pxs.length ? Math.min(...pxs) : -50;
    const pMaxX = pxs.length ? Math.max(...pxs) : 50;
    const pMinY = pys.length ? Math.min(...pys) : -50;
    const pMaxY = pys.length ? Math.max(...pys) : 50;

    return {
      toSvg: project,
      svgToLatLng: unproject,
      polySvgPoints: polygon.map(project),
      bbox: {
        pMinX,
        pSpanX: Math.max(1, pMaxX - pMinX),
        pMinY,
        pSpanY: Math.max(1, pMaxY - pMinY),
        cx,
        cy,
        scale,
      },
    };
  }, [polygon, operatorPos, origin]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!editable || !onAddPoint || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * viewW;
    const sy = ((e.clientY - rect.top) / rect.height) * viewH;
    onAddPoint(svgToLatLng(sx, sy));
  };

  // Visual rules strictly enforced:
  // RED before start or outside violation; GREEN when operator is inside
  const strokeColor = boundaryStatus === 'inside' ? '#22C55E' : '#EF4444';
  const fillNeutral = 'rgba(148, 163, 184, 0.14)';

  const opSvg = operatorPos ? toSvg(operatorPos) : null;
  const trailPoints = pathTrail.map((p) => {
    const s = toSvg(p);
    return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
  }).join(' ');

  return (
    <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0B120F]">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${viewW} ${viewH}`}
        onClick={handleSvgClick}
        className={`w-full h-auto block select-none ${editable ? 'cursor-crosshair' : 'cursor-default'}`}
        role="img"
        aria-label="Interactive GPS Field Boundary Map"
      >
        <defs>
          <pattern id="agri-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(163, 230, 53, 0.08)" strokeWidth="1" />
          </pattern>
        </defs>

        <rect width={viewW} height={viewH} fill="#0B120F" />
        <rect width={viewW} height={viewH} fill="url(#agri-grid)" />

        {/* Unworked Assigned Agricultural Land (Neutral Shaded Area) */}
        {polySvgPoints.length >= 3 && (
          <polygon
            points={polySvgPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
            fill={fillNeutral}
            stroke="none"
          />
        )}

        {/* Completed Coverage Overlay (Green Coverage Overlay - never double counted) */}
        {coveredBoxes.map((b, i) => {
          const mx = bbox.pMinX + b.x * bbox.pSpanX;
          const my = bbox.pMinY + (b.y + b.h) * bbox.pSpanY;
          const sx = viewW / 2 + (mx - bbox.cx) * bbox.scale;
          const sy = viewH / 2 - (my - bbox.cy) * bbox.scale;
          const sw = Math.max(2, b.w * bbox.pSpanX * bbox.scale);
          const sh = Math.max(2, b.h * bbox.pSpanY * bbox.scale);
          return (
            <rect
              key={i}
              x={sx}
              y={sy}
              width={sw}
              height={sh}
              fill="rgba(16, 185, 129, 0.55)"
              stroke="rgba(16, 185, 129, 0.2)"
              strokeWidth="0.5"
            />
          );
        })}

        {/* Boundary Polygon Outline (RED or GREEN per exact visual spec) */}
        {polySvgPoints.length >= 2 && (
          <polygon
            points={polySvgPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
            fill="none"
            stroke={strokeColor}
            strokeWidth={boundaryStatus === 'outside' ? 3.5 : 2.5}
            strokeDasharray={boundaryStatus === 'pending' ? '6 4' : undefined}
          />
        )}

        {/* Polygon Vertices */}
        {polySvgPoints.map((pt, idx) => (
          <g key={idx}>
            <circle cx={pt.x} cy={pt.y} r={5} fill="#0B120F" stroke={strokeColor} strokeWidth={2} />
            <text x={pt.x + 8} y={pt.y - 6} fontSize="10" fill="#97A89E" fontFamily="JetBrains Mono">
              P{idx + 1}
            </text>
          </g>
        ))}

        {/* Operator Travel Path */}
        {pathTrail.length > 1 && (
          <polyline
            points={trailPoints}
            fill="none"
            stroke="#A3E635"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.85"
          />
        )}

        {/* Boundary Violation Markers */}
        {violations.map((v) => {
          const vp = toSvg({ lat: v.lat, lng: v.lng });
          return (
            <g key={v.id}>
              <circle cx={vp.x} cy={vp.y} r={9} fill="rgba(239, 68, 68, 0.28)" stroke="#EF4444" strokeWidth={1.5} />
              <text x={vp.x} y={vp.y + 3.5} textAnchor="middle" fontSize="10" fill="#FCA5A5" fontWeight="bold">
                !
              </text>
            </g>
          );
        })}

        {/* Live Operator / Tractor Marker */}
        {opSvg && (
          <g transform={`translate(${opSvg.x}, ${opSvg.y})`}>
            <circle
              r={14}
              fill={boundaryStatus === 'outside' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(163, 230, 53, 0.22)'}
            />
            <circle
              r={7}
              fill={boundaryStatus === 'outside' ? '#EF4444' : '#A3E635'}
              stroke="#0B100E"
              strokeWidth={2}
            />
          </g>
        )}

        {/* Compass & Scale Legend */}
        <g transform="translate(18, 24)">
          <text fontSize="11" fill="#97A89E" fontFamily="JetBrains Mono">
            N ↑ · Origin {origin.lat.toFixed(4)}°N, {origin.lng.toFixed(4)}°E
          </text>
        </g>
      </svg>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center gap-4 px-4 py-2.5 border-t border-white/10 bg-[#111916] text-xs text-[#97A89E]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 bg-[#EF4444]" />
          <span>Red Boundary: Pre-Start / Violation</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 bg-[#22C55E]" />
          <span>Green Boundary: Operator Inside</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-xs bg-[#10B981]/60 border border-[#10B981]" />
          <span>Green Overlay: Verified Completed Area</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-xs bg-slate-400/20 border border-slate-500/40" />
          <span>Neutral Shade: Remaining Unworked Land</span>
        </span>
      </div>
    </div>
  );
};
