"use strict";
import { icon } from "./icons.js";
/* وحدات تعمل بالكامل محلياً (بدون سيارة): الصيانة، الوقود والمصروفات، ملف السيارة، الإحصائيات، الإشعارات. */
const KEY = "chevrolety-data-v1";
const DEFAULTS = { fuel: [], expenses: [], maint: [], docs: [], car: {} };
const MAINT = ["تغيير الزيت", "فلتر الزيت", "فلتر الهواء", "فلتر البنزين", "البطارية", "الإطارات", "الفرامل", "سائل التبريد", "السيور", "أخرى"];
const EXP = ["إصلاح", "تأمين", "رخصة", "غسيل", "إكسسوارات", "أخرى"];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const today = () => new Date().toISOString().slice(0, 10);
const num = v => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const money = n => (Math.round(n * 100) / 100).toLocaleString("en-US");

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const D = v => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : "";
const N = v => Number.isFinite(v) ? v : 0;
const NN = v => Number.isFinite(v) ? v : null;
const S = (v, n = 80) => typeof v === "string" ? v.slice(0, n) : "";
const CLEAN = { // أي بيان تالف أو شكله غلط يتشال بدل ما يبوّظ الصفحة
  fuel: e => D(e.date) ? { date: D(e.date), liters: N(e.liters), price: N(e.price), cost: N(e.cost), odo: NN(e.odo) } : null,
  expenses: e => D(e.date) ? { date: D(e.date), type: S(e.type, 40), amount: N(e.amount), note: S(e.note) } : null,
  maint: e => D(e.date) ? { date: D(e.date), type: S(e.type, 40), odo: NN(e.odo), cost: N(e.cost), nextKm: NN(e.nextKm), nextDate: D(e.nextDate) } : null,
  docs: e => ({ name: S(e.name, 50), expiry: D(e.expiry), note: S(e.note) })
};
export function load() {
  let d = {};
  try { const p = JSON.parse(localStorage.getItem(KEY) || "{}"); if (isObj(p)) d = p; } catch { /* بيانات تالفة */ }
  const out = { fuel: [], expenses: [], maint: [], docs: [], car: {} };
  for (const k of Object.keys(CLEAN)) if (Array.isArray(d[k])) out[k] = d[k].filter(isObj).map(CLEAN[k]).filter(Boolean);
  if (isObj(d.car)) for (const [k, v] of Object.entries(d.car)) out.car[k] = S(v, 40);
  return out;
}
function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } }

const field = (label, name, type = "text", extra = "") => `<label class="mod-field"><span>${label}</span><input class="field" data-f="${name}" type="${type}" ${extra}></label>`;
const select = (label, name, opts) => `<label class="mod-field"><span>${label}</span><select class="field" data-f="${name}">${opts.map(o => `<option>${o}</option>`).join("")}</select></label>`;
const head = (t, d) => `<div class="page-heading"><div><h1>${t}</h1><p>${d}</p></div></div>`;
const empty = t => `<p class="subtle mod-empty">${t}</p>`;
const del = (k, i) => `<button class="btn mod-del" type="button" data-mod="del" data-k="${k}" data-i="${i}" aria-label="حذف">${icon("trash", 18)}</button>`;
const row = (k, i, main, sub) => `<div class="mod-row"><div><strong>${main}</strong><small>${sub}</small></div>${del(k, i)}</div>`;
const lastOdo = d => Math.max(0, ...[...d.fuel, ...d.maint].map(e => e.odo || 0));

function fuelStats(d) {
  const f = d.fuel.filter(e => e.odo).sort((a, b) => a.odo - b.odo);
  const total = d.fuel.reduce((s, e) => s + e.cost, 0);
  if (f.length < 2) return { total, lper100: null, perKm: null };
  const km = f[f.length - 1].odo - f[0].odo;
  const liters = f.slice(1).reduce((s, e) => s + e.liters, 0);
  const cost = f.slice(1).reduce((s, e) => s + e.cost, 0);
  return km > 0 ? { total, lper100: liters / km * 100, perKm: cost / km } : { total, lper100: null, perKm: null };
}

