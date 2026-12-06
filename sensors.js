"use strict";
/* شاشة «حساسات العربية»: كل حساس في صف لوحده، الأيقونة في ناحية والاسم جنبها. */
const FOLDER = "./car-sensors/";
const SENSORS = [
  { file: "coolant_temp.png", name: "حرارة مية التبريد", en: "Coolant Temp" },
  { file: "iat_temp.svg", name: "حرارة الهواء الداخل", en: "Intake Air Temp - IAT" },
  { file: "rpm_crankshaft.png", name: "لفات الموتور", en: "RPM" },
  { file: "vss_speed.png", name: "سرعة العربية", en: "Vehicle Speed" },
  { file: "engine_load.svg", name: "تحميل الموتور المحسوب", en: "Calculated Engine Load" },
  { file: "tps_throttle.png", name: "بوابة البنزين", en: "Throttle Position - TPS" },
  { file: "map.png", name: "ضغط الهواء", en: "MAP" },
  { file: "maf.png", name: "تدفق الهواء", en: "MAF" },
  { file: "fuel_trim.svg", name: "تعديل البنزين اللحظي وطويل المدى", en: "STFT / LTFT" },
  { file: "o2_oxygen.png", name: "حساس الأكسجين", en: "O2 Sensor" },
  { file: "timing_advance.svg", name: "تقديم شرارة الاشتعال", en: "Timing Advance" },
  { file: "voltage.png", name: "فولت الكنترول", en: "Control Module Voltage" }
];
export function sensorsPage() {
  const rows = SENSORS.map(s => `<div class="sensor-row"><span class="sensor-icon"><img src="${FOLDER}${s.file}" alt="" width="64" height="64" loading="lazy" decoding="async"></span><div class="sensor-text"><strong>${s.name}</strong><small>${s.en}</small></div></div>`).join("");
  return `<div class="page-heading"><div><h1>حساسات العربية</h1><p>حساسات شيفروليه أفيو 2015 الموجودة في العربية.</p></div></div><section class="panel sensor-list">${rows}</section>`;
}
