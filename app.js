import * as mods from "./modules.js";
import { SpeedFusion } from "./speed-fusion.js";
import { startLive } from "./obd-live.js";
import { renderGaugeCard, updateGauges } from "./gauges.js";
import { DistanceTracker } from "./distance-tracker.js";
import { icon } from "./icons.js";
import { OBDConnection } from "./obd-ble.js";

const TEXT = {
  brand: "شيفروليتي", english: "CHEVROLETY", subtitle: "لوحة تحكم السيارة الذكية — أفيو 2015",
  pages: { dashboard: "الرئيسية", gauges: "عداداتي", obd: "اتصال أجهزة العربية", faults: "الأعطال", trips: "الرحلات", map: "الخريطة", notifications: "الإشعارات", maintenance: "الصيانة", fuelLog: "الوقود والمصروفات", analytics: "الإحصائيات", folder: "ملف السيارة", settings: "الإعدادات" },
  dashboardTitle: "مرحباً بك في", heroSub: "لوحة تحكم السيارة الذكية — أفيو 2015", demo: "وضع المحاكاة", running: "المحاكاة تعمل", stopped: "المحاكاة متوقفة", start: "تشغيل المحاكاة", stop: "إيقاف المحاكاة", reset: "إعادة ضبط المحاكاة",
  speed: "السرعة", rpm: "دورات المحرك", fuel: "مستوى الوقود", coolant: "حرارة سائل التبريد", voltage: "جهد البطارية", load: "حمل المحرك", kmh: "km/h", rpmUnit: "RPM", percent: "%", celsius: "°C", volt: "V",
  source: "مصدر السرعة", none: "لا توجد قراءة", estimated: "تقديري", fuelEstimate: "الوقود تقديري حتى دعم PID 012F في مرحلة القراءات الحقيقية.", fuelLow: "مستوى الوقود منخفض",
  health: "الفحص الدوري", healthGood: "سليم", healthWarn: "تحذير", healthDanger: "خطر", lastCheck: "آخر فحص", nextCheck: "الفحص القادم خلال", healthReason: "لا توجد ملاحظات حالياً.",
  menu: "القائمة الرئيسية", close: "إغلاق القائمة", mapTitle: "الخريطة والموقع", mapDesc: "تجهيز GPS للسرعة الآن؛ الخريطة وتسجيل المسارات في المرحلة الخامسة.", mapMessage: "يمكن تشغيل GPS هنا لاختبار مصدر السرعة.", gpsStart: "تفعيل GPS", gpsStop: "إيقاف GPS", gpsPermission: "اسمح للمتصفح بالوصول إلى الموقع من إعدادات الموقع، وتأكد من فتح الموقع عبر HTTPS أو localhost.", gpsDenied: "تم رفض إذن الموقع. افتح إعدادات الموقع في المتصفح واسمح لهذا الموقع باستخدام الموقع ثم أعد المحاولة.", gpsWeak: "إشارة GPS ضعيفة أو غير متاحة؛ سيستمر الاعتماد على OBD عند توفره.",
  faultsTitle: "الأعطال والتنبيهات", faultsDesc: "الأكواد الحقيقية تتطلب اتصال OBD2 في المراحل القادمة.", faultsEmpty: "لا توجد أعطال مؤكدة من السيارة في هذه المرحلة.", alerts: "سجل التنبيهات", noAlerts: "لا توجد تنبيهات مسجلة.", tripsTitle: "الرحلات", tripsDesc: "عداد المسافة المستقل متاح من شاشة عداداتي.", tripsEmpty: "لم يبدأ تسجيل الرحلات بعد.",
  settingsTitle: "الإعدادات", appearance: "المظهر", themeDark: "الوضع الداكن", themeLight: "الوضع الفاتح", simulator: "المحاكاة", simulatorDesc: "كل بيانات المحاكاة اصطناعية وليست قراءة حقيقية من السيارة.", capacity: "سعة خزان الوقود (L)", rpmLimit: "بداية المنطقة الحمراء RPM", sound: "صوت التنبيهات", about: "حول التطبيق", aboutDesc: "شيفروليتي — لوحة تحكم ذكية لأفيو 2015.", install: "تثبيت التطبيق", installHelp: "استخدم قائمة Chrome ثم إضافة إلى الشاشة الرئيسية إذا لم يظهر التثبيت التلقائي.", version: "الإصدار 2.2 — قراءات حية", installDone: "تم تثبيت التطبيق.",
  vehicle: "شيفروليه أفيو", year: "2015", notReal: "بيانات تجريبية", footer: "شيفروليتي — قراءات تجريبية. لا تعتمد عليها كبديل عن أجهزة القياس الأصلية.", started: "بدأت المحاكاة.", stoppedToast: "توقفت المحاكاة.", resetToast: "تمت إعادة ضبط المحاكاة.", themeChanged: "تم تغيير المظهر.", healthAlert: "تنبيه من الفحص الدوري",
  bluetoothInfo: "اتصال OBD2 متاح عبر Web Bluetooth في صفحة اتصال أجهزة العربية. يلزم Chrome على Android أو كمبيوتر متوافق، وHTTPS، وضغطة مباشرة من المستخدم.", offlineInfo: "GPS لا يحتاج إلى إنترنت؛ بلاطات الخرائط فقط تحتاج اتصالاً. قد يوقف نظام الهاتف GPS أو Bluetooth عند قفل الشاشة رغم طلب Wake Lock."
};
const CONFIG = { tickMs: 1000, healthMs: 30000, storageKey: "chevrolety-settings-v16", fuelCapacity: 45, rpmLimit: 6000 };
const INITIAL = { speed: 0, rpm: 850, coolant: 88, voltage: 13.9, load: 18, throttle: 8, iat: 29, maf: 2.4, map: 31, fuel: 72 };
const state = { page: "dashboard", obdStatus: "disconnected", obdMessage: "لم يتم الاتصال بمحول OBD2 بعد.", running: true, theme: "dark", data: { ...INITIAL }, timer: null, healthTimer: null, healthAt: null, alerts: [], installPrompt: null, installed: false, gpsActive: false, gpsMessage: "", speed: { value: null, source: "none" }, fuelCapacity: 45, rpmLimit: 6000, sound: false, wakeLock: null, lastTick: Date.now(), distanceResetOpen: false };
const app = document.getElementById("app");
const $ = (selector, root = document) => root.querySelector(selector);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const random = (min, max) => Math.random() * (max - min) + min;
const fmt = (v, d = 0) => Number.isFinite(v) ? Number(v).toFixed(d) : "--";
const fusion = new SpeedFusion(updateSpeed);
const distance = new DistanceTracker(updateDistanceUI);
const statusLabel = () => state.live ? "متصل بالسيارة" : state.running ? TEXT.running : TEXT.stopped;
let liveStop = null;
function goLive() {
  if (liveStop) return;
  if (state.running) stopDemo();
  state.live = true; state.fuelReal = false; requestWakeLock();
  liveStop = startLive(obd, {
    onData: v => { Object.assign(state.data, v); if ("fuel" in v) state.fuelReal = true; if (Number.isFinite(v.speed)) fusion.pushOBD(v.speed); state.lastTick = Date.now(); updateLiveValues(); },
    onLost: () => { endLive(); toast("انقطعت القراءات من المحول."); }
  });
  toast("اتصلت بالعربية — القراءات حية.");
}
function endLive() { if (liveStop) { liveStop(); liveStop = null; } state.live = false; updateLiveValues(); }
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
    state.sound = !!saved.sound;
  } catch (error) { console.warn("Settings load failed", error); }
}
function saveSettings() {
  try { localStorage.setItem(CONFIG.storageKey, JSON.stringify({ theme: state.theme, fuelCapacity: state.fuelCapacity, rpmLimit: state.rpmLimit, sound: state.sound })); }
  catch (error) { console.warn("Settings save failed", error); }
}
function heading(title, desc, tag = "") { return `<div class="page-heading"><div><h1>${title}</h1><p>${desc}</p></div>${tag ? `<span class="tag">${tag}</span>` : ""}</div>`; }
function header() {
  return `<header class="topbar"><button class="icon-btn menu-btn" data-action="drawer-open" aria-label="${TEXT.menu}" aria-haspopup="dialog" aria-expanded="false">${icon("menu", 25)}</button><div class="brand"><img src="./icons/logo.svg" alt=""><div><div class="brand-name">${TEXT.brand}</div><div class="brand-en">${TEXT.english}</div><div class="brand-sub">${TEXT.subtitle}</div></div></div><div class="top-title">${TEXT.subtitle}</div><div class="top-actions"><div class="status"><i class="dot ${state.running || state.live ? "demo" : ""}"></i><span id="top-status">${statusLabel()}</span></div><button class="icon-btn" data-action="theme" aria-label="تغيير المظهر">${icon("sun", 23)}</button></div></header>`;
}
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function drawer() {
  const items = Object.entries(TEXT.pages).map(([id, label]) => `<button class="drawer-link" type="button" data-page="${id}" aria-current="${state.page === id ? "page" : "false"}"><span class="nav-icon">${icon(({ dashboard: "home", gauges: "gauge", obd: "bluetooth", map: "map", faults: "alert", trips: "trip", notifications: "alert", maintenance: "settings", fuelLog: "fuel", analytics: "route", folder: "car", settings: "settings" })[id])}</span><span>${label}</span>${id === "obd" && obd.connected ? `<span class="connection-dot" aria-label="متصل"></span>` : ""}</button>`).join("");
  return `<div class="drawer-backdrop" data-action="drawer-close" aria-hidden="true"></div><aside class="drawer" id="app-drawer" role="dialog" aria-modal="true" aria-label="${TEXT.menu}" aria-hidden="true"><div class="drawer-head"><div class="drawer-brand"><img src="./icons/logo.svg" alt="">${TEXT.brand}</div><button class="icon-btn" data-action="drawer-close" aria-label="${TEXT.close}">${icon("close")}</button></div><nav class="drawer-nav" aria-label="${TEXT.menu}">${items}</nav>${isStandalone() ? "" : `<button class="drawer-link install-link" type="button" data-action="install-app"><span class="nav-icon">${icon("download", 22)}</span><span>تنزيل التطبيق</span></button>`}<div class="drawer-foot">${TEXT.bluetoothInfo}<br>${TEXT.offlineInfo}</div></aside>`;
}
function dashboardPage() {
  const d = state.data, sp = state.speed.value;
  const tile = (label, key, text, ic) => `<div class="mini-metric"><div><small>${label}</small><strong data-value="${key}">${text}</strong></div><span class="symbol">${icon(ic, 27)}</span></div>`;
  return `<section class="panel home-hero"><div class="hero-car-wrap"><img class="hero-car car-night" src="./assets/car-night.jpg" loading="eager" decoding="async" alt="شيفروليه أفيو 2015"><img class="hero-car car-day" src="./assets/car-day.jpg" alt="شيفروليه أفيو 2015 — النهار" decoding="async"><div class="hero-car-fallback" aria-hidden="true">${icon("car", 80)}</div></div><div class="home-title"><strong>${TEXT.brand}</strong><span>${TEXT.vehicle} • ${TEXT.year}</span></div></section>
  <div class="metrics-strip">${tile(TEXT.speed, "speed", `${sp === null ? "--" : fmt(sp)} ${TEXT.kmh}`, "gauge")}${tile(TEXT.rpm, "rpm", `${fmt(d.rpm)}`, "gauge")}${tile(TEXT.coolant, "coolant", `${fmt(d.coolant)} ${TEXT.celsius}`, "thermo")}${tile(TEXT.fuel, "fuel", `${fmt(d.fuel)}%`, "fuel")}${tile(TEXT.voltage, "voltage", `${fmt(d.voltage, 1)} ${TEXT.volt}`, "bolt")}</div>
  <div class="button-row home-actions"><button class="btn primary" data-page="gauges">${icon("gauge", 18)} ${TEXT.pages.gauges}</button><button class="btn" data-action="drawer-open">${icon("menu", 18)} كل الأقسام</button></div>`;
}
function gaugesPage() {
  const d = state.data;
  return `${heading(TEXT.pages.gauges, "عدادات رياضية دقيقة التدريج — بيانات المحاكاة أو GPS.", TEXT.notReal)}<div class="gauges-stack">${renderGaugeCard({ id: "speed", title: TEXT.speed, max: 220, unit: TEXT.kmh, value: state.speed.value, color: "#36a9ff", type: "speed" })}${renderGaugeCard({ id: "rpm", title: TEXT.rpm, max: 8000, unit: TEXT.rpmUnit, value: d.rpm, color: "#f4b638", type: "rpm", redline: state.rpmLimit })}${renderGaugeCard({ id: "fuel", title: TEXT.fuel, max: 100, unit: "%", value: d.fuel, color: "#39d56b", type: "fuel" })}</div>
  <section class="panel distance-panel"><div class="panel-head"><h2>المسافة المقطوعة</h2><span class="pill" id="distance-state">${distance.data.active ? "جارٍ الحساب..." : "متوقف"}</span></div><div class="distance-main"><strong id="distance-km">${fmt(distance.getBestDistance().km, 2)}</strong><span>km</span></div><div class="distance-stats"><div><small>مدة الرحلة</small><strong id="distance-duration">00:00:00</strong></div><div><small>متوسط السرعة</small><strong id="distance-average">-- km/h</strong></div></div><p class="subtle distance-source" id="distance-source">${distance.getBestDistance().source}</p><div class="distance-actions"><button class="btn primary" id="distance-toggle" data-action="distance-toggle">${distance.data.active ? "إيقاف مؤقت" : "ابدأ الحساب"}</button><button class="btn danger-outline" data-action="distance-reset">تصفير</button></div><p class="subtle">يُحسب التكامل من السرعة المتاحة، وتُستخدم مسافة GPS عند توافر عينات دقيقة كافية. لا تُضاف مسافة عند غياب المصدر.</p></section>
  <section class="panel" style="margin-top:15px"><div class="panel-head"><h3>${TEXT.source}</h3><span class="tag" id="speed-source">${state.speed.source === "none" ? TEXT.none : state.speed.source}</span></div><div class="info-row"><span>معامل تصحيح عداد السرعة</span><strong id="speed-correction">${fmt(fusion.correction, 3)}</strong></div><div class="info-row"><span>حالة GPS</span><strong id="gps-state">${state.gpsActive ? "يعمل" : "متوقف"}</strong></div><div class="info-row"><span>حالة الوقود</span><strong>${TEXT.estimated}</strong></div><p class="subtle">${TEXT.fuelEstimate}</p></section>`;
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
function mapPage() { return `${heading(TEXT.mapTitle, TEXT.mapDesc)}<section class="panel empty-state"><div><div class="big-icon">${icon("map", 44)}</div><h3>${TEXT.mapMessage}</h3><p>${TEXT.gpsPermission}</p><div class="button-row" style="justify-content:center"><button class="btn primary" data-action="gps-toggle">${state.gpsActive ? TEXT.gpsStop : TEXT.gpsStart}</button></div><p>${state.gpsMessage || TEXT.offlineInfo}</p></div></section>`; }
function faultsPage() { return `${heading(TEXT.faultsTitle, TEXT.faultsDesc)}<div class="grid"><section class="panel span-6 empty-state"><div><div class="big-icon">${icon("alert", 44)}</div><h3>${TEXT.faultsEmpty}</h3><p>قراءة DTC غير متاحة قبل اتصال OBD2 في المراحل التالية.</p></div></section><section class="panel span-6"><div class="panel-head"><h3>${TEXT.alerts}</h3></div><div class="info-list">${state.alerts.length ? state.alerts.map(a => `<div class="info-row"><span>${dateTime24(a.at)}</span><strong>${a.message}</strong></div>`).join("") : `<p class="subtle">${TEXT.noAlerts}</p>`}</div></section></div>`; }
function tripsPage() { return `${heading(TEXT.tripsTitle, TEXT.tripsDesc)}<section class="panel empty-state"><div><div class="big-icon">${icon("trip", 44)}</div><h3>${TEXT.tripsEmpty}</h3><p>${TEXT.offlineInfo}</p></div></section>`; }
function settingsPage() { return `${heading(TEXT.settingsTitle, "اضبط سلوك العدادات والتنبيهات.")}<div class="grid"><section class="panel span-6"><div class="panel-head"><h3>${TEXT.appearance}</h3></div><div class="setting-row"><span>${state.theme === "dark" ? TEXT.themeDark : TEXT.themeLight}</span><button class="btn" data-action="theme">تبديل المظهر</button></div><div class="setting-row"><span>${TEXT.sound}</span><input type="checkbox" data-setting="sound" ${state.sound ? "checked" : ""} aria-label="${TEXT.sound}"></div></section><section class="panel span-6"><div class="panel-head"><h3>معايرة العدادات</h3></div><label class="setting-row"><span>${TEXT.capacity}</span><input class="field" type="number" min="20" max="100" step="1" data-setting="capacity" value="${state.fuelCapacity}"></label><label class="setting-row"><span>${TEXT.rpmLimit}</span><input class="field" type="number" min="3500" max="8000" step="100" data-setting="rpmLimit" value="${state.rpmLimit}"></label></section><section class="panel span-6"><div class="panel-head"><h3>${TEXT.simulator}</h3></div><p class="subtle">${TEXT.simulatorDesc}</p><div class="button-row"><button class="btn primary" data-action="toggle-demo">${state.running ? TEXT.stop : TEXT.start}</button><button class="btn" data-action="reset">${TEXT.reset}</button></div></section><section class="panel span-6"><div class="panel-head"><h3>${TEXT.about}</h3></div><p class="subtle">${TEXT.aboutDesc}</p><p class="subtle">${TEXT.bluetoothInfo}</p><p class="subtle">${TEXT.installHelp}</p><strong>${TEXT.version}</strong><button class="btn install-hidden" id="install-button" data-action="install">${TEXT.install}</button></section></div>`; }
const views = { dashboard: dashboardPage, gauges: gaugesPage, obd: obdPage, map: mapPage, faults: faultsPage, trips: tripsPage, settings: settingsPage, notifications: () => mods.notificationsPage(state.alerts, dateTime24), maintenance: mods.maintPage, fuelLog: mods.fuelPage, analytics: mods.analyticsPage, folder: mods.folderPage };
function renderPage() {
  const main = $("main");
  if (main) main.innerHTML = (views[state.page] || dashboardPage)();
  document.querySelectorAll(".drawer-link").forEach(button => button.setAttribute("aria-current", button.dataset.page === state.page ? "page" : "false"));
  updateLiveValues();
  updateDistanceUI(distance.snapshot ? distance.snapshot() : { ...distance.data, best: distance.getBestDistance(), durationMs: distance.getDurationMs() });
}
function renderShell() {
  document.body.classList.toggle("light", state.theme === "light");
  app.innerHTML = `<div class="app-shell">${header()}<main></main><footer class="footer">${TEXT.footer}</footer>${drawer()}<div class="toast-wrap" id="toast-wrap" aria-live="polite"></div><div class="confirm-layer" id="distance-confirm" hidden><section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="distance-confirm-title"><h2 id="distance-confirm-title">تصفير المسافة؟</h2><p>سيتم حذف المسافة والمدة المحفوظتين لهذا العداد. لا يمكن التراجع عن ذلك.</p><div class="button-row"><button class="btn danger" data-action="distance-reset-confirm">نعم، صفّر العداد</button><button class="btn" data-action="distance-reset-cancel">إلغاء</button></div></section></div></div>`;
  renderPage(); app.setAttribute("aria-busy", "false");
}
function toast(message) { const wrap = $("#toast-wrap"); if (!wrap) return; const node = document.createElement("div"); node.className = "toast"; node.textContent = message; wrap.append(node); setTimeout(() => node.remove(), 4000); }
function openDrawer() { const drawerEl = $("#app-drawer"), backdrop = $(".drawer-backdrop"); drawerEl.classList.add("open"); backdrop.classList.add("open"); drawerEl.setAttribute("aria-hidden", "false"); $("[data-action='drawer-open']")?.setAttribute("aria-expanded", "true"); $(".drawer-link")?.focus(); }
function closeDrawer() { const drawerEl = $("#app-drawer"), backdrop = $(".drawer-backdrop"); if (!drawerEl) return; drawerEl.classList.remove("open"); backdrop.classList.remove("open"); drawerEl.setAttribute("aria-hidden", "true"); $("[data-action='drawer-open']")?.setAttribute("aria-expanded", "false"); }
function setPage(page) { if (!views[page]) return; state.page = page; renderPage(); closeDrawer(); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
function updateSpeed(info) {
  const displaySource = info.source === "OBD" && state.running ? "OBD (محاكاة)" : info.source;
  state.speed = { value: info.value, source: displaySource };
  if (info.position) distance.addGPS(info.position);
  if (info.error) { state.gpsMessage = info.error.code === 1 ? TEXT.gpsDenied : TEXT.gpsWeak; toast(state.gpsMessage); }
  if (info.value !== null && info.source !== "none") distance.addSpeed(info.value, displaySource);
  updateLiveValues();
}
function updateLiveValues() {
  const d = state.data;
  const set = (selector, value) => { const node = $(selector); if (node) node.textContent = value; };
  set('[data-value="speed"]', `${state.speed.value === null ? "--" : fmt(state.speed.value)} ${TEXT.kmh}`);
  set('[data-value="rpm"]', `${fmt(d.rpm)}`);
  set('[data-value="coolant"]', `${fmt(d.coolant)} ${TEXT.celsius}`);
  set('[data-value="fuel"]', state.live && !state.fuelReal ? "--" : `${fmt(d.fuel)}%`);
  set('[data-value="voltage"]', `${fmt(d.voltage, 1)} ${TEXT.volt}`);
  updateGauges({ speed: state.speed.value, rpm: d.rpm, fuel: d.fuel, rpmLimit: state.rpmLimit, source: state.speed.source });
  set("#speed-source", state.speed.source === "none" ? TEXT.none : state.speed.source);
  set("#speed-correction", fmt(fusion.correction, 3));
  set("#gps-state", state.gpsActive ? "يعمل" : "متوقف");
  set("#top-status", statusLabel());
  set("#demo-state", statusLabel());
  const seconds = state.healthAt ? Math.max(0, 30 - Math.floor((Date.now() - state.healthAt) / 1000)) : 30;
  set("#health-count", `${seconds} ث`);
}
function tick() {
  if (!state.running) return;
  const d = state.data;
  d.speed = clamp(d.speed + random(-6, 8), 0, 145);
  d.rpm = d.speed < 2 ? random(750, 950) : clamp(850 + d.speed * random(25, 36), 850, 6800);
  d.coolant = clamp(d.coolant + random(-.12, .12), 84, 101);
  d.voltage = clamp(d.voltage + random(-.025, .025), 12.4, 14.6);
  d.load = clamp(14 + d.speed * random(.2, .48), 10, 85);
  d.throttle = clamp(d.load * random(.45, .85), 4, 78);
  d.iat = clamp(d.iat + random(-.12, .12), 24, 45);
  d.maf = clamp(d.rpm * d.load * .00042, 1, 25);
  d.map = clamp(24 + d.load * .72, 20, 95);
  const litersPerHour = clamp(d.maf * .28, .4, 7);
  d.fuel = clamp(d.fuel - (litersPerHour / state.fuelCapacity) * 100 / 3600, 0, 100);
  if (d.fuel < 8 && Math.random() < .03) pushAlert(TEXT.fuelLow, "warn");
  fusion.pushOBD(d.speed);
  state.lastTick = Date.now();
  updateLiveValues();
}
function startDemo() { if (state.running) return; state.running = true; state.timer = setInterval(tick, CONFIG.tickMs); state.healthTimer = setInterval(healthCheck, CONFIG.healthMs); requestWakeLock(); healthCheck(); toast(TEXT.started); updateLiveValues(); }
function stopDemo() { if (!state.running) return; state.running = false; clearInterval(state.timer); clearInterval(state.healthTimer); state.timer = state.healthTimer = null; updateLiveValues(); toast(TEXT.stoppedToast); }
function resetDemo() { state.data = { ...INITIAL }; state.speed = { value: null, source: "none" }; fusion.obd = { value: null, at: 0 }; fusion.filtered = null; updateLiveValues(); toast(TEXT.resetToast); }
function pushAlert(message, severity = "warn") { state.alerts.unshift({ message, severity, at: Date.now() }); state.alerts = state.alerts.slice(0, 50); toast(message); if (navigator.vibrate) navigator.vibrate(severity === "danger" ? [180, 80, 180] : 100); if (state.sound) playAlertTone(); }
function playAlertTone() { try { const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return; const context = new Audio(), oscillator = context.createOscillator(), gain = context.createGain(); oscillator.frequency.value = 740; gain.gain.value = .035; oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + .18); oscillator.onended = () => context.close(); } catch (error) { console.warn("Audio alert unavailable", error); } }
function healthCheck() {
  const d = state.data; let severity = "good", reasons = [];
  if (!state.running) { severity = "warn"; reasons.push("المحاكاة متوقفة"); }
  if (Date.now() - state.lastTick > 4000 && state.running) { severity = "danger"; reasons.push("القراءات لم تتحدث"); }
  if (d.coolant > 112) { severity = "danger"; reasons.push("حرارة سائل التبريد في نطاق خطر"); }
  else if (d.coolant > 105) { severity = severity === "danger" ? severity : "warn"; reasons.push("حرارة سائل التبريد مرتفعة"); }
  if (d.voltage < 11.8 || d.voltage > 15.2) { severity = "danger"; reasons.push("جهد البطارية خارج النطاق"); }
  else if (d.voltage < 12.2) { severity = severity === "danger" ? severity : "warn"; reasons.push("جهد البطارية منخفض"); }
  if (state.speed.value !== null && state.speed.value > 180) { severity = severity === "danger" ? severity : "warn"; reasons.push("السرعة مرتفعة"); }
  if (d.rpm >= state.rpmLimit) { severity = "danger"; reasons.push("دورات المحرك تجاوزت الحد الأحمر المحدد"); }
  else if (d.rpm >= state.rpmLimit * .95) { severity = severity === "danger" ? severity : "warn"; reasons.push("دورات المحرك تقترب من المنطقة الحمراء"); }
  state.healthAt = Date.now();
  const label = severity === "good" ? TEXT.healthGood : severity === "warn" ? TEXT.healthWarn : TEXT.healthDanger;
  const badge = $("#health-badge"), status = $("#health-status"), reason = $("#health-reason"), last = $("#health-last");
  if (badge) badge.textContent = label;
  if (status) { status.textContent = label; status.className = `health-status ${severity === "good" ? "" : severity}`; }
  if (reason) reason.textContent = reasons.join(" • ") || TEXT.healthReason;
  if (last) last.textContent = time24(state.healthAt);
  if (severity !== "good") pushAlert(`${TEXT.healthAlert}: ${reasons.join("، ")}`, severity);
  updateLiveValues();
}
function time24(timestamp) { return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(timestamp)); }
function dateTime24(timestamp) { return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(timestamp)); }
async function requestWakeLock() { if (!("wakeLock" in navigator)) return; try { state.wakeLock = await navigator.wakeLock.request("screen"); state.wakeLock.addEventListener("release", () => state.wakeLock = null); } catch (error) { console.info("Wake Lock unavailable", error); } }
async function toggleGPS() {
  if (state.gpsActive) { fusion.stopGPS(); state.gpsActive = false; state.gpsMessage = "تم إيقاف GPS."; renderPage(); return; }
  try { fusion.startGPS(); state.gpsActive = true; state.gpsMessage = "جارٍ انتظار إشارة GPS. قد يستغرق تحديد الموقع بعض الوقت."; requestWakeLock(); renderPage(); toast("تم طلب الموقع. انتظر ظهور قراءة GPS."); }
  catch (error) { state.gpsMessage = error.message || TEXT.gpsPermission; toast(state.gpsMessage); renderPage(); }
}
function applyTheme() { state.theme = state.theme === "dark" ? "light" : "dark"; saveSettings(); document.body.classList.toggle("light", state.theme === "light"); toast(TEXT.themeChanged); }
async function installApp() { if (!state.installPrompt) return; state.installPrompt.prompt(); try { await state.installPrompt.userChoice; } catch (error) { console.info(error); } state.installPrompt = null; updateInstallButton(); }
function updateInstallButton() { const button = $("#install-button"); if (!button) return; const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; button.classList.toggle("install-hidden", standalone || !state.installPrompt || state.installed); }
function updateSettings(target) {
  if (target.dataset.setting === "sound") state.sound = target.checked;
  if (target.dataset.setting === "capacity") state.fuelCapacity = clamp(Number(target.value) || 45, 20, 100);
  if (target.dataset.setting === "rpmLimit") state.rpmLimit = clamp(Number(target.value) || 6000, 3500, 8000);
  saveSettings(); updateLiveValues();
  if (state.page === "settings" && target.dataset.setting !== "sound") target.value = target.dataset.setting === "capacity" ? state.fuelCapacity : state.rpmLimit;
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
  else if (action === "install") installApp();
  else if (action === "install-app") { if (state.installPrompt) installApp(); else toast("من قائمة المتصفح (⋮) اختر «إضافة إلى الشاشة الرئيسية».", 6000); }
  else if (action === "distance-toggle") toggleDistance();
  else if (action === "distance-reset") showDistanceConfirm();
  else if (action === "distance-reset-cancel") hideDistanceConfirm();
  else if (action === "distance-reset-confirm") { distance.reset(); hideDistanceConfirm(); toast("تم تصفير عداد المسافة."); }
  else if (action === "obd-connect") connectOBD();
  else if (action === "obd-disconnect") disconnectOBD();
});
app.addEventListener("change", event => { if (event.target.matches("[data-setting]")) updateSettings(event.target); });
window.addEventListener("keydown", event => { if (event.key === "Escape") { closeDrawer(); hideDistanceConfirm(); } });
window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); state.installPrompt = event; updateInstallButton(); });
window.addEventListener("appinstalled", () => { state.installed = true; state.installPrompt = null; document.querySelectorAll(".install-link").forEach(n => n.remove()); updateInstallButton(); toast(TEXT.installDone); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { healthCheck(); if (state.running || distance.data.active) requestWakeLock(); } });
window.addEventListener("deviceorientation", event => { const hero = $(".hero-car"); if (!hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return; const x = clamp(Number(event.gamma) || 0, -12, 12); hero.style.transform = `translateX(${x * .25}px) rotateY(${-7 + x * .25}deg)`; }, { passive: true });

loadSettings();
renderShell();
state.timer = setInterval(tick, CONFIG.tickMs);
state.healthTimer = setInterval(healthCheck, CONFIG.healthMs);
state.speedTimer = setInterval(() => fusion.reconcile(), 1000);
state.distanceUiTimer = setInterval(() => { if (state.page === "gauges") updateDistanceUI({ ...distance.data, best: distance.getBestDistance(), durationMs: distance.getDurationMs() }); }, 1000);
setTimeout(healthCheck, 1000);
requestWakeLock();
updateInstallButton();
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(error => console.warn("Service worker registration failed", error));

app.addEventListener("click", event => { mods.handleClick(event, () => renderPage(), toast); });
app.addEventListener("change", event => { if (event.target.matches("[data-mod-import]")) mods.handleImport(event.target, () => renderPage(), toast); });
