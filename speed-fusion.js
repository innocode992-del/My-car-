/* SpeedFusion: مصدر السرعة OBD أولاً، ثم GPS عند غياب OBD أو تقادمه. */
export class SpeedFusion {
  constructor(onUpdate = () => {}) {
    this.onUpdate = onUpdate;
    this.obd = { value: null, at: 0 };
    this.gps = { value: null, at: 0, accuracy: Infinity };
    this.previousPosition = null;
    this.filtered = null;
    this.source = "none";
    this.correction = 1;
    this.watchId = null;
    this.lastNotifiedSource = "none";
  }
  pushOBD(value, at = Date.now()) {
    const speed = Number(value);
    if (!Number.isFinite(speed) || speed < 0 || speed > 300) return;
    this.obd = { value: speed, at };
    this.reconcile();
  }
  pushGPS(position) {
    const c = position?.coords;
    if (!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return;
    const now = Number(position.timestamp) || Date.now();
    const accuracy = Number(c.accuracy);
    let speed = Number.isFinite(c.speed) && c.speed >= 0 ? c.speed * 3.6 : null;
    if (!Number.isFinite(accuracy) || accuracy > 25) return;
    if (speed === null && this.previousPosition) {
      const elapsed = (now - this.previousPosition.at) / 1000;
      if (elapsed > 0 && elapsed < 30) {
        const meters = this.haversine(this.previousPosition.lat, this.previousPosition.lon, c.latitude, c.longitude);
        speed = (meters / elapsed) * 3.6;
      }
    }
    this.previousPosition = { lat: c.latitude, lon: c.longitude, at: now };
    if (speed === null || !Number.isFinite(speed) || speed > 250) return;
    if (speed < 3) speed = 0;
    this.gps = { value: speed, at: now, accuracy, position };
    if (this.obd.value !== null && now - this.obd.at < 3000 && speed > 8) {
      const ratio = this.obd.value / speed;
      if (ratio > 0.75 && ratio < 1.25) this.correction = this.correction * 0.92 + ratio * 0.08;
    }
    this.reconcile();
  }
  haversine(lat1, lon1, lat2, lon2) {
    const rad = n => n * Math.PI / 180;
    const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  reconcile() {
    const now = Date.now();
    const obdFresh = this.obd.value !== null && now - this.obd.at <= 3000;
    const gpsFresh = this.gps.value !== null && now - this.gps.at <= 10000 && this.gps.accuracy <= 25;
    let next = null, source = "none";
    if (obdFresh) { next = this.obd.value; source = "OBD"; }
    else if (gpsFresh) { next = this.gps.value; source = "GPS"; }
    if (next !== null) this.filtered = this.filtered === null ? next : this.filtered * 0.72 + next * 0.28;
    else this.filtered = null;
    this.source = source;
    this.onUpdate({ value: this.filtered, source, correction: this.correction, gpsAccuracy: this.gps.accuracy, position: this.gps.position || null });
  }
  startGPS() {
    if (!navigator.geolocation) throw new Error("المتصفح لا يدعم تحديد الموقع.");
    if (this.watchId !== null) return;
    this.watchId = navigator.geolocation.watchPosition(
      position => this.pushGPS(position),
      error => this.onUpdate({ value: this.filtered, source: this.source, error }),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 }
    );
  }
  stopGPS() { if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId); this.watchId = null; }
  destroy() { this.stopGPS(); }
}