export function fuelPage() {
  const d = load(), s = fuelStats(d), exp = d.expenses.reduce((a, e) => a + e.amount, 0);
  return `${head("الوقود والمصروفات", "سجّل التعبئة والمصروفات. كل الأرقام من إدخالك أنت ومحفوظة على جهازك.")}
  <div class="grid"><section class="panel span-6"><div class="panel-head"><h3>تسجيل تعبئة</h3></div><div class="mod-form">${field("التاريخ", "date", "date", `value="${today()}"`)}${field("الكمية (L)", "liters", "number", 'min="0.1" step="0.01" inputmode="decimal"')}${field("سعر اللتر", "price", "number", 'min="0.01" step="0.01" inputmode="decimal"')}${field("عدّاد المسافة (km) — اختياري", "odo", "number", 'min="0" step="1" inputmode="numeric"')}</div><button class="btn primary" data-mod="add" data-k="fuel">حفظ التعبئة</button></section>
  <section class="panel span-6"><div class="panel-head"><h3>ملخص</h3></div><div class="info-list"><div class="info-row"><span>إجمالي الوقود</span><strong>${money(s.total)}</strong></div><div class="info-row"><span>المصروفات الأخرى</span><strong>${money(exp)}</strong></div><div class="info-row"><span>متوسط الاستهلاك</span><strong>${s.lper100 === null ? "يحتاج تعبئتين بعدّاد مسافة" : money(s.lper100) + " L/100 km"}</strong></div><div class="info-row"><span>تكلفة الكيلومتر</span><strong>${s.perKm === null ? "--" : money(s.perKm)}</strong></div></div><p class="subtle">الاستهلاك تقدير بافتراض أن كل تعبئة تملأ الخزان.</p></section>
  <section class="panel span-6"><div class="panel-head"><h3>تسجيل مصروف / إصلاح</h3></div><div class="mod-form">${field("التاريخ", "date", "date", `value="${today()}"`)}${select("النوع", "type", EXP)}${field("المبلغ", "amount", "number", 'min="0.01" step="0.01" inputmode="decimal"')}${field("ملاحظة", "note", "text", 'maxlength="80"')}</div><button class="btn primary" data-mod="add" data-k="expenses">حفظ المصروف</button></section>
  <section class="panel span-6"><div class="panel-head"><h3>السجل</h3></div>${[...d.fuel.map((e, i) => ({ t: e.date, h: row("fuel", i, `وقود ${money(e.cost)}`, `${e.date} • ${money(e.liters)} L × ${money(e.price)}`) })), ...d.expenses.map((e, i) => ({ t: e.date, h: row("expenses", i, `${esc(e.type)} ${money(e.amount)}`, `${e.date} ${esc(e.note)}`) }))].sort((a, b) => b.t.localeCompare(a.t)).map(x => x.h).join("") || empty("لا توجد سجلات بعد.")}</section></div>`;
}

function dueList(d) {
  const odo = lastOdo(d), now = today(), out = [];
  d.maint.forEach(m => {
    if (m.nextDate) out.push({ what: m.type, text: `الموعد ${m.nextDate}`, late: m.nextDate < now, key: m.nextDate });
    if (m.nextKm) out.push({ what: m.type, text: odo ? `عند ${m.nextKm} km (المتبقي ${m.nextKm - odo})` : `عند ${m.nextKm} km`, late: odo > 0 && odo >= m.nextKm, key: "9" + m.nextKm });
  });
  d.docs.forEach(x => { if (x.expiry) out.push({ what: x.name, text: `ينتهي ${x.expiry}`, late: x.expiry < now, key: x.expiry }); });
  return out.sort((a, b) => a.key.localeCompare(b.key));
}

export function maintPage() {
  const d = load(), due = dueList(d).filter(x => d.maint.some(m => m.type === x.what));
  return `${head("مركز الصيانة", "سجل الصيانة والتكاليف والمواعيد القادمة بالتاريخ أو بالمسافة.")}<div class="grid"><section class="panel span-6"><div class="panel-head"><h3>تسجيل صيانة</h3></div><div class="mod-form">${select("البند", "type", MAINT)}${field("التاريخ", "date", "date", `value="${today()}"`)}${field("عدّاد المسافة (km)", "odo", "number", 'min="0" step="1" inputmode="numeric"')}${field("التكلفة", "cost", "number", 'min="0" step="0.01" inputmode="decimal"')}${field("الموعد القادم (تاريخ)", "nextDate", "date")}${field("الموعد القادم (km)", "nextKm", "number", 'min="0" step="1" inputmode="numeric"')}</div><button class="btn primary" data-mod="add" data-k="maint">حفظ الصيانة</button></section>
  <section class="panel span-6"><div class="panel-head"><h3>المواعيد القادمة</h3></div>${due.map(x => `<div class="mod-row ${x.late ? "late" : ""}"><div><strong>${esc(x.what)}</strong><small>${x.text}${x.late ? " • متأخر" : ""}</small></div></div>`).join("") || empty("لا مواعيد قادمة مسجلة.")}</section>
  <section class="panel span-12"><div class="panel-head"><h3>سجل الصيانة</h3><span class="subtle">الإجمالي ${money(d.maint.reduce((s, m) => s + m.cost, 0))}</span></div>${d.maint.map((m, i) => row("maint", i, `${esc(m.type)} ${m.cost ? money(m.cost) : ""}`, `${m.date}${m.odo ? " • " + m.odo + " km" : ""}`)).join("") || empty("لا توجد صيانة مسجلة.")}</section></div>`;
}

