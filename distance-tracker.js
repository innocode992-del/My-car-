const STORAGE_KEY = "chevrolety-distance-v16";

function load() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (value && typeof value === "object" && !Array.isArray(value)) return { ...fallbackData(), ...value };
  } catch (error) { console.warn("Distance data could not be loaded", error); }
  return fallbackData();
}
function fallbackData() {
  return { active: false, startedAt: null, lastAt: null, distanceKm: 0, gpsDistanceKm: 0, gpsSamples: 0, speedSamples: 0, speedIntegralKm: 0, speedIntegralSeconds: 0, elapsedMs: 0, activeSince: null, lastSpeed: null, lastGPS: null, pausedAt: null };
}

export class DistanceTracker {
  constructor(onChange = () => {}) {
    this.data = load();
    if (this.data.active) { // الصفحة اتقفلت أثناء الرحلة: نثبّت اللي اتحسب ونوقف مؤقتاً
      const end = this.data.lastAt || this.data.activeSince || Date.now();
      this.data.elapsedMs += Math.max(0, end - (this.data.activeSince || end));
      this.data.active = false; this.data.activeSince = null; this.data.pausedAt = end; this.data.lastAt = null; this.data.lastSpeed = null; this.data.lastGPS = null;
    }
    this.onChange = onChange;
    this.persistAt = 0;
    this.render();
  }
  save(force = false) {
    const now = Date.now();
    if (!force && now - this.persistAt < 1500) return;
    this.persistAt = now;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data)); }
    catch (error) { console.warn("Distance progress could not be saved", error); }
  }
  start() {
    if (this.data.active) return;
    const now = Date.now();
    this.data.active = true;
    this.data.activeSince = now;
    this.data.startedAt ||= now;
    this.data.lastAt = null;
    this.data.lastSpeed = null;
    this.data.lastGPS = null;
    this.data.pausedAt = null;
    this.save(true);
    this.render();
  }
  pause() {
    if (!this.data.active) return;
    this.data.active = false;
    const now = Date.now();
    if (this.data.activeSince) this.data.elapsedMs += Math.max(0, now - this.data.activeSince);
    this.data.activeSince = null;
    this.data.pausedAt = now;
    this.data.lastAt = null;
    this.data.lastSpeed = null;
    this.data.lastGPS = null;
    this.save(true);
    this.render();
  }
  reset() {
    this.data = { active: false, startedAt: null, lastAt: null, distanceKm: 0, gpsDistanceKm: 0, gpsSamples: 0, speedSamples: 0, speedIntegralKm: 0, speedIntegralSeconds: 0, elapsedMs: 0, activeSince: null, lastSpeed: null, lastGPS: null, pausedAt: null };
    this.save(true);
    this.render();
  }
  addSpeed(value, source, at = Date.now()) {
    if (!this.data.active || !Number.isFinite(value) || value < 0 || source === "none") return;
    const previous = this.data.lastSpeed;
    if (previous && at > previous.at && at - previous.at <= 3000) {
      const seconds = (at - previous.at) / 1000;
      const averageKmh = (previous.value + value) / 2;
      const km = averageKmh * seconds / 3600;
      this.data.speedIntegralKm += km;
      this.data.speedIntegralSeconds += seconds;
      this.data.distanceKm = this.data.speedIntegralKm;
      this.data.speedSamples++;
    }
    this.data.lastSpeed = { value, source, at };
    this.data.lastAt = at;
    this.save();
    this.render();
  }
  addGPS(position) {
    if (!this.data.active || !position?.coords) return;
    const { latitude, longitude, accuracy } = position.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(accuracy) || accuracy > 25) return;
    const at = Number(position.timestamp) || Date.now();
    const previous = this.data.lastGPS;
    if (previous && at > previous.at && at - previous.at <= 15000) {
      const km = this.haversine(previous.lat, previous.lon, latitude, longitude) / 1000;
      if (km < 0.15) {
        this.data.gpsDistanceKm += km;
        this.data.gpsSamples++;
      }
    }
    this.data.lastGPS = { lat: latitude, lon: longitude, at };
    this.save();
    this.render();
  }
  haversine(lat1, lon1, lat2, lon2) {
    const rad = n => n * Math.PI / 180;
    const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  getBestDistance() {
    if (this.data.gpsSamples >= 3 && this.data.gpsDistanceKm > 0) return { km: this.data.gpsDistanceKm, source: "GPS بدقة جيدة" };
    if (this.data.speedSamples > 0) return { km: this.data.speedIntegralKm, source: "تكامل السرعة المدمجة" };
    return { km: 0, source: "لا توجد بيانات سرعة كافية" };
  }
  getDurationMs() {
    return this.data.elapsedMs + (this.data.active && this.data.activeSince ? Math.max(0, Date.now() - this.data.activeSince) : 0);
  }
  render() { this.onChange({ ...this.data, best: this.getBestDistance(), durationMs: this.getDurationMs() }); }
}
