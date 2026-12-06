import * as mods from "./modules.js";
import { SpeedFusion } from "./speed-fusion.js";
import { ObdSpeedChannel } from "./speed-sources.js";
import { AlarmEngine, RULES } from "./alarms.js";
import { startLive } from "./obd-live.js";
import { renderGaugeCard, updateGauges } from "./gauges.js";
import { DistanceTracker } from "./distance-tracker.js";
import { icon } from "./icons.js";
import { OBDConnection } from "./obd-ble.js";
import { TripTrack, PROVIDERS, embedUrl, openUrl, navigateUrl, meters } from "./map-trip.js";
import { accountPage, accountSave, startAccountSync } from "./account.js";
import { sensorsPage, updateSensorValues } from "./sensors.js";
import { SCENARIOS, simPanel } from "./sim-tests.js";

const TEXT = {
  brand: "شيفروليتي", english: "CHEVROLETY", subtitle: "لوحة تحكم السيارة الذكية — أفيو 2015",
  pages: { dashboard: "الرئيسية", gauges: "عداداتي", obd: "اتصال أجهزة العربية", faults: "الأعطال", trips: "الرحلات", map: "الخريطة", notifications: "الإشعارات", maintenance: "الصيانة", fuelLog: "الوقود والمصروفات", analytics: "الإحصائيات", folder: "ملف السيارة", account: "حسابي", sensors: "حساسات العربية", settings: "الإعدادات" },
  dashboardTitle: "مرحباً بك في", heroSub: "لوحة تحكم السيارة الذكية — أفيو 2015", demo: "وضع المحاكاة", running: "المحاكاة تعمل", stopped: "المحاكاة متوقفة", start: "تشغيل المحاكاة", stop: "إيقاف المحاكاة", reset: "إعادة ضبط المحاكاة",
  speed: "السرعة", rpm: "دورات المحرك", fuel: "مستوى الوقود", coolant: "حرارة سائل التبريد", voltage: "جهد البطارية", load: "حمل المحرك", kmh: "km/h", rpmUnit: "RPM", percent: "%", celsius: "°C", volt: "V",
  source: "مصدر السرعة", none: "لا توجد قراءة", estimated: "تقديري", fuelEstimate: "الوقود تقديري حتى دعم PID 012F في مرحلة القراءات الحقيقية.", fuelLow: "مستوى الوقود منخفض",
  health: "الفحص الدوري", healthGood: "سليم", healthWarn: "تحذير", healthDanger: "خطر", lastCheck: "آخر فحص", nextCheck: "الفحص القادم خلال", healthReason: "لا توجد ملاحظات حالياً.",
  menu: "القائمة الرئيسية", close: "إغلاق القائمة", mapTitle: "الخريطة والموقع", gpsStart: "تفعيل GPS", gpsStop: "إيقاف GPS", gpsPermission: "اسمح للمتصفح بالوصول إلى الموقع من إعدادات الموقع، وتأكد من فتح الموقع عبر HTTPS أو localhost.", gpsDenied: "تم رفض إذن الموقع. افتح إعدادات الموقع في المتصفح واسمح لهذا الموقع باستخدام الموقع ثم أعد المحاولة.", gpsWeak: "إشارة GPS ضعيفة أو غير متاحة. هذا لا يؤثر على العداد الرئيسي (OBD-II).",
  faultsTitle: "الأعطال والتنبيهات", faultsDesc: "الأكواد الحقيقية تتطلب اتصال OBD2 في المراحل القادمة.", faultsEmpty: "لا توجد أعطال مؤكدة من السيارة في هذه المرحلة.", alerts: "سجل التنبيهات", noAlerts: "لا توجد تنبيهات مسجلة.", tripsTitle: "الرحلات", tripsDesc: "عداد المسافة المستقل متاح من شاشة عداداتي.", tripsEmpty: "لم يبدأ تسجيل الرحلات بعد.",
  settingsTitle: "الإعدادات", appearance: "المظهر", themeDark: "الوضع الداكن", themeLight: "الوضع الفاتح", simulator: "المحاكاة", simulatorDesc: "كل بيانات المحاكاة اصطناعية وليست قراءة حقيقية من السيارة.", capacity: "سعة خزان الوقود (L)", rpmLimit: "بداية المنطقة الحمراء RPM", sound: "صوت التنبيهات", about: "حول التطبيق", aboutDesc: "شيفروليتي — لوحة تحكم ذكية لأفيو 2015.", install: "تنزيل الموقع", installHelp: "يمكنك تثبيت CHEVROLETY على هاتفك من زر «تنزيل الموقع» في القائمة الرئيسية.", version: "CHEVROLETY 4", installDone: "تم تثبيت التطبيق.",
  vehicle: "شيفروليه أفيو", year: "2015", notReal: "بيانات تجريبية", footer: "شيفروليتي — قراءات تجريبية. لا تعتمد عليها كبديل عن أجهزة القياس الأصلية.", started: "بدأت المحاكاة.", stoppedToast: "توقفت المحاكاة.", resetToast: "تمت إعادة ضبط المحاكاة.", themeChanged: "تم تغيير المظهر.", healthAlert: "تنبيه من الفحص الدوري",
  bluetoothInfo: "اتصال OBD2 متاح عبر Web Bluetooth في صفحة اتصال أجهزة العربية. يلزم Chrome على Android أو كمبيوتر متوافق، وHTTPS، وضغطة مباشرة من المستخدم.", offlineInfo: "GPS لا يحتاج إلى إنترنت؛ بلاطات الخرائط فقط تحتاج اتصالاً. قد يوقف نظام الهاتف GPS أو Bluetooth عند قفل الشاشة رغم طلب Wake Lock."
};
const CONFIG = { tickMs: 1000, healthMs: 30000, storageKey: "chevrolety-settings-v16", fuelCapacity: 45, rpmLimit: 6000 };
const EMPTY = { speed: null, rpm: null, coolant: null, voltage: null, load: null, throttle: null, iat: null, maf: null, map: null, fuel: null, stft: null, ltft: null, o2: null, timing: null };
const DEMO_START = { speed: 0, rpm: 850, coolant: 88, voltage: 13.9, load: 18, throttle: 8, iat: 29, maf: 2.4, map: 31, fuel: 72, stft: 1.5, ltft: 2.3, o2: 0.45, timing: 12 };
const state = { page: "dashboard", obdStatus: "disconnected", obdMessage: "لم يتم الاتصال بمحول OBD2 بعد.", running: false, theme: "dark", data: { ...EMPTY }, timer: null, healthTimer: null, healthAt: null, alerts: [], installPrompt: null, installed: false, gpsActive: false, gpsMessage: "", gps: { value: null, source: "none" }, zoomAllowed: false, fuelCapacity: 45, rpmLimit: 6000, sound: false, wakeLock: null, lastTick: Date.now(), distanceResetOpen: false, mapProvider: "google", pos: null, embedAt: 0, simOn: [], sim: {}, simFrozen: false };
const app = document.getElementById("app");
const $ = (selector, root = document) => root.querySelector(selector);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const random = (min, max) => Math.random() * (max - min) + min;
const fmt = (v, d = 0) => Number.isFinite(v) ? Number(v).toFixed(d) : "--";
const track = new TripTrack();
let audioCtx = null;
function unlockAudio() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; audioCtx ||= new A(); if (audioCtx.state === "suspended") audioCtx.resume(); } catch (_) { /* لا صوت */ } }
["pointerdown", "keydown", "touchstart"].forEach(ev => window.addEventListener(ev, unlockAudio, { passive: true }));
function ringTone() {
  if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
  if (!state.sound || !audioCtx || audioCtx.state !== "running") return;
  try {
    [880, 660].forEach((freq, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), at = audioCtx.currentTime + i * 0.22;
      o.type = "square"; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.18, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      o.connect(g); g.connect(audioCtx.destination); o.start(at); o.stop(at + 0.21);
    });
  } catch (_) { /* تجاهل */ }
}
const knownAlarms = new Set();
const alarms = new AlarmEngine({ ring: ringTone, onChange: list => {
  for (const a of list) if (!knownAlarms.has(a.key + a.at)) { knownAlarms.add(a.key + a.at); logAlert(a.text, a.level); }
  renderAlarmBar(list);
} });
function renderAlarmBar(list = alarms.list()) {
  const bar = $("#alarm-bar"); if (!bar) return;
  if (!list.length) { bar.hidden = true; bar.innerHTML = ""; return; }
  bar.hidden = false;
  bar.className = `alarm-bar ${list.some(a => a.level === "danger") ? "danger" : "warn"} ${alarms.ringing ? "ringing" : ""}`;
  bar.innerHTML = `<div class="alarm-text">${list.map(a => `<div class="alarm-item">${icon("alert", 18)}<span>${escapeHTML(a.text)}</span></div>`).join("")}</div>${alarms.ringing ? `<button class="btn primary alarm-ack" type="button" data-action="alarm-ack">تمام — إيقاف الرنين</button>` : `<small class="alarm-quiet">تم إيقاف الرنين — التنبيه باقٍ لحد ما القراءة ترجع طبيعية</small>`}`;
}
function logAlert(message, severity = "warn") { state.alerts.unshift({ message, severity, at: Date.now() }); state.alerts = state.alerts.slice(0, 50); }
const obdSpeed = new ObdSpeedChannel(); // مصدر العداد الرئيسي: OBD-II فقط
// العداد الرئيسي: OBD الحي، أو المحاكاة الصريحة، أو لا شيء. لا يقرأ GPS إطلاقاً.
function mainSpeed() {
  if (state.live) { const r = obdSpeed.read(); return { value: r.value, status: r.status }; }
  if (state.running) return { value: state.data.speed, status: "demo" };
  return { value: null, status: "none" };
}
const fusion = new SpeedFusion(updateSpeed, onPosition);
const distance = new DistanceTracker(updateDistanceUI);
const statusLabel = () => state.live ? "متصل بالسيارة" : state.running ? TEXT.running : "غير متصل بالسيارة";
let liveStop = null;
function goLive() {
  if (liveStop) return;
  if (state.running) stopDemo(true); alarms.clearAll();
  state.live = true; state.fuelReal = false; state.data = { ...EMPTY }; obdSpeed.reset(); requestWakeLock();
  liveStop = startLive(obd, {
    onData: v => {
      const { speed, ...rest } = v;
      if (speed !== undefined) obdSpeed.push(speed);   // السرعة تذهب لقناة OBD فقط
      Object.assign(state.data, rest);
      if ("fuel" in v) state.fuelReal = true;
      state.lastTick = Date.now(); updateLiveValues();
    },
    onLost: () => { endLive(); toast("انقطعت القراءات من المحول."); }
  });
  toast("اتصلت بالعربية — القراءات حية.");
}
function endLive() { if (liveStop) { liveStop(); liveStop = null; } state.live = false; state.fuelReal = false; state.data = { ...EMPTY }; obdSpeed.reset(); updateLiveValues(); }
const obd = new OBDConnection();
obd.addEventListener("status", event => {
  state.obdStatus = event.detail.status; state.obdMessage = event.detail.message;
  updateOBDStatusUI();
  if (event.detail.status === "connected") goLive(); else if (["disconnected", "reconnecting"].includes(event.detail.status)) endLive();
});
obd.addEventListener("log", () => updateOBDLogsUI());

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG.storageKey) || "{}");
    if (["dark", "light"].includes(saved.theme)) state.theme = saved.theme;
    if (Number.isFinite(saved.fuelCapacity)) state.fuelCapacity = clamp(saved.fuelCapacity, 20, 100);
    if (Number.isFinite(saved.rpmLimit)) state.rpmLimit = clamp(saved.rpmLimit, 3500, 8000);
    state.sound = saved.sound !== false; state.zoomAllowed = !!saved.zoomAllowed;
    if (["waze", "google"].includes(saved.mapProvider)) state.mapProvider = saved.mapProvider;
  } catch (error) { console.warn("Settings load failed", error); }
}
function saveSettings() {
  try { localStorage.setItem(CONFIG.storageKey, JSON.stringify({ theme: state.theme, fuelCapacity: state.fuelCapacity, rpmLimit: state.rpmLimit, sound: state.sound, zoomAllowed: state.zoomAllowed, mapProvider: state.mapProvider })); }
  catch (error) { console.warn("Settings save failed", error); }
}
function heading(title, desc, tag = "") { return `<div class="page-heading"><div><h1>${title}</h1><p>${desc}</p></div>${tag ? `<span class="tag">${tag}</span>` : ""}</div>`; }
function header() {
  return `<header class="topbar"><button class="icon-btn menu-btn" data-action="drawer-open" aria-label="${TEXT.menu}" aria-haspopup="dialog" aria-expanded="false">${icon("menu", 25)}</button><div class="brand"><img src="./logo.png" alt=""><div><div class="brand-name">${TEXT.brand}</div><div class="brand-en">${TEXT.english}</div><div class="brand-sub">${TEXT.subtitle}</div></div></div><div class="top-title">${TEXT.subtitle}</div><div class="top-actions"><div class="status"><i class="dot ${state.running || state.live ? "demo" : ""}"></i><span id="top-status">${statusLabel()}</span></div><button class="icon-btn" data-action="theme" aria-label="تغيير المظهر" data-theme-icon>${icon(state.theme === "dark" ? "sun" : "moon", 23)}</button></div></header>`;
}
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function drawer() {
  const items = Object.entries(TEXT.pages).map(([id, label]) => `<button class="drawer-link" type="button" data-page="${id}" aria-current="${state.page === id ? "page" : "false"}"><span class="nav-icon">${icon(({ dashboard: "home", gauges: "gauge", obd: "bluetooth", map: "map", faults: "alert", trips: "route", notifications: "bell", maintenance: "wrench", fuelLog: "fuel", analytics: "chart", folder: "folder", account: "user", sensors: "sensor", settings: "settings" })[id])}</span><span>${label}</span>${id === "obd" && obd.connected ? `<span class="connection-dot" aria-label="متصل"></span>` : ""}</button>`).join("");
  return `<div class="drawer-backdrop" data-action="drawer-close" aria-hidden="true"></div><aside class="drawer" id="app-drawer" role="dialog" aria-modal="true" aria-label="${TEXT.menu}" aria-hidden="true" inert><div class="drawer-head"><div class="drawer-brand"><img src="./logo.png" alt="">${TEXT.brand}</div><button class="icon-btn" data-action="drawer-close" aria-label="${TEXT.close}">${icon("close")}</button></div><nav class="drawer-nav" aria-label="${TEXT.menu}">${items}<button class="drawer-link install-link" id="install-link" type="button" data-action="install-app" ${isStandalone() ? "hidden" : ""}><span class="nav-icon">${icon("download", 22)}</span><span>تنزيل الموقع</span></button></nav><div class="drawer-foot">${TEXT.bluetoothInfo}<br>${TEXT.offlineInfo}</div></aside>`;
}
function dashboardPage() {
  const d = state.data, sp = mainSpeed().value;
  const tile = (label, key, text, ic) => `<div class="mini-metric"><div><small>${label}</small><strong data-value="${key}">${text}</strong></div><span class="symbol">${icon(ic, 27)}</span></div>`;
  return `<section class="panel home-hero"><div class="hero-car-wrap"><img class="hero-car car-night" onerror="this.parentNode.classList.add('img-failed');this.remove()" src="./car-night.jpg" loading="eager" decoding="async" alt="شيفروليه أفيو 2015"><img class="hero-car car-day" onerror="this.parentNode.classList.add('img-failed');this.remove()" src="./car-day.jpg" alt="شيفروليه أفيو 2015 — النهار" decoding="async"><div class="hero-car-fallback" aria-hidden="true">${icon("car", 80)}</div></div><div class="home-title"><strong>${TEXT.brand}</strong><span>${TEXT.vehicle} • ${TEXT.year}</span></div></section>
  <div class="metrics-strip">${tile(TEXT.speed, "speed", `${sp === null ? "--" : fmt(sp)} ${TEXT.kmh}`, "gauge")}${tile(TEXT.rpm, "rpm", `${fmt(d.rpm)} RPM`, "gauge")}${tile(TEXT.coolant, "coolant", `${fmt(d.coolant)} ${TEXT.celsius}`, "thermo")}${tile(TEXT.fuel, "fuel", `${fmt(d.fuel)}%`, "fuel")}${tile(TEXT.voltage, "voltage", `${fmt(d.voltage, 1)} ${TEXT.volt}`, "bolt")}</div>
  <div class="button-row home-actions"><button class="btn primary" data-page="gauges">${icon("gauge", 18)} <span>${TEXT.pages.gauges}</span></button><button class="btn" data-action="drawer-open">${icon("menu", 18)} <span>كل الأقسام</span></button></div>`;
}
const SENSORS = RULES.map(r => ({ key: r.key, label: r.label, unit: r.unit, d: ["voltage", "o2", "maf"].includes(r.key) ? 2 : ["stft", "ltft", "timing"].includes(r.key) ? 1 : 0 }));
function sensorsPanel() {
  return `<section class="panel" style="margin-top:15px"><div class="panel-head"><h3>قراءات الحساسات</h3><span class="pill">تنبيه تلقائي</span></div><div class="info-list">${SENSORS.map(s => `<div class="info-row${alarms.active.has(s.key) ? " is-alarm" : ""}"><span>${s.label}</span><strong id="sv-${s.key}" dir="ltr">--</strong></div>`).join("")}</div><p class="subtle">لو أي قراءة خرجت عن الحدود الطبيعية يرنّ التنبيه لحد ما تضغط «تمام».</p></section>`;
}
function gaugesPage() {
  const d = state.data, ms = mainSpeed();
  const obdLabel = ({ live: "متصل — قراءة حية", stale: "انقطعت القراءة", none: "غير متصل", demo: "محاكاة" })[ms.status];
  return `${heading(TEXT.pages.gauges, "العداد الرئيسي يقرأ من OBD-II فقط. عداد GPS الصغير موجود في صفحة الخريطة.", state.running ? "محاكاة" : "")}<div class="gauges-stack">${renderGaugeCard({ id: "speed", title: TEXT.speed, max: 220, unit: TEXT.kmh, value: ms.value, color: "#36a9ff", type: "speed" })}${renderGaugeCard({ id: "rpm", title: TEXT.rpm, max: 8000, unit: TEXT.rpmUnit, value: d.rpm, color: "#f4b638", type: "rpm", redline: state.rpmLimit })}${renderGaugeCard({ id: "fuel", title: TEXT.fuel, max: 100, unit: "%", value: d.fuel, color: "#39d56b", type: "fuel" })}</div>
  <section class="panel distance-panel"><div class="panel-head"><h2>المسافة المقطوعة</h2><span class="pill" id="distance-state">${distance.data.active ? "جارٍ الحساب..." : "متوقف"}</span></div><div class="distance-main"><strong id="distance-km">${fmt(distance.getBestDistance().km, 2)}</strong><span>km</span></div><div class="distance-stats"><div><small>مدة الرحلة</small><strong id="distance-duration">00:00:00</strong></div><div><small>متوسط السرعة</small><strong id="distance-average">-- km/h</strong></div></div><p class="subtle distance-source" id="distance-source">${distance.getBestDistance().source}</p><div class="distance-actions"><button class="btn primary" id="distance-toggle" data-action="distance-toggle">${distance.data.active ? "إيقاف مؤقت" : "ابدأ الحساب"}</button><button class="btn danger-outline" data-action="distance-reset">تصفير</button></div><p class="subtle">المسافة تُحسب من GPS الموبايل (عداد الرحلة)، وهي مستقلة عن العداد الرئيسي. تُشغَّل GPS من صفحة الخريطة أو عند بدء الرحلة.</p></section>
  <section class="panel" style="margin-top:15px"><div class="panel-head"><h3>${TEXT.source}</h3><span class="tag" id="speed-source">OBD-II</span></div><div class="info-row"><span>حالة OBD-II</span><strong id="obd-speed-state">${obdLabel}</strong></div><div class="info-row"><span>حالة GPS (للخريطة فقط)</span><strong id="gps-state">${state.gpsActive ? "يعمل" : "متوقف"}</strong></div><div class="info-row"><span>الوقود</span><strong id="fuel-state">${state.live && state.fuelReal ? "قراءة PID 012F" : "لا توجد قراءة"}</strong></div></section>${sensorsPanel()}`;
}
function obdPage() {
  const snap = obd.snapshot();
  const supported = obd.supported();
  const statusLabel = ({ disconnected: "غير متصل", searching: "جارٍ البحث عن الجهاز", connecting: "جارٍ الاتصال", initializing: "جارٍ تهيئة المحول", connected: "متصل وجاهز", reconnecting: "إعادة الاتصال تلقائياً" })[state.obdStatus] || state.obdStatus;
  const logRows = snap.logs.slice(0, 18).map(entry => `<div class="obd-log-row"><time>${time24(entry.at)}</time><span class="log-${entry.level}">${escapeHTML(entry.message)}</span></div>`).join("") || `<p class="subtle">سجل الاتصال سيظهر هنا.</p>`;
  return `${heading("اتصال أجهزة العربية", "اتصال لاسلكي بمحول OBD2 BLE وتهيئة ELM327 — دون قراءة PIDs في هذه المرحلة.", "المرحلة 2")}<section class="panel obd-hero"><div class="obd-icon-wrap">${icon("bluetooth", 42)}</div><div class="obd-status-copy"><strong id="obd-status-label">${statusLabel}</strong><p id="obd-status-message">${escapeHTML(state.obdMessage)}</p></div><span class="obd-status-indicator ${obd.connected ? "is-connected" : ""}" id="obd-status-indicator"></span></section>
  <div class="grid obd-grid"><section class="panel span-6"><div class="panel-head"><h2>إدارة الاتصال</h2><span class="pill">BLE / GATT</span></div><p class="subtle">اضغط اتصال، ثم اختر محول ELM327 من نافذة Chrome. اختيار الجهاز يجب أن يبدأ بلمسة مباشرة منك.</p><label class="field-label" for="obd-custom-service">Service UUID مخصص (اختياري)</label><input id="obd-custom-service" class="field obd-uuid-field" type="text" inputmode="text" autocomplete="off" placeholder="مثال: 0000ffe0-0000-1000-8000-00805f9b34fb"><p class="subtle">اتركه فارغاً للمحاولة التلقائية مع أشهر خدمات UART. إذا كان للمحول UUID خاص، أدخله قبل الاتصال.</p><div class="button-row"><button class="btn primary" id="obd-connect" data-action="obd-connect" ${obd.connected ? "disabled" : ""}>${icon("bluetooth", 18)} اتصال بالمحول</button><button class="btn danger-outline" id="obd-disconnect" data-action="obd-disconnect" ${obd.connected ? "" : "disabled"}>فصل الاتصال</button></div>${!supported ? `<p class="obd-warning">${!window.isSecureContext ? "يلزم فتح الموقع عبر HTTPS أو localhost." : "Web Bluetooth غير مدعوم في هذا المتصفح. جرّب Chrome على Android أو كمبيوتر متوافق."}</p>` : ""}</section>
  <section class="panel span-6"><div class="panel-head"><h2>معلومات المحول</h2><span class="pill">GATT</span></div><div class="obd-info-grid"><div><small>اسم الجهاز</small><strong id="obd-device-name">${escapeHTML(snap.deviceName || "--")}</strong></div><div><small>معرّف الجهاز</small><strong id="obd-device-id">${escapeHTML(snap.adapterInfo.id || "--")}</strong></div><div><small>بروتوكول السيارة</small><strong id="obd-protocol">${escapeHTML(snap.adapterInfo.protocol)}</strong></div><div><small>إصدار ELM</small><strong id="obd-version">${escapeHTML(snap.adapterInfo.version || "--")}</strong></div><div><small>خدمة BLE</small><strong id="obd-service">${escapeHTML(snap.adapterInfo.service || "--")}</strong></div><div><small>خصائص الاتصال</small><strong id="obd-characteristics">${snap.adapterInfo.write ? "كتابة + إشعارات" : "--"}</strong></div></div></section></div>
  <section class="panel obd-diagnostics"><div class="panel-head"><h2>سجل الاتصال والتشخيص</h2><span class="pill" id="obd-queue-state">Queue: ${snap.queueLength}</span></div><div class="obd-log" id="obd-log" aria-live="polite">${logRows}</div><p class="subtle">أوامر التهيئة المنفذة: ATZ، ATE0، ATL0، ATS0، ATH0، ATSP0، ATDP، ATDPN، ATI. لا يتم إرسال أوامر قراءة الحساسات أو مسح الأعطال هنا.</p></section>
  <section class="panel obd-notes"><h3>قبل الاتصال</h3><ul><li>السيارة متوقفة وفي مكان آمن، ويفضل تشغيل الإشعال حسب تعليمات محولك.</li><li>Web Bluetooth يحتاج HTTPS، ومتصفح Chrome حديثاً، وضغطة مباشرة من المستخدم.</li><li>محول Bluetooth Classic / SPP ليس BLE ولن يظهر كجهاز Web Bluetooth.</li><li>خدمات BLE تختلف بين الشركات؛ الاكتشاف التلقائي يجرب UART الشائع، ويمكن إدخال Service UUID المخصص.</li><li>هذه المرحلة تثبت قناة الاتصال وتهيئة ELM327 فقط؛ قراءات RPM والسرعة وباقي PIDs تبدأ في المرحلة 3.</li></ul></section>`;
}
function escapeHTML(value) { return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char]); }
function updateOBDStatusUI() {
  const label = $("#obd-status-label"), message = $("#obd-status-message"), indicator = $("#obd-status-indicator");
  const labels = { disconnected: "غير متصل", searching: "جارٍ البحث عن الجهاز", connecting: "جارٍ الاتصال", initializing: "جارٍ تهيئة المحول", connected: "متصل وجاهز", reconnecting: "إعادة الاتصال تلقائياً" };
  if (label) label.textContent = labels[state.obdStatus] || state.obdStatus;
  if (message) message.textContent = state.obdMessage;
  if (indicator) indicator.classList.toggle("is-connected", obd.connected);
  const connect = $("#obd-connect"), disconnect = $("#obd-disconnect");
  if (connect) connect.disabled = obd.connected || ["searching", "connecting", "initializing", "reconnecting"].includes(state.obdStatus);
  if (disconnect) disconnect.disabled = !obd.connected;
  const snap = obd.snapshot();
  const values = { "#obd-device-name": snap.deviceName || "--", "#obd-device-id": snap.adapterInfo.id || "--", "#obd-protocol": snap.adapterInfo.protocol, "#obd-version": snap.adapterInfo.version || "--", "#obd-service": snap.adapterInfo.service || "--", "#obd-characteristics": snap.adapterInfo.write ? "كتابة + إشعارات" : "--", "#obd-queue-state": `Queue: ${snap.queueLength}` };
  for (const [selector, value] of Object.entries(values)) { const node = $(selector); if (node) node.textContent = value; }
}
function updateOBDLogsUI() {
  const log = $("#obd-log"); if (!log) return;
  log.innerHTML = obd.snapshot().logs.slice(0, 18).map(entry => `<div class="obd-log-row"><time>${time24(entry.at)}</time><span class="log-${entry.level}">${escapeHTML(entry.message)}</span></div>`).join("") || `<p class="subtle">سجل الاتصال سيظهر هنا.</p>`;
}
async function connectOBD() {
  const button = $("#obd-connect"); if (button) button.disabled = true;
  try {
    await obd.connect({ customServiceUUID: $("#obd-custom-service")?.value || "" });
    toast("تم الاتصال بمحول OBD2 وتهيئة ELM327.");
  } catch (error) {
    console.error("OBD BLE connection failed", error);
    state.obdStatus = "disconnected"; state.obdMessage = error?.message || "تعذر الاتصال بمحول OBD2.";
    obd.log(state.obdMessage, "error"); updateOBDStatusUI();
    toast(state.obdMessage);
    if (obd.device?.gatt?.connected) await obd.disconnect().catch(() => {});
  } finally { updateOBDStatusUI(); }
}
async function disconnectOBD() { await obd.disconnect(); toast("تم فصل محول OBD2."); }
function tripPanel() {
  const best = distance.getBestDistance(), ms = distance.getDurationMs(), km = best.km;
  const avg = ms > 0 ? km / (ms / 3600000) : null;
  const t = Math.floor(ms / 1000), hh = String(Math.floor(t / 3600)).padStart(2, "0"), mm = String(Math.floor(t % 3600 / 60)).padStart(2, "0"), ss = String(t % 60).padStart(2, "0");
  return `<section class="panel trip-panel"><div class="panel-head"><h2>رحلتي</h2><span class="pill" id="trip-state">${distance.data.active ? "الرحلة شغالة" : "متوقفة"}</span></div><div class="trail-box" id="trail-box">${track.svg()}</div><div class="distance-stats trip-stats"><div><small>المسافة</small><strong id="trip-km">${fmt(km, 2)} km</strong></div><div><small>المدة</small><strong id="trip-time">${hh}:${mm}:${ss}</strong></div><div><small>متوسط السرعة</small><strong id="trip-avg">${avg === null ? "--" : fmt(avg, 1) + " km/h"}</strong></div></div><div class="button-row"><button class="btn ${distance.data.active ? "danger" : "primary"}" data-action="trip-toggle" id="trip-toggle">${distance.data.active ? "إيقاف الرحلة" : "ابدأ الرحلة"}</button><button class="btn danger-outline" data-action="trip-reset">مسح الرحلة</button></div><p class="subtle">بتتسجل من GPS الموبايل وتفضل محفوظة على جهازك.</p></section>`;
}
function mapFrameHTML() {
  if (!state.pos) return `<div class="map-placeholder"><div class="big-icon">${icon("pin", 44)}</div><p>اضغط «عرض موقعي» وسيب الموبايل يلتقط الـ GPS، وهتظهر الخريطة هنا.</p></div>`;
  const { lat, lon } = state.pos;
  return `<iframe class="map-frame" id="map-frame" title="الخريطة" loading="lazy" referrerpolicy="no-referrer" allow="geolocation" src="${embedUrl(state.mapProvider, lat, lon)}" data-lat="${lat}" data-lon="${lon}" data-provider="${state.mapProvider}"></iframe>`;
}
function miniSpeedoHTML() {
  const g = state.gps, v = g.value;
  const note = !state.gpsActive ? "GPS متوقف" : v === null ? "لا توجد سرعة GPS" : "GPS";
  return `<div class="mini-speedo ${v === null ? "is-off" : ""}" id="mini-speedo" role="status" aria-label="سرعة GPS"><strong id="mini-speed-value">${v === null ? "--" : fmt(v)}</strong><span>km/h</span><small id="mini-speed-note">${note}</small></div>`;
}
function mapPage() {
  const p = state.mapProvider, pos = state.pos, name = PROVIDERS[p].name;
  const seg = id => `<button class="seg-btn ${p === id ? "on" : ""}" type="button" data-action="map-provider" data-provider="${id}" aria-pressed="${p === id}">${PROVIDERS[id].name}</button>`;
  return `${heading(TEXT.mapTitle, "اختار Waze أو Google Maps، وهتشوف موقعك ورحلتك مباشرة.")}
  <section class="panel"><div class="panel-head"><h3>اختار الخريطة</h3><span class="pill" id="map-gps-pill">${state.gpsActive ? "GPS شغال" : "GPS متوقف"}</span></div><div class="seg">${seg("waze")}${seg("google")}</div>
  <div class="button-row" style="margin-top:12px"><button class="btn ${state.gpsActive ? "active" : "primary"}" data-action="gps-toggle">${icon(state.gpsActive ? "pause" : "pin", 18)} <span>${state.gpsActive ? "إيقاف GPS" : "عرض موقعي"}</span></button><a class="btn ${pos ? "" : "disabled"}" id="map-open" ${pos ? `href="${openUrl(p, pos.lat, pos.lon)}"` : `aria-disabled="true" tabindex="-1"`} target="_blank" rel="noopener noreferrer">فتح في ${name}</a></div>
  <div class="map-stage"><div class="map-wrap" id="map-wrap">${mapFrameHTML()}</div>${miniSpeedoHTML()}</div>
  <div class="info-list" style="margin-top:12px"><div class="info-row"><span>الموقع</span><strong id="map-coords" dir="ltr">${pos ? `${pos.lat.toFixed(5)}, ${pos.lon.toFixed(5)}` : "--"}</strong></div><div class="info-row"><span>دقة الموقع</span><strong id="map-acc" dir="ltr">${pos ? `±${fmt(pos.acc)} m` : "--"}</strong></div><div class="info-row"><span>سرعة GPS</span><strong id="map-speed" dir="ltr">${state.gps.value === null ? "--" : fmt(state.gps.value) + " km/h"}</strong></div></div>
  <label class="field-label" for="map-dest" style="margin-top:14px;display:block">وجهة (اختياري)</label><div class="dest-row"><input id="map-dest" class="field dest-field" type="text" autocomplete="off" placeholder="اسم مكان أو عنوان"><button class="btn primary" data-action="map-navigate">ابدأ الملاحة في ${name}</button></div>
  <p class="subtle" id="map-msg">${escapeHTML(state.gpsMessage || TEXT.offlineInfo)}</p></section>
  <div style="margin-top:15px">${tripPanel()}</div>`;
}
function updateMapUI() {
  const pos = state.pos, set = (sel, v) => { const n = $(sel); if (n) n.textContent = v; };
  if (pos) {
    set("#map-msg", "تم تحديد موقعك."); state.gpsMessage = "تم تحديد موقعك.";
    set("#map-coords", `${pos.lat.toFixed(5)}, ${pos.lon.toFixed(5)}`); set("#map-acc", `±${fmt(pos.acc)} m`);
    const open = $("#map-open"); if (open) { open.href = openUrl(state.mapProvider, pos.lat, pos.lon); open.classList.remove("disabled"); }
    const wrap = $("#map-wrap");
    if (wrap) {
      const frame = $("#map-frame");
      const moved = frame ? meters({ lat: Number(frame.dataset.lat), lon: Number(frame.dataset.lon) }, pos) : Infinity;
      if (!frame || (moved > 60 && Date.now() - state.embedAt > 8000)) { state.embedAt = Date.now(); wrap.innerHTML = mapFrameHTML(); }
    }
  }
  set("#map-speed", state.gps.value === null ? "--" : `${fmt(state.gps.value)} km/h`);
  updateMiniSpeedo();
  set("#map-gps-pill", state.gpsActive ? "GPS شغال" : "GPS متوقف");
  const trail = $("#trail-box"); if (trail) trail.innerHTML = track.svg();
  updateTripStats();
}
function updateMiniSpeedo() {
  const box = $("#mini-speedo"); if (!box) return;
  const v = state.gps.value;
  box.classList.toggle("is-off", v === null);
  $("#mini-speed-value").textContent = v === null ? "--" : fmt(v);
  $("#mini-speed-note").textContent = !state.gpsActive ? "GPS متوقف" : v === null ? "لا توجد سرعة GPS" : "GPS";
}
function updateTripStats() {
  const best = distance.getBestDistance(), ms = distance.getDurationMs();
  const set = (sel, v) => { const n = $(sel); if (n) n.textContent = v; };
  const t = Math.floor(ms / 1000);
  set("#trip-km", `${fmt(best.km, 2)} km`);
  set("#trip-time", `${String(Math.floor(t / 3600)).padStart(2, "0")}:${String(Math.floor(t % 3600 / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  set("#trip-avg", ms > 0 ? `${fmt(best.km / (ms / 3600000), 1)} km/h` : "--");
  set("#trip-state", distance.data.active ? "الرحلة شغالة" : "متوقفة");
  set("#trip-toggle", distance.data.active ? "إيقاف الرحلة" : "ابدأ الرحلة");
}
function toggleTrip() {
  if (distance.data.active) distance.pause();
  else { distance.start(); requestWakeLock(); if (!state.gpsActive) toggleGPS(); }
  updateTripStats();
  const b = $("#trip-toggle"); if (b) b.className = `btn ${distance.data.active ? "danger" : "primary"}`;
}
function navigateTo() {
  const dest = $("#map-dest")?.value.trim();
  if (!dest) { toast("اكتب الوجهة الأول."); return; }
  window.open(navigateUrl(state.mapProvider, dest), "_blank", "noopener");
}
function faultsPage() { return `${heading(TEXT.faultsTitle, TEXT.faultsDesc)}<div class="grid"><section class="panel span-6 empty-state"><div><div class="big-icon">${icon("alert", 44)}</div><h3>${TEXT.faultsEmpty}</h3><p>قراءة DTC غير متاحة قبل اتصال OBD2 في المراحل التالية.</p></div></section><section class="panel span-6"><div class="panel-head"><h3>${TEXT.alerts}</h3></div><div class="info-list">${state.alerts.length ? state.alerts.map(a => `<div class="info-row"><span>${dateTime24(a.at)}</span><strong>${a.message}</strong></div>`).join("") : `<p class="subtle">${TEXT.noAlerts}</p>`}</div></section></div>`; }
function tripsPage() { return `${heading(TEXT.tripsTitle, "مسارك ومسافتك من GPS الموبايل.")}${tripPanel()}`; }
function settingsPage() { return `${heading(TEXT.settingsTitle, "اضبط سلوك العدادات والتنبيهات.")}<div class="grid"><section class="panel span-6"><div class="panel-head"><h3>${TEXT.appearance}</h3></div><div class="setting-row"><span>${state.theme === "dark" ? TEXT.themeDark : TEXT.themeLight}</span><button class="btn" data-action="theme">تبديل المظهر</button></div><label class="setting-row"><span>رنين تنبيهات الحساسات</span><input type="checkbox" data-setting="sound" ${state.sound ? "checked" : ""}></label><div class="setting-row"><span>اختبار الرنين</span><button class="btn" data-action="alarm-test">تجربة تنبيه</button></div><label class="setting-row"><span>السماح بالتكبير (لإمكانية الوصول)</span><input type="checkbox" data-setting="zoom" ${state.zoomAllowed ? "checked" : ""}></label></section><section class="panel span-6"><div class="panel-head"><h3>معايرة العدادات</h3></div><label class="setting-row"><span>${TEXT.capacity}</span><input class="field" type="number" min="20" max="100" step="1" data-setting="capacity" value="${state.fuelCapacity}"></label><label class="setting-row"><span>${TEXT.rpmLimit}</span><input class="field" type="number" min="3500" max="8000" step="100" data-setting="rpmLimit" value="${state.rpmLimit}"></label></section><section class="panel span-6"><div class="panel-head"><h3>${TEXT.simulator}</h3></div><p class="subtle">${TEXT.simulatorDesc}</p><div class="button-row"><button class="btn primary" data-action="toggle-demo">${state.running ? TEXT.stop : TEXT.start}</button><button class="btn" data-action="reset">${TEXT.reset}</button></div></section><section class="panel span-6"><div class="panel-head"><h3>${TEXT.about}</h3></div><p class="subtle">${TEXT.aboutDesc}</p><p class="subtle">${TEXT.bluetoothInfo}</p><p class="subtle">${TEXT.installHelp}</p><strong>${TEXT.version}</strong><button class="btn ${isStandalone() ? "install-hidden" : ""}" id="install-button" data-action="install-app">${icon("download", 18)} <span>${TEXT.install}</span></button></section>${simPanel(state.simOn)}</div>`; }
const views = { dashboard: dashboardPage, gauges: gaugesPage, obd: obdPage, map: mapPage, faults: faultsPage, trips: tripsPage, settings: settingsPage, notifications: () => mods.notificationsPage(state.alerts, dateTime24), maintenance: mods.maintPage, fuelLog: mods.fuelPage, analytics: mods.analyticsPage, folder: mods.folderPage, account: accountPage, sensors: sensorsPage };
function renderPage() {
  const main = $("main");
  if (main) {
    try { main.innerHTML = (views[state.page] || dashboardPage)(); }
    catch (error) { console.error("Page render failed", error); main.innerHTML = `<section class="panel empty-state"><div><h3>حصلت مشكلة في عرض الصفحة دي</h3><p>بياناتك سليمة. ارجع للرئيسية.</p><div class="button-row"><button class="btn primary" data-page="dashboard">الرئيسية</button></div></div></section>`; }
  }
  document.querySelectorAll(".drawer-link").forEach(button => button.setAttribute("aria-current", button.dataset.page === state.page ? "page" : "false"));
  updateLiveValues();
  updateDistanceUI(distance.snapshot ? distance.snapshot() : { ...distance.data, best: distance.getBestDistance(), durationMs: distance.getDurationMs() });
}
function renderShell() {
  paintTheme(); paintZoom();
  app.innerHTML = `<div class="app-shell">${header()}<div class="alarm-bar" id="alarm-bar" role="alert" hidden></div><main></main><footer class="footer">${TEXT.footer}</footer>${drawer()}<div class="toast-wrap" id="toast-wrap" aria-live="polite"></div><div class="confirm-layer" id="install-help" hidden><section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="install-help-title"><h2 id="install-help-title"></h2><ol class="install-steps" id="install-help-steps"></ol><div class="button-row"><button class="btn primary" data-action="install-help-close">حسناً</button></div></section></div><div class="confirm-layer" id="distance-confirm" hidden><section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="distance-confirm-title"><h2 id="distance-confirm-title">تصفير المسافة؟</h2><p>سيتم حذف المسافة والمدة المحفوظتين لهذا العداد. لا يمكن التراجع عن ذلك.</p><div class="button-row"><button class="btn danger" data-action="distance-reset-confirm">نعم، صفّر العداد</button><button class="btn" data-action="distance-reset-cancel">إلغاء</button></div></section></div></div>`;
  renderPage(); app.setAttribute("aria-busy", "false");
}
function toast(message, ms = 4000) { const wrap = $("#toast-wrap"); if (!wrap) return; while (wrap.children.length >= 3) wrap.firstChild.remove(); const node = document.createElement("div"); node.className = "toast"; node.setAttribute("role", "status"); node.textContent = message; wrap.append(node); setTimeout(() => node.remove(), ms); }
function openDrawer() { const drawerEl = $("#app-drawer"), backdrop = $(".drawer-backdrop"); drawerEl.removeAttribute("inert"); drawerEl.classList.add("open"); backdrop.classList.add("open"); drawerEl.setAttribute("aria-hidden", "false"); $("[data-action='drawer-open']")?.setAttribute("aria-expanded", "true"); $(".drawer-link")?.focus(); }
function closeDrawer() { const drawerEl = $("#app-drawer"), backdrop = $(".drawer-backdrop"); if (!drawerEl) return; drawerEl.classList.remove("open"); backdrop.classList.remove("open"); drawerEl.setAttribute("aria-hidden", "true"); drawerEl.setAttribute("inert", ""); $("[data-action='drawer-open']")?.setAttribute("aria-expanded", "false"); }
function setPage(page) { if (!views[page]) return; state.page = page; renderPage(); closeDrawer(); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
function updateSpeed(info) {
  // قناة GPS فقط: تغذّي عداد الخريطة الصغير وعداد الرحلة، ولا تلمس العداد الرئيسي.
  state.gps = { value: info.value, source: info.source };
  if (info.position) distance.addGPS(info.position);
  if (info.error) { state.gpsMessage = info.error.code === 1 ? TEXT.gpsDenied : TEXT.gpsWeak; toast(state.gpsMessage); if (info.error.code === 1) { state.gpsActive = false; fusion.stopGPS(); } }
  if (info.value !== null && info.source !== "none") distance.addSpeed(info.value, info.source);
  updateMiniSpeedo();
  const mapSpeed = $("#map-speed"); if (mapSpeed) mapSpeed.textContent = info.value === null ? "--" : `${fmt(info.value)} km/h`;
  const gs = $("#gps-state"); if (gs) gs.textContent = state.gpsActive ? "يعمل" : "متوقف";
}
function onPosition(position) {
  const c = position.coords;
  state.pos = { lat: c.latitude, lon: c.longitude, acc: c.accuracy, at: Number(position.timestamp) || Date.now() };
  if (distance.data.active) track.add(position);
  if (state.page === "map" || state.page === "trips") updateMapUI();
}
function updateLiveValues() {
  const d = state.data, ms = mainSpeed();
  alarms.evaluate({ ...d, speed: ms.value, rpmLimit: state.rpmLimit });
  for (const s of SENSORS) { const n = $(`#sv-${s.key}`); if (!n) continue; const val = s.key === "speed" ? ms.value : d[s.key]; n.textContent = val == null ? "--" : `${fmt(val, s.d)} ${s.unit}`; n.closest(".info-row")?.classList.toggle("is-alarm", alarms.active.has(s.key)); }
  updateSensorValues(d, ms.value, alarms.active);
  const set = (selector, value) => { const node = $(selector); if (node && node.textContent !== value) node.textContent = value; };
  set('[data-value="speed"]', `${ms.value === null ? "--" : fmt(ms.value)} ${TEXT.kmh}`);
  set('[data-value="rpm"]', `${fmt(d.rpm)} RPM`);
  set('[data-value="coolant"]', `${fmt(d.coolant)} ${TEXT.celsius}`);
  set('[data-value="fuel"]', d.fuel === null ? "--" : `${fmt(d.fuel)}%`);
  set('[data-value="voltage"]', `${fmt(d.voltage, 1)} ${TEXT.volt}`);
  updateGauges({ speed: ms.value, rpm: d.rpm, fuel: d.fuel, rpmLimit: state.rpmLimit, speedStatus: ms.status, fuelReal: state.live && state.fuelReal });
  set("#obd-speed-state", ({ live: "متصل — قراءة حية", stale: "انقطعت القراءة", none: "غير متصل", demo: "محاكاة" })[ms.status]);
  set("#fuel-state", state.live && state.fuelReal ? "قراءة PID 012F" : "لا توجد قراءة");
  set("#gps-state", state.gpsActive ? "يعمل" : "متوقف");
  set("#top-status", statusLabel());
  const dot = $(".status .dot"); if (dot) dot.classList.toggle("demo", state.running || state.live);
}
function tick() {
  if (!state.running || state.simFrozen) return;
  const d = state.data;
  if (d.speed === null) Object.assign(d, DEMO_START);
  d.speed = clamp(d.speed + random(-6, 8), 0, 145);
  d.rpm = d.speed < 2 ? random(750, 950) : clamp(850 + d.speed * random(25, 36), 850, 6800);
  d.coolant = clamp(d.coolant + random(-.12, .12), 84, 101);
  d.voltage = clamp(d.voltage + random(-.025, .025), 12.4, 14.6);
  d.load = clamp(14 + d.speed * random(.2, .48), 10, 85);
  d.throttle = clamp(d.load * random(.45, .85), 4, 78);
  d.iat = clamp(d.iat + random(-.12, .12), 24, 45);
  d.maf = clamp(d.rpm * d.load * .00042, 1, 25);
  d.map = clamp(24 + d.load * .72, 20, 95);
  d.stft = clamp(d.stft + random(-.4, .4), -8, 8); d.ltft = clamp(d.ltft + random(-.1, .1), -6, 6);
  d.o2 = clamp(.45 + Math.sin(Date.now() / 700) * .35, .1, .9); d.timing = clamp(10 + d.rpm / 280, 5, 38);
  const litersPerHour = clamp(d.maf * .28, .4, 7);
  d.fuel = clamp(d.fuel - (litersPerHour / state.fuelCapacity) * 100 / 3600, 0, 100);
  Object.assign(d, state.sim); // قيم اختبارات المحاكاة (لو شغّال اختبار)
  if (d.fuel < 8 && Math.random() < .03) pushAlert(TEXT.fuelLow, "warn");
  state.lastTick = Date.now();
  updateLiveValues();
}
function startDemo() { if (state.running) return; if (state.live) { toast("المحاكاة لا تعمل أثناء الاتصال بالسيارة."); return; } state.running = true; state.data = { ...DEMO_START }; state.lastTick = Date.now(); requestWakeLock(); healthCheck(); toast(TEXT.started); updateLiveValues(); refreshDemoUI(); }
function stopDemo(silent = false) { if (!state.running) return; state.running = false; state.simOn = []; state.sim = {}; state.simFrozen = false; state.data = { ...EMPTY }; updateLiveValues(); if (!silent) { toast(TEXT.stoppedToast); refreshDemoUI(); } }
function refreshDemoUI() { if (state.page === "settings" || state.page === "gauges") renderPage(); }
function simRecompute() {
  state.sim = {}; state.simFrozen = false;
  for (const id of state.simOn) { const sc = SCENARIOS.find(x => x.id === id); if (!sc) continue; if (sc.frozen) state.simFrozen = true; else Object.assign(state.sim, typeof sc.effect === "function" ? sc.effect(state) : sc.effect); }
  if (state.running) { Object.assign(state.data, state.sim); updateLiveValues(); }
}
function simToggle(id) {
  const sc = SCENARIOS.find(x => x.id === id); if (!sc) return;
  if (state.live) { toast("الاختبارات مش بتشتغل وأنت متصل بالعربية."); return; }
  if (!state.running) startDemo();
  const on = state.simOn.includes(id);
  state.simOn = on ? state.simOn.filter(x => x !== id) : [...state.simOn, id];
  simRecompute();
  if (!on && sc.frozen) setTimeout(healthCheck, 5000);
  toast(on ? `اتقفل اختبار: ${sc.title}` : `اشتغل اختبار: ${sc.title}`); renderPage();
}
function simOff() { state.simOn = []; simRecompute(); alarms.clearAll(); toast("اتقفلت كل الاختبارات."); renderPage(); }
function resetDemo() { state.data = state.running ? { ...DEMO_START } : { ...EMPTY }; updateLiveValues(); toast(TEXT.resetToast); }
function pushAlert(message, severity = "warn") { state.alerts.unshift({ message, severity, at: Date.now() }); state.alerts = state.alerts.slice(0, 50); toast(message); if (navigator.vibrate) navigator.vibrate(severity === "danger" ? [180, 80, 180] : 100); if (state.sound) playAlertTone(); }
function playAlertTone() { try { const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return; const context = new Audio(), oscillator = context.createOscillator(), gain = context.createGain(); oscillator.frequency.value = 740; gain.gain.value = .035; oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + .18); oscillator.onended = () => context.close(); } catch (error) { console.warn("Audio alert unavailable", error); } }
function healthCheck() {
  const d = state.data; let severity = "good", reasons = [];
  const noSource = !state.running && !state.live;
  if (!noSource && Date.now() - state.lastTick > 4000) { severity = "danger"; reasons.push("القراءات لم تتحدث"); }
  if (!noSource && d.coolant === null) { /* لا قراءة بعد */ }
  else if (d.coolant > 112) { severity = "danger"; reasons.push("حرارة سائل التبريد في نطاق خطر"); }
  else if (d.coolant !== null && d.coolant > 105) { severity = severity === "danger" ? severity : "warn"; reasons.push("حرارة سائل التبريد مرتفعة"); }
  if (d.voltage !== null && (d.voltage < 11.8 || d.voltage > 15.2)) { severity = "danger"; reasons.push("جهد البطارية خارج النطاق"); }
  else if (d.voltage !== null && d.voltage < 12.2) { severity = severity === "danger" ? severity : "warn"; reasons.push("جهد البطارية منخفض"); }
  const sp = mainSpeed().value;
  if (sp !== null && sp > 180) { severity = severity === "danger" ? severity : "warn"; reasons.push("السرعة مرتفعة"); }
  if (d.rpm !== null && d.rpm >= state.rpmLimit) { severity = "danger"; reasons.push("دورات المحرك تجاوزت الحد الأحمر المحدد"); }
  else if (d.rpm !== null && d.rpm >= state.rpmLimit * .95) { severity = severity === "danger" ? severity : "warn"; reasons.push("دورات المحرك تقترب من المنطقة الحمراء"); }
  state.healthAt = Date.now();
  const label = noSource ? "لا توجد قراءات" : severity === "good" ? TEXT.healthGood : severity === "warn" ? TEXT.healthWarn : TEXT.healthDanger;
  const badge = $("#health-badge"), status = $("#health-status"), reason = $("#health-reason"), last = $("#health-last");
  if (badge) badge.textContent = label;
  if (status) { status.textContent = label; status.className = `health-status ${severity === "good" ? "" : severity}`; }
  if (reason) reason.textContent = reasons.join(" • ") || TEXT.healthReason;
  if (last) last.textContent = time24(state.healthAt);
  updateLiveValues();
}
function time24(timestamp) { return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(timestamp)); }
function dateTime24(timestamp) { return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(timestamp)); }
async function requestWakeLock() { if (!("wakeLock" in navigator)) return; try { state.wakeLock = await navigator.wakeLock.request("screen"); state.wakeLock.addEventListener("release", () => state.wakeLock = null); } catch (error) { console.info("Wake Lock unavailable", error); } }
async function toggleGPS() {
  if (state.gpsActive) { fusion.stopGPS(); state.gpsActive = false; state.gps = { value: null, source: "none" }; state.gpsMessage = "تم إيقاف GPS."; if (distance.data.active) { distance.pause(); } renderPage(); return; }
  try { fusion.startGPS(); state.gpsActive = true; state.gpsMessage = "جارٍ انتظار إشارة GPS. قد يستغرق تحديد الموقع بعض الوقت."; requestWakeLock(); renderPage(); toast("تم طلب الموقع. انتظر ظهور قراءة GPS."); }
  catch (error) { state.gpsMessage = error.message || TEXT.gpsPermission; toast(state.gpsMessage); renderPage(); }
}
function paintTheme() {
  const light = state.theme === "light";
  document.body.classList.toggle("light", light);
  document.documentElement.style.colorScheme = light ? "light" : "dark"; // يمنع الوضع الداكن التلقائي للمتصفح
  document.querySelector('meta[name="color-scheme"]')?.setAttribute("content", light ? "only light" : "only dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#edf1f6" : "#080d16");
  const b = $("[data-theme-icon]"); if (b) b.innerHTML = icon(light ? "moon" : "sun", 23);
}
function applyTheme() { state.theme = state.theme === "dark" ? "light" : "dark"; saveSettings(); paintTheme(); if (state.page === "settings") renderPage(); toast(TEXT.themeChanged); }
function paintZoom() {
  document.documentElement.classList.toggle("zoom-allowed", state.zoomAllowed);
  document.querySelector('meta[name="viewport"]')?.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover" + (state.zoomAllowed ? "" : ", maximum-scale=1"));
}
const ua = navigator.userAgent || "";
const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function installSteps() {
  if (isIOS) return { title: "تثبيت CHEVROLETY على iPhone / iPad", steps: ["افتح الموقع من متصفح Safari (التثبيت غير متاح من المتصفحات الأخرى على iOS ما عدا بعض الإصدارات الحديثة).", "اضغط زر المشاركة (المربع والسهم لأعلى) أسفل الشاشة.", "اختر «إضافة إلى الشاشة الرئيسية» ثم اضغط «إضافة»."] };
  if (!window.isSecureContext) return { title: "التثبيت غير متاح", steps: ["يلزم فتح الموقع عبر HTTPS ليتمكن المتصفح من تثبيت التطبيق."] };
  if (/firefox/i.test(ua) && !/android/i.test(ua)) return { title: "تثبيت CHEVROLETY", steps: ["Firefox على الكمبيوتر لا يدعم تثبيت التطبيقات. افتح الموقع من Chrome أو Edge ثم اختر «تثبيت»."] };
  return { title: "تثبيت CHEVROLETY", steps: ["افتح قائمة المتصفح (⋮ أو ⋯).", "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».", "أكّد التثبيت، وسيظهر CHEVROLETY بين تطبيقاتك."] };
}
function showInstallHelp() {
  const { title, steps } = installSteps();
  const layer = $("#install-help"); if (!layer) return;
  $("#install-help-title").textContent = title;
  $("#install-help-steps").innerHTML = steps.map(s => `<li>${escapeHTML(s)}</li>`).join("");
  layer.removeAttribute("hidden"); closeDrawer();
  $("[data-action='install-help-close']", layer)?.focus();
}
function hideInstallHelp() { $("#install-help")?.setAttribute("hidden", ""); }
async function installApp() {
  if (isStandalone() || state.installed) { updateInstallButton(); return; }
  if (!state.installPrompt) { showInstallHelp(); return; }   // المتصفح لا يوفر beforeinstallprompt: نعرض الخطوات اليدوية
  const promptEvent = state.installPrompt; state.installPrompt = null; window.__installPrompt = null;
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice?.outcome === "accepted") { closeDrawer(); } else { toast("تم إلغاء التثبيت. يمكنك المحاولة لاحقاً من «تنزيل الموقع»."); }
  } catch (error) { console.info("Install prompt failed", error); showInstallHelp(); }
  updateInstallButton();
}
function updateInstallButton() {
  const hide = isStandalone() || state.installed;
  const link = $("#install-link"); if (link) link.hidden = hide;
  const button = $("#install-button"); if (button) button.classList.toggle("install-hidden", hide);
}
function updateSettings(target) {
  if (target.dataset.setting === "sound") state.sound = target.checked;
  if (target.dataset.setting === "zoom") { state.zoomAllowed = target.checked; paintZoom(); }
  if (target.dataset.setting === "capacity") state.fuelCapacity = clamp(Number(target.value) || 45, 20, 100);
  if (target.dataset.setting === "rpmLimit") state.rpmLimit = clamp(Number(target.value) || 6000, 3500, 8000);
  saveSettings(); updateLiveValues();
  if (state.page === "settings" && ["capacity", "rpmLimit"].includes(target.dataset.setting)) target.value = target.dataset.setting === "capacity" ? state.fuelCapacity : state.rpmLimit;
}
function updateDistanceUI(data) {
  const km = $("#distance-km"); if (!km) return;
  km.textContent = fmt(data.best.km, 2);
  $("#distance-state").textContent = data.active ? "جارٍ الحساب..." : data.pausedAt ? "متوقف مؤقتاً" : "متوقف";
  $("#distance-toggle").textContent = data.active ? "إيقاف مؤقت" : "ابدأ الحساب";
  const totalSeconds = Math.floor(data.durationMs / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  $("#distance-duration").textContent = `${hours}:${minutes}:${seconds}`;
  const average = data.durationMs > 0 ? data.best.km / (data.durationMs / 3600000) : null;
  $("#distance-average").textContent = average === null ? "-- km/h" : `${fmt(average, 1)} km/h`;
  $("#distance-source").textContent = data.best.source;
}
function toggleDistance() { if (distance.data.active) distance.pause(); else { distance.start(); requestWakeLock(); } updateDistanceUI({ ...distance.data, best: distance.getBestDistance(), durationMs: distance.getDurationMs() }); }
function showDistanceConfirm() { $("#distance-confirm")?.removeAttribute("hidden"); }
function hideDistanceConfirm() { $("#distance-confirm")?.setAttribute("hidden", ""); }

app.addEventListener("click", event => {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) { setPage(pageButton.dataset.page); return; }
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  if (action === "drawer-open") openDrawer();
  else if (action === "drawer-close") closeDrawer();
  else if (action === "toggle-demo") state.running ? stopDemo() : startDemo();
  else if (action === "reset") resetDemo();
  else if (action === "theme") applyTheme();
  else if (action === "gps-toggle") toggleGPS();
  else if (action === "install" || action === "install-app") installApp();
  else if (action === "install-help-close") hideInstallHelp();
  else if (action === "alarm-ack") { alarms.ack(); }
  else if (action === "alarm-test") { unlockAudio(); alarms.test(); }
  else if (action === "distance-toggle") toggleDistance();
  else if (action === "distance-reset") showDistanceConfirm();
  else if (action === "distance-reset-cancel") hideDistanceConfirm();
  else if (action === "distance-reset-confirm") { distance.reset(); hideDistanceConfirm(); toast("تم تصفير عداد المسافة."); }
  else if (action === "map-provider") { state.mapProvider = event.target.closest("[data-provider]").dataset.provider; saveSettings(); renderPage(); }
  else if (action === "map-navigate") navigateTo();
  else if (action === "trip-toggle") toggleTrip();
  else if (action === "trip-reset") { distance.reset(); track.reset(); renderPage(); toast("تم مسح الرحلة."); }
  else if (action === "obd-connect") connectOBD();
  else if (action === "obd-disconnect") disconnectOBD();
  else if (action === "account-save") accountSave(toast);
  else if (action === "sim-toggle") simToggle(event.target.closest("[data-sim]").dataset.sim);
  else if (action === "sim-off") simOff();
});
app.addEventListener("change", event => { if (event.target.matches("[data-setting]")) updateSettings(event.target); });
window.addEventListener("keydown", event => { if (event.key === "Escape") { closeDrawer(); hideDistanceConfirm(); hideInstallHelp(); } });
state.installPrompt = window.__installPrompt || null;
window.addEventListener("chevrolety-installready", () => { state.installPrompt = window.__installPrompt; updateInstallButton(); });
window.addEventListener("appinstalled", () => { state.installed = true; state.installPrompt = null; hideInstallHelp(); updateInstallButton(); toast(TEXT.installDone); });
matchMedia("(display-mode: standalone)").addEventListener?.("change", updateInstallButton);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { healthCheck(); if (state.running || distance.data.active) requestWakeLock(); } });

loadSettings();
renderShell();
state.timer = setInterval(tick, CONFIG.tickMs); // مؤقت واحد فقط؛ tick() يتجاهل التنفيذ إذا كانت المحاكاة متوقفة
state.healthTimer = setInterval(healthCheck, CONFIG.healthMs);
state.speedTimer = setInterval(() => { fusion.reconcile(); if (document.visibilityState === "visible") updateLiveValues(); }, 1000); // كشف انقطاع GPS/OBD
state.distanceUiTimer = setInterval(() => { if (state.page === "map" || state.page === "trips") updateTripStats(); if (state.page === "gauges") updateDistanceUI({ ...distance.data, best: distance.getBestDistance(), durationMs: distance.getDurationMs() }); }, 1000);
setTimeout(healthCheck, 1000);
startAccountSync();
updateInstallButton();
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(error => console.warn("Service worker registration failed", error));

app.addEventListener("click", event => { mods.handleClick(event, () => renderPage(), toast); });
app.addEventListener("change", event => { if (event.target.matches("[data-mod-import]")) mods.handleImport(event.target, () => renderPage(), toast); });
