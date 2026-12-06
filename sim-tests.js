"use strict";
/* اختبارات المحاكاة: كل زرار بيعمل «لو حصل كذا» والتطبيق يوريك هيعمل إيه. */
import { RULES } from "./alarms.js";
export const SCENARIOS = [
  { id: "coolant-hot", title: "سخونة الموتور", what: "حرارة المية 108°", effect: { coolant: 108 }, rule: "coolant", level: "danger" },
  { id: "coolant-warm", title: "حرارة مية مرتفعة", what: "حرارة المية 102°", effect: { coolant: 102 }, rule: "coolant", level: "warn" },
  { id: "battery-low", title: "بطارية ضعيفة والعربية شغالة", what: "الفولت 10.5V", effect: { voltage: 10.5 }, rule: "voltage", level: "danger" },
  { id: "rpm-red", title: "لفات الموتور على الخط الأحمر", what: "اللفات فوق حد الخط الأحمر", effect: s => ({ rpm: s.rpmLimit + 300 }), rule: "rpm", level: "danger" },
  { id: "rpm-idle-low", title: "السلانسيه واطية", what: "اللفات 450 والعربية واقفة", effect: { rpm: 450, speed: 0 }, rule: "rpm", level: "warn" },
  { id: "speed-high", title: "سرعة عالية", what: "السرعة 130 km/h", effect: { speed: 130 }, rule: "speed", level: "warn" },
  { id: "load-full", title: "حمل الموتور 100%", what: "الحمل 100% باستمرار", effect: { load: 100 }, rule: "load", level: "warn" },
  { id: "iat-hot", title: "هواء السحب سخن", what: "حرارة الهواء الداخل 75°", effect: { iat: 75 }, rule: "iat", level: "warn" },
  { id: "maf-zero", title: "حساس تدفق الهواء MAF ميت", what: "MAF شبه صفر والموتور شغال", effect: { maf: 0.1 }, rule: "maf", level: "warn" },
  { id: "vacuum-leak", title: "ضعف فاكيوم", what: "MAP قريب من الضغط الجوي على السلانسيه", effect: { rpm: 800, speed: 0, map: 98 }, rule: "map", level: "warn" },
  { id: "fuel-lean", title: "خليط بنزين فقير", what: "تعديل البنزين +20%", effect: { stft: 20, ltft: 18 }, rule: "stft", level: "warn" },
  { id: "fuel-rich", title: "خليط بنزين غني", what: "تعديل البنزين -20%", effect: { stft: -20, ltft: -18 }, rule: "stft", level: "warn" },
  { id: "timing-high", title: "تقديم شرارة زيادة", what: "تقديم الشرارة 50°", effect: { timing: 50 }, rule: "timing", level: "warn" },
  { id: "fuel-low", title: "البنزين قِرب يخلص", what: "مستوى الوقود 5%", effect: { fuel: 5 }, note: "تنبيه «مستوى الوقود منخفض» بيطلع كل شوية" },
  { id: "data-frozen", title: "القراءات وقفت", what: "العربية بطلت تبعت قراءات", frozen: true, note: "العدادات بتقف، وبعد حوالي 5 ثواني الفحص الدوري يقول «خطر — القراءات لم تتحدث» (في الإشعارات)" }
];
function expectText(sc) {
  if (sc.note) return sc.note;
  const rule = RULES.find(r => r.key === sc.rule);
  const secs = rule ? ` بعد ${rule.sustain} ثانية` : "";
  return `${sc.level === "danger" ? "تنبيه أحمر" : "تنبيه أصفر"} + رنين${secs}`;
}
export function simPanel(activeIds = []) {
  const rows = SCENARIOS.map(sc => {
    const on = activeIds.includes(sc.id);
    return `<div class="sim-row"><button class="btn ${on ? "primary" : ""}" type="button" data-action="sim-toggle" data-sim="${sc.id}" aria-pressed="${on}">${sc.title}${on ? " ✔" : ""}</button><small>لو حصل: ${sc.what} ← هيحصل: ${expectText(sc)}</small></div>`;
  }).join("");
  return `<section class="panel sim-panel" style="grid-column:1/-1"><div class="panel-head"><h3>اختبارات المحاكاة</h3><span class="tag">${activeIds.length} شغّال</span></div><p class="subtle">اضغط على أي اختبار وشوف التطبيق هيتصرف إزاي. الاختبار بيشغّل المحاكاة لوحده، ومش بيشتغل وأنت متصل بالعربية.</p><div class="sim-list">${rows}</div><div class="button-row"><button class="btn danger" type="button" data-action="sim-off">إيقاف كل الاختبارات</button></div></section>`;
}
