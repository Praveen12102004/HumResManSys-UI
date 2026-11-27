import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface MapSiteMarker {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  subtitle?: string;
}

const TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION || "&copy; OpenStreetMap contributors";

export function WorksiteMap({
  sites,
  heightClass = "h-[380px]",
}: {
  sites: MapSiteMarker[];
  heightClass?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const center: [number, number] =
      sites.length > 0 ? [sites[0].latitude, sites[0].longitude] : [19.076, 72.8777];

    const map = L.map(containerRef.current).setView(center, sites.length > 1 ? 10 : 14);
    L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);

    const bounds: L.LatLngExpression[] = [];
    sites.forEach((site) => {
      const pos: [number, number] = [site.latitude, site.longitude];
      bounds.push(pos);

      L.circle(pos, {
        radius: site.radiusMeters,
        color: "#2563EB",
        fillColor: "#2563EB",
        fillOpacity: 0.14,
        weight: 2,
      })
        .bindPopup(
          `<div style="font-family:Inter,sans-serif;font-size:12px;"><strong>${site.name}</strong><br/>Geofence Radius: ${site.radiusMeters}m${
            site.subtitle ? `<br/>${site.subtitle}` : ""
          }</div>`
        )
        .addTo(map);

      L.circleMarker(pos, {
        radius: 6,
        color: "#111F3A",
        fillColor: "#2563EB",
        fillOpacity: 1,
        weight: 2,
      }).addTo(map);
    });

    if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40] });
    }

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [sites]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-[12px] border border-[#E2E8F0] overflow-hidden z-0`}
    />
  );
}