export function folderPage() {
  const d = load(), c = d.car, v = k => `value="${esc(c[k] || "")}"`;
  return `${head("ملف السيارة الرقمي", "بيانات السيارة والمستندات محفوظة على جهازك فقط. يمكنك تصديرها واستيرادها.")}<div class="grid"><section class="panel span-6"><div class="panel-head"><h3>معلومات السيارة</h3></div><div class="mod-form">${field("الاسم", "name", "text", v("name") + ' maxlength="40"')}${field("رقم اللوحة", "plate", "text", v("plate") + ' maxlength="20"')}${field("رقم الشاسيه", "chassis", "text", v("chassis") + ' maxlength="30"')}${field("المحرك", "engine", "text", v("engine") + ' maxlength="30"')}${field("اللون", "color", "text", v("color") + ' maxlength="20"')}${field("تاريخ الشراء", "bought", "date", v("bought"))}</div><button class="btn primary" data-mod="car">حفظ المعلومات</button></section>
  <section class="panel span-6"><div class="panel-head"><h3>إضافة مستند</h3></div><div class="mod-form">${field("اسم المستند", "name", "text", 'maxlength="50"')}${field("تاريخ الانتهاء", "expiry", "date")}${field("ملاحظة", "note", "text", 'maxlength="80"')}</div><button class="btn primary" data-mod="add" data-k="docs">حفظ المستند</button></section>
  <section class="panel span-6"><div class="panel-head"><h3>المستندات</h3></div>${d.docs.map((x, i) => row("docs", i, esc(x.name), `${x.expiry ? "ينتهي " + x.expiry : ""} ${esc(x.note)}`)).join("") || empty("لا توجد مستندات.")}</section>
  <section class="panel span-6"><div class="panel-head"><h3>نسخة احتياطية</h3></div><p class="subtle">تشمل الوقود والمصروفات والصيانة والمستندات والمعلومات.</p><div class="button-row"><button class="btn primary" data-mod="export">تصدير JSON</button><label class="btn">استيراد<input type="file" accept="application/json,.json" data-mod-import hidden></label></div></section></div>`;
}

export function analyticsPage() {
  const d = load(), by = {};
  const add = (date, key, v) => { const m = (date || "").slice(0, 7); if (!m) return; by[m] = by[m] || { fuel: 0, exp: 0, maint: 0 }; by[m][key] += v; };
  d.fuel.forEach(e => add(e.date, "fuel", e.cost)); d.expenses.forEach(e => add(e.date, "exp", e.amount)); d.maint.forEach(e => add(e.date, "maint", e.cost));
  const months = Object.keys(by).sort().slice(-6), tot = m => by[m].fuel + by[m].exp + by[m].maint, max = Math.max(1, ...months.map(tot));
  const body = months.length ? `<div class="bars">${months.map(m => `<div class="bar-col"><div class="bar-val">${money(tot(m))}</div><div class="bar" style="height:${Math.max(4, tot(m) / max * 150)}px"></div><small>${m}</small></div>`).join("")}</div><div class="info-list" style="margin-top:14px"><div class="info-row"><span>وقود</span><strong>${money(d.fuel.reduce((s, e) => s + e.cost, 0))}</strong></div><div class="info-row"><span>مصروفات</span><strong>${money(d.expenses.reduce((s, e) => s + e.amount, 0))}</strong></div><div class="info-row"><span>صيانة</span><strong>${money(d.maint.reduce((s, e) => s + e.cost, 0))}</strong></div></div>` : empty("لا توجد بيانات تكاليف بعد. سجّل تعبئة أو صيانة لتظهر الرسوم.");
  return `${head("الإحصائيات", "تكاليف التشغيل الشهرية من سجلاتك. رسوم السرعة والحرارة تحتاج اتصال OBD2 وتظهر لاحقاً.")}<section class="panel"><div class="panel-head"><h3>تكاليف التشغيل (آخر 6 أشهر)</h3></div>${body}</section>`;
}

