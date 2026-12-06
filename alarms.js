/* تنبيهات الحساسات: كل قاعدة تقارن القراءة بالحدود الطبيعية. عند الخروج عنها يرنّ التنبيه ويتكرر
   حتى يضغط المستخدم «تمام». بعد «تمام» يسكت هذا التنبيه حتى تعود القراءة للطبيعي ثم تخرج مرة أخرى.
   لا قراءة (null) = لا تنبيه (لا نخترع بيانات). */
export const RULES = [
  { key: "coolant", label: "حرارة التبريد", unit: "°C", sustain: 3, test: v => v.coolant > 105 ? ["danger", "حرارة التبريد عالية جداً (فوق 105°) — خطر سخونة، أوقف العربية"] : v.coolant > 100 ? ["warn", "حرارة التبريد مرتفعة (فوق 100°)"] : (v.coolant < 70 && v.runMin >= 10) ? ["warn", "حرارة التبريد منخفضة (تحت 70°) بعد 10 دقايق تشغيل — الثرموستات ممكن يكون فاتح"] : null },
  { key: "iat", label: "حرارة هواء السحب", unit: "°C", sustain: 5, test: v => v.iat > 70 ? ["warn", "هواء السحب سخن جداً (فوق 70°)"] : v.iat < 0 ? ["warn", "هواء السحب تحت الصفر"] : null },
  { key: "rpm", label: "لفات الموتور", unit: "RPM", sustain: 5, test: v => v.rpm >= v.rpmLimit ? ["danger", "لفات الموتور وصلت الخط الأحمر"] : (v.rpm < 550 && v.rpm > 200) ? ["warn", "لفات الموتور أقل من 550 — تذبذب أو خطر تبطيل"] : null },
  { key: "speed", label: "السرعة", unit: "km/h", sustain: 3, test: v => v.speed > 120 ? ["warn", "السرعة فوق 120 km/h"] : null },
  { key: "load", label: "حمل الموتور", unit: "%", sustain: 8, test: v => v.load >= 99 ? ["warn", "حمل الموتور 100% باستمرار"] : null },
  { key: "map", label: "ضغط المنيفولد MAP", unit: "kPa", sustain: 5, test: v => (v.rpm > 300 && v.rpm < 1100 && v.map >= 95) ? ["warn", "MAP على السلانسيه قريب من الضغط الجوي — ضعف فاكيوم"] : (v.rpm > 300 && v.map < 10) ? ["warn", "قراءة MAP شبه صفر والموتور شغال"] : null },
  { key: "maf", label: "تدفق الهواء MAF", unit: "g/s", sustain: 5, test: v => (v.rpm > 600 && v.maf < 0.3) ? ["warn", "قراءة MAF شبه صفر والموتور شغال"] : null },
  { key: "stft", label: "تعديل البنزين اللحظي", unit: "%", sustain: 10, test: v => v.stft > 15 ? ["warn", "تعديل البنزين اللحظي فوق +15% — خليط فقير"] : v.stft < -15 ? ["warn", "تعديل البنزين اللحظي تحت -15% — خليط غني"] : null },
  { key: "ltft", label: "تعديل البنزين طويل المدى", unit: "%", sustain: 10, test: v => v.ltft > 15 ? ["warn", "تعديل البنزين طويل المدى فوق +15% — خليط فقير"] : v.ltft < -15 ? ["warn", "تعديل البنزين طويل المدى تحت -15% — خليط غني"] : null },
  { key: "o2", label: "حساس الأكسجين", unit: "V", sustain: 20, test: v => (v.rpm > 300 && v.runMin >= 3 && v.o2 < 0.1) ? ["warn", "حساس الأكسجين ثابت قرب 0V — خليط فقير جداً أو عطل"] : (v.rpm > 300 && v.runMin >= 3 && v.o2 > 0.8) ? ["warn", "حساس الأكسجين ثابت عالي (فوق 0.8V) — خليط غني أو عطل"] : null },
  { key: "timing", label: "تقديم الشرارة", unit: "°", sustain: 5, test: v => v.timing > 45 ? ["warn", "تقديم الشرارة مفرط (فوق 45°) — احتمال دقّ"] : null },
  { key: "voltage", label: "فولت البطارية", unit: "V", sustain: 5, test: v => v.rpm < 300 ? (v.voltage < 12.0 ? ["warn", "فولت البطارية أقل من 12V والعربية مطفية"] : null) : v.voltage < 11 ? ["danger", "الفولت هبط تحت 11V أثناء التشغيل"] : v.voltage < 13.0 ? ["warn", "الفولت أقل من 13V والعربية شغالة — ضعف شحن"] : v.voltage > 14.8 ? ["danger", "الفولت فوق 14.8V — شحن زائد"] : null }
];
const num = x => Number.isFinite(x);

export class AlarmEngine {
  constructor({ onChange = () => {}, ring = () => {} } = {}) {
    this.onChange = onChange; this.ring = ring;
    this.active = new Map();   // key → {level,text,at,acked}
    this.since = new Map();
    this.runStart = null;
    this.timer = null;
  }
  evaluate(values, now = Date.now()) {
    const v = { ...values };
    if (num(v.rpm) && v.rpm > 300) { this.runStart ??= now; } else { this.runStart = null; }
    v.runMin = this.runStart !== null ? (now - this.runStart) / 60000 : 0;
    let changed = false;
    for (const rule of RULES) {
      let res = null;
      // القاعدة تُقيَّم فقط إذا كانت قراءتها الأساسية موجودة
      if (num(v[rule.key])) { try { res = rule.test(v); } catch (_) { res = null; } }
      if (res) {
        if (!this.since.has(rule.key)) this.since.set(rule.key, now);
        if (now - this.since.get(rule.key) >= rule.sustain * 1000 && !this.active.has(rule.key)) {
          this.active.set(rule.key, { level: res[0], text: res[1], at: now, acked: false }); changed = true;
        } else if (this.active.has(rule.key) && this.active.get(rule.key).text !== res[1]) {
          const a = this.active.get(rule.key); a.text = res[1]; if (a.level !== res[0]) { a.level = res[0]; a.acked = false; } changed = true;
        }
      } else {
        this.since.delete(rule.key);
        if (this.active.delete(rule.key)) changed = true; // رجعت للطبيعي
      }
    }
    if (changed) this.onChange(this.list());
    this.syncRing();
  }
  list() { return [...this.active.entries()].map(([key, a]) => ({ key, ...a })); }
  get ringing() { return [...this.active.values()].some(a => !a.acked); }
  ack() { this.active.delete("test"); for (const a of this.active.values()) a.acked = true; this.syncRing(); this.onChange(this.list()); }
  /** اختبار يدوي من الإعدادات */
  test(now = Date.now()) { this.active.set("test", { level: "danger", text: "تنبيه تجريبي — الرنين شغال لحد ما تضغط «تمام»", at: now, acked: false }); this.onChange(this.list()); this.syncRing(); }
  clearAll() { this.active.clear(); this.since.clear(); this.syncRing(); this.onChange([]); }
  syncRing() {
    const should = this.ringing;
    if (should && !this.timer) { this.ring(); this.timer = setInterval(() => this.ring(), 1500); }
    if (!should && this.timer) { clearInterval(this.timer); this.timer = null; }
  }
}
