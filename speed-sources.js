/* قناة السرعة الخاصة بالعداد الرئيسي: OBD-II فقط.
   لا تعرف هذه القناة شيئاً عن GPS، ولا يستقبل GPS أي بيانات منها (انظر speed-fusion.js). */
const MAX_KMH = 260;          // أي قيمة أعلى تُعتبر غير منطقية
const MAX_JUMP_KMH = 80;      // قفزة مفاجئة بين قراءتين متتاليتين
const STALE_MS = 3000;        // بعد هذه المدة بلا قراءة تُعتبر البيانات منقطعة

export class ObdSpeedChannel {
  constructor() { this.reset(); }
  reset() { this.value = null; this.at = 0; this.pending = null; this.rejected = 0; }
  /** يستقبل km/h من PID 010D. يرجع true إذا قُبلت القراءة. */
  push(kmh, at = Date.now()) {
    if (!Number.isFinite(kmh) || kmh < 0 || kmh > MAX_KMH) { this.rejected++; return false; }
    const fresh = this.value !== null && at - this.at <= STALE_MS;
    if (fresh && Math.abs(kmh - this.value) > MAX_JUMP_KMH) {
      // قفزة كبيرة: نطلب قراءتين متقاربتين متتاليتين قبل القبول
      if (this.pending !== null && Math.abs(kmh - this.pending) <= 15) { this.pending = null; }
      else { this.pending = kmh; this.rejected++; return false; }
    }
    this.pending = null;
    this.value = kmh; this.at = at;
    return true;
  }
  /** الحالة الحالية: live | stale | none — القيمة null دائماً إذا لم تكن live. */
  read(now = Date.now()) {
    if (this.value === null) return { value: null, status: "none" };
    if (now - this.at > STALE_MS) return { value: null, status: "stale" };
    return { value: this.value, status: "live" };
  }
}
