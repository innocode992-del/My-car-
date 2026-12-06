/* مسار الرحلة (GPS) + روابط وخرائط Waze / Google Maps. محفوظ محلياً على الجهاز فقط. */
const KEY = "chevrolety-track-v1";
const rad = n => n * Math.PI / 180;
export function meters(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export class TripTrack {
  constructor() {
    this.points = [];
    this.saveAt = 0;
    try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); if (Array.isArray(v)) this.points = v.filter(p => Number.isFinite(p?.lat) && Number.isFinite(p?.lon)).slice(-3000); } catch (_) { /* ignore */ }
  }
  add(position) {
    const c = position?.coords; if (!c || !(c.accuracy <= 30)) return;
    const p = { lat: c.latitude, lon: c.longitude };
    const last = this.points[this.points.length - 1];
    if (last && meters(last, p) < 8) return;
    this.points.push(p);
    if (this.points.length > 3000) this.points.shift();
    this.save();
  }
  save(force = false) {
    const now = Date.now(); if (!force && now - this.saveAt < 3000) return; this.saveAt = now;
    try { localStorage.setItem(KEY, JSON.stringify(this.points)); } catch (_) { /* storage full */ }
  }
  reset() { this.points = []; this.save(true); }
  svg() {
    const pts = this.points;
    if (pts.length < 2) return `<p class="subtle mod-empty">لسه مفيش مسار. ابدأ الرحلة وتحرك وهيترسم هنا.</p>`;
    const W = 320, H = 200, pad = 18, k = Math.cos(rad(pts[0].lat));
    const xs = pts.map(p => p.lon * k), ys = pts.map(p => -p.lat);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const s = Math.min((W - pad * 2) / Math.max(maxX - minX, 1e-9), (H - pad * 2) / Math.max(maxY - minY, 1e-9));
    const ox = (W - (maxX - minX) * s) / 2, oy = (H - (maxY - minY) * s) / 2;
    const P = i => [ox + (xs[i] - minX) * s, oy + (ys[i] - minY) * s];
    const d = pts.map((_, i) => { const [x, y] = P(i); return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join("");
    const [sx, sy] = P(0), [ex, ey] = P(pts.length - 1);
    return `<svg class="trail-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="مسار الرحلة"><path d="${d}" fill="none" stroke="var(--blue)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6" fill="var(--green)"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="7" fill="var(--gold)" stroke="#fff" stroke-width="2"/></svg>`;
  }
}

export const PROVIDERS = {
  waze: { name: "Waze" },
  google: { name: "Google Maps" }
};
export function embedUrl(provider, lat, lon) {
  const la = lat.toFixed(6), lo = lon.toFixed(6);
  return provider === "waze"
    ? `https://embed.waze.com/iframe?zoom=16&lat=${la}&lon=${lo}&pin=1`
    : `https://maps.google.com/maps?q=${la},${lo}&z=16&output=embed&hl=ar`;
}
export function openUrl(provider, lat, lon) {
  return provider === "waze"
    ? `https://waze.com/ul?ll=${lat.toFixed(6)},${lon.toFixed(6)}&navigate=no&zoom=16`
    : `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}`;
}
export function navigateUrl(provider, destination) {
  const q = encodeURIComponent(destination);
  return provider === "waze"
    ? `https://waze.com/ul?q=${q}&navigate=yes`
    : `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=driving`;
}
