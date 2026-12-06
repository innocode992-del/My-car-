"use strict";
import { ICONS } from "./sensor-icons.js";
/* شاشة «حساسات العربية»: كل حساس في صف لوحده، الأيقونة في ناحية والاسم جنبها. */
const SENSORS = [
  { file: "coolant_temp.png", name: "حرارة مية التبريد", en: "Coolant Temp", keys: ["coolant"] },
  { file: "iat_temp.svg", name: "حرارة الهواء الداخل", en: "Intake Air Temp - IAT", keys: ["iat"] },
  { file: "rpm_crankshaft.png", name: "لفات الموتور", en: "RPM", keys: ["rpm"] },
  { file: "vss_speed.png", name: "سرعة العربية", en: "Vehicle Speed", keys: ["speed"] },
  { file: "engine_load.svg", name: "تحميل الموتور المحسوب", en: "Calculated Engine Load", keys: ["load"] },
  { file: "tps_throttle.png", name: "بوابة البنزين", en: "Throttle Position - TPS", keys: ["throttle"] },
  { file: "map.png", name: "ضغط الهواء", en: "MAP", keys: ["map"] },
  { file: "maf.png", name: "تدفق الهواء", en: "MAF", keys: ["maf"] },
  { file: "fuel_trim.svg", name: "تعديل البنزين اللحظي وطويل المدى", en: "STFT / LTFT", keys: ["stft", "ltft"] },
  { file: "o2_oxygen.png", name: "حساس الأكسجين", en: "O2 Sensor", keys: ["o2"] },
  { file: "timing_advance.svg", name: "تقديم شرارة الاشتعال", en: "Timing Advance", keys: ["timing"] },
  { file: "voltage.png", name: "فولت الكنترول", en: "Control Module Voltage", keys: ["voltage"] }
];
/* الوحدات وعدد الأرقام العشرية لكل قراءة */
const FALLBACK = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#fff"/><g fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"><circle cx="32" cy="32" r="8"/><path d="M19 19a18 18 0 0 0 0 26M45 19a18 18 0 0 1 0 26M11 11a30 30 0 0 0 0 42M53 11a30 30 0 0 1 0 42"/></g></svg>');
const UNITS = { coolant: ["°C", 0], iat: ["°C", 0], rpm: ["RPM", 0], speed: ["km/h", 0], load: ["%", 0], throttle: ["%", 0], map: ["kPa", 0], maf: ["g/s", 2], stft: ["%", 1], ltft: ["%", 1], o2: ["V", 2], timing: ["°", 1], voltage: ["V", 2] };
const SHORT = { stft: "STFT", ltft: "LTFT" };
export function sensorsPage() {
  const rows = SENSORS.map(s => `<div class="sensor-row" data-keys="${s.keys.join(",")}"><span class="sensor-icon"><img src="${ICONS[s.file] || FALLBACK}" alt="" width="64" height="64" onerror="this.onerror=null;this.src='${FALLBACK}'"></span><div class="sensor-text"><strong>${s.name}</strong><small>${s.en}</small></div><div class="sensor-vals" dir="ltr">${s.keys.map(k => `<b data-sn="${k}">--</b>`).join("")}</div></div>`).join("");
  return `<div class="page-heading"><div><h1>حساسات العربية</h1><p>قراءات الحساسات الحية. بتظهر لما تتصل بالعربية أو تشغّل المحاكاة. (إصدار 4.0.7)</p></div></div><section class="panel sensor-list">${rows}</section>`;
}
/* بتتنادى كل ثانية من app.js: تكتب القراءة الحقيقية قدّام كل حساس */
export function updateSensorValues(data, speed, active) {
  document.querySelectorAll(".sensor-row").forEach(row => {
    const keys = row.dataset.keys.split(",");
    keys.forEach(k => {
      const node = row.querySelector(`[data-sn="${k}"]`); if (!node) return;
      const v = k === "speed" ? speed : data[k], [unit, dec] = UNITS[k];
      const text = Number.isFinite(v) ? `${keys.length > 1 ? SHORT[k] + " " : ""}${v.toFixed(dec)} ${unit}` : `${keys.length > 1 ? SHORT[k] + " " : ""}--`;
      if (node.textContent !== text) node.textContent = text;
    });
    row.classList.toggle("is-alarm", keys.some(k => active.has(k)));
  });
}
