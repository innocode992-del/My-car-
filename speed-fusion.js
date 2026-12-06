/* قناة GPS: سرعة عداد الخريطة الصغير فقط. تعتمد على coords.speed (م/ث → km/h) ولا تقرأ OBD ولا تغذي العداد الرئيسي. */
export class SpeedFusion {
  constructor(onUpdate = () => {}, onPosition = () => {}) {
    this.onUpdate = onUpdate;
    this.onPosition = onPosition;
    this.gps = { value: null, at: 0, accuracy: Infinity, position: null };
    this.filtered = null;
    this.source = "none";
    this.watchId = null;
  }
  pushGPS(position) {
    const c = position?.coords;
    if (!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return;
    this.onPosition(position); // الموقع للخريطة بأي دقة
    const now = Number(position.timestamp) || Date.now();
    const accuracy = Number(c.accuracy);
    let speed = Number.isFinite(c.speed) && c.speed >= 0 ? c.speed * 3.6 : null;
    if (!Number.isFinite(accuracy) || accuracy > 25) return;
    if (speed === null || !Number.isFinite(speed) || speed > 250) return; // لا نخترع سرعة إذا لم يوفرها GPS
    if (speed < 2) speed = 0; // تذبذب GPS وهو واقف
    this.gps = { value: speed, at: Date.now(), accuracy, position };
    this.reconcile(true);
  }
  /** fresh=true عند وصول قراءة جديدة؛ المؤقت الدوري ينادي بدون وسيط لاكتشاف انقطاع GPS فقط. */
  reconcile(fresh = false) {
    const live = this.watchId !== null && this.gps.value !== null && Date.now() - this.gps.at <= 10000;
    if (!live) {
      if (this.filtered === null && !fresh) return; // لا تغيير
      this.filtered = null; this.source = "none";
      this.onUpdate({ value: null, source: "none", gpsAccuracy: this.gps.accuracy, position: null });
      return;
    }
    if (!fresh) return;
    this.filtered = this.filtered === null ? this.gps.value : this.filtered * 0.6 + this.gps.value * 0.4;
    this.source = "GPS";
    this.onUpdate({ value: this.filtered, source: "GPS", gpsAccuracy: this.gps.accuracy, position: this.gps.position });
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
  stopGPS() {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null; this.filtered = null; this.source = "none"; this.gps = { value: null, at: 0, accuracy: Infinity, position: null };
    this.onUpdate({ value: null, source: "none", position: null });
  }
  destroy() { this.stopGPS(); }
}