export function notificationsPage(alerts, fmtTime) {
  const due = dueList(load()).filter(x => x.late);
  return `${head("الإشعارات", "نتيجة الفحص الدوري كل 30 ثانية، وسجل التنبيهات، وما تأخر من صيانة ومستندات.")}<div class="grid"><section class="panel span-12"><div class="panel-head"><h2>الفحص الدوري</h2><span class="pill" id="health-badge">بانتظار الفحص</span></div><div class="health-card"><div><div class="health-status" id="health-status">بانتظار الفحص</div><div class="health-reason" id="health-reason">يبدأ الفحص بعد تشغيل المحاكاة أو الاتصال.</div></div><div><small class="subtle">الفحص القادم</small><div class="health-count" id="health-count">30 ث</div></div></div><div class="info-row" style="margin-top:14px"><span>آخر فحص</span><strong id="health-last">--</strong></div></section>
  <section class="panel span-6"><div class="panel-head"><h3>متأخر</h3></div>${due.map(x => `<div class="mod-row late"><div><strong>${esc(x.what)}</strong><small>${x.text}</small></div></div>`).join("") || empty("لا شيء متأخر.")}</section>
  <section class="panel span-6"><div class="panel-head"><h3>سجل التنبيهات</h3></div>${alerts.slice(0, 30).map(a => `<div class="mod-row ${a.severity === "danger" ? "late" : ""}"><div><strong>${esc(a.message)}</strong><small>${fmtTime(a.at)}</small></div></div>`).join("") || empty("لا توجد تنبيهات.")}</section></div>`;
}

function readForm(k, scope) {
  const g = n => scope.querySelector(`[data-f="${n}"]`)?.value.trim() ?? "";
  const date = g("date");
  if (k !== "docs" && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { err: "أدخل تاريخاً صحيحاً." };
  if (k === "fuel") { const liters = num(g("liters")), price = num(g("price")), odo = g("odo") ? num(g("odo")) : null; if (!liters || liters <= 0 || !price || price <= 0 || (g("odo") && (odo === null || odo < 0))) return { err: "أدخل كمية وسعراً صحيحين." }; return { v: { date, liters, price, cost: liters * price, odo } }; }
  if (k === "expenses") { const amount = num(g("amount")); if (!amount || amount <= 0) return { err: "أدخل مبلغاً صحيحاً." }; return { v: { date, type: g("type"), amount, note: g("note").slice(0, 80) } }; }
  if (k === "maint") { const odo = g("odo") ? num(g("odo")) : null, cost = g("cost") ? num(g("cost")) : 0, nextKm = g("nextKm") ? num(g("nextKm")) : null; if ([odo, cost, nextKm].some(x => x !== null && x < 0) || (g("odo") && odo === null) || (g("cost") && cost === null) || (g("nextKm") && nextKm === null)) return { err: "تحقق من الأرقام المدخلة." }; return { v: { date, type: g("type"), odo, cost: cost || 0, nextKm, nextDate: g("nextDate") } }; }
  if (k === "docs") { if (!g("name")) return { err: "أدخل اسم المستند." }; return { v: { name: g("name").slice(0, 50), expiry: g("expiry"), note: g("note").slice(0, 80) } }; }
  return { err: "نوع غير معروف." };
}

/* يرجع true إذا عالج النقرة. rerender يعيد رسم الصفحة. */
export function handleClick(event, rerender, toast) {
  const btn = event.target.closest("[data-mod]"); if (!btn) return false;
  const act = btn.dataset.mod, d = load();
  if (act === "add") {
    const r = readForm(btn.dataset.k, btn.closest("section")); if (r.err) { toast(r.err); return true; }
    d[btn.dataset.k].push(r.v); toast(save(d) ? "تم الحفظ." : "تعذر الحفظ على هذا الجهاز."); rerender();
  } else if (act === "del") {
    const k = btn.dataset.k, i = Number(btn.dataset.i); if (Array.isArray(d[k]) && d[k][i]) { d[k].splice(i, 1); save(d); rerender(); }
  } else if (act === "car") {
    const car = {}; btn.closest("section").querySelectorAll("[data-f]").forEach(n => { car[n.dataset.f] = n.value.trim().slice(0, 40); }); d.car = car; toast(save(d) ? "تم الحفظ." : "تعذر الحفظ."); 
  } else if (act === "export") {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" })); a.download = `chevrolety-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return true;
}

export function handleImport(input, rerender, toast) {
  const file = input.files?.[0]; if (!file) return;
  if (file.size > 2e6) { toast("الملف كبير جداً."); return; }
  file.text().then(t => {
    const j = JSON.parse(t), out = { ...DEFAULTS, car: {} };
    for (const k of ["fuel", "expenses", "maint", "docs"]) if (Array.isArray(j[k])) out[k] = j[k].slice(0, 5000);
    if (j.car && typeof j.car === "object") out.car = j.car;
    save(out); toast("تم الاستيراد."); rerender();
  }).catch(() => toast("ملف غير صالح."));
}
