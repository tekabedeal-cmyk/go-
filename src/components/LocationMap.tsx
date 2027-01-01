import { ExternalLink, MapPin } from "lucide-react";
import React from "react";
import { KITCHEN_INFO } from "../data/menu";
import type { GeoPoint } from "../types";
import {
  AREA_PRESETS,
  computeEtaMinutes,
  computeRoadDistanceKm,
} from "../utils/delivery";

interface LocationMapProps {
  pin: GeoPoint | null;
  onSelectPin?: (point: GeoPoint, suggestedAddress?: string) => void;
  interactive?: boolean;
  heightClass?: string;
}

// Bounding box covering Kaliti -> Tulu Dimtu -> Saris -> Gotera -> Bole Michael
const BOUNDS = {
  minLat: 8.855,
  maxLat: 8.995,
  minLng: 38.745,
  maxLng: 38.842,
};

function project(point: GeoPoint): { x: number; y: number } {
  const x = ((point.lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
  const y = (1 - (point.lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return {
    x: Math.max(4, Math.min(96, x)),
    y: Math.max(6, Math.min(94, y)),
  };
}

function unproject(xPct: number, yPct: number): GeoPoint {
  const lng = BOUNDS.minLng + (xPct / 100) * (BOUNDS.maxLng - BOUNDS.minLng);
  const lat = BOUNDS.minLat + (1 - yPct / 100) * (BOUNDS.maxLat - BOUNDS.minLat);
  return {
    lat: Math.round(lat * 100000) / 100000,
    lng: Math.round(lng * 100000) / 100000,
  };
}

export function LocationMap({
  pin,
  onSelectPin,
  interactive = true,
  heightClass = "h-64",
}: LocationMapProps) {
  const kitchen = project({ lat: KITCHEN_INFO.lat, lng: KITCHEN_INFO.lng });
  const dropoff = pin ? project(pin) : null;
  const roadKm = pin ? computeRoadDistanceKm(pin) : null;
  const etaMin = roadKm !== null ? computeEtaMinutes(roadKm) : null;

  function handleMapClick(e: React.MouseEvent<SVGSVGElement>) {
    if (!interactive || !onSelectPin) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const nextPoint = unproject(xPct, yPct);
    onSelectPin(nextPoint);
  }

  // Smooth curved route path between kitchen and dropoff
  const routePath = dropoff
    ? `M ${kitchen.x} ${kitchen.y} Q ${(kitchen.x + dropoff.x) / 2 - 4} ${(kitchen.y + dropoff.y) / 2 - 3}, ${dropoff.x} ${dropoff.y}`
    : null;

  return (
    <div className="space-y-3">
      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-line bg-[#F1ECE6] select-none`}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          onClick={handleMapClick}
          className={`w-full h-full ${interactive ? "cursor-crosshair" : "cursor-default"}`}
          role="img"
          aria-label="Interactive delivery map centered on Kaliti, Addis Ababa"
        >
          {/* Quiet topographic zones */}
          <rect x="0" y="0" width="100" height="100" fill="#F1ECE6" />
          <path d="M0 78 Q 25 70, 50 76 T 100 68 L 100 100 L 0 100 Z" fill="#E7DFD6" />
          <path d="M0 24 Q 35 16, 65 26 T 100 18 L 100 0 L 0 0 Z" fill="#EAE3DA" />
          {/* Green parks */}
          <ellipse cx="22" cy="40" rx="8" ry="6" fill="#DCE6D8" />
          <ellipse cx="82" cy="52" rx="9" ry="7" fill="#DCE6D8" />
          <ellipse cx="52" cy="22" rx="6" ry="4" fill="#DCE6D8" />

          {/* Secondary street grid */}
          <g stroke="#E3DBD1" strokeWidth="0.6">
            <line x1="0" y1="20" x2="100" y2="20" />
            <line x1="0" y1="40" x2="100" y2="40" />
            <line x1="0" y1="60" x2="100" y2="60" />
            <line x1="0" y1="80" x2="100" y2="80" />
            <line x1="20" y1="0" x2="20" y2="100" />
            <line x1="40" y1="0" x2="40" y2="100" />
            <line x1="60" y1="0" x2="60" y2="100" />
            <line x1="80" y1="0" x2="80" y2="100" />
          </g>

          {/* Major Addis Ababa arterial roads (Ring Road & Debre Zeit Rd) */}
          <g stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" fill="none">
            <path d="M 10 92 Q 35 72, 65 55 T 88 12" />
            <path d="M 2 62 Q 38 56, 72 48 T 98 34" />
            <path d="M 18 14 Q 30 48, 52 72 T 94 84" />
          </g>
          <g stroke="#DED3C7" strokeWidth="0.5" strokeLinecap="round" fill="none">
            <path d="M 10 92 Q 35 72, 65 55 T 88 12" />
            <path d="M 2 62 Q 38 56, 72 48 T 98 34" />
          </g>

          {/* Road route preview */}
          {routePath && (
            <>
              <path
                d={routePath}
                stroke="#7A3F1C"
                strokeWidth="1.5"
                strokeDasharray="2.5 2"
                fill="none"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>

        {/* Kitchen Pin */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
          style={{ left: `${kitchen.x}%`, top: `${kitchen.y}%` }}
        >
          <span className="px-2 py-0.5 mb-1 rounded-md bg-cocoa text-white text-[10px] font-semibold whitespace-nowrap shadow-sm">
            Go Foodie Kitchen
          </span>
          <span className="w-4 h-4 rounded-full bg-cocoa border-2 border-white shadow-md" />
        </div>

        {/* Customer Drop-off Pin (distinct color from kitchen!) */}
        {dropoff && (
          <div
            className="absolute -translate-x-1/2 -translate-y-full pointer-events-none flex flex-col items-center"
            style={{ left: `${dropoff.x}%`, top: `${dropoff.y}%` }}
          >
            <span className="px-2 py-0.5 mb-0.5 rounded-md bg-near-black text-white text-[10px] font-semibold whitespace-nowrap shadow-sm">
              Delivery pin
            </span>
            <MapPin className="w-6 h-6 text-amber-brand fill-near-black drop-shadow" />
          </div>
        )}

        {/* Quiet legend */}
        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1.5 rounded-lg bg-surface/95 backdrop-blur-sm border border-line text-[11px] text-ink">
          {interactive
            ? "Tap anywhere on the map to set your delivery pin"
            : "Kaliti delivery route preview"}
        </div>
      </div>

      {/* Neighborhood quick presets (when interactive) */}
      {interactive && onSelectPin && (
        <div className="flex flex-wrap gap-2">
          {AREA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPin(preset.point, preset.address)}
              className="px-3 py-1.5 min-h-[34px] rounded-lg bg-surface border border-line text-xs font-medium text-ink hover:border-cocoa/50 hover:bg-surface-warm/50 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* Distance & external Maps readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="tabular-nums">
          {pin && roadKm !== null && etaMin !== null
            ? `${roadKm.toFixed(1)} km road route · about ${etaMin} min (${pin.lat.toFixed(4)}, ${pin.lng.toFixed(4)})`
            : "Select a neighborhood or tap the map to estimate delivery fee."}
        </span>
        <a
          href={
            pin
              ? `https://www.google.com/maps/dir/?api=1&origin=${KITCHEN_INFO.lat},${KITCHEN_INFO.lng}&destination=${pin.lat},${pin.lng}`
              : KITCHEN_INFO.mapsUrl
          }
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-cocoa hover:underline"
        >
          <span>Open in Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
