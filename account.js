"use strict";
/* «حسابي»: الاسم + رقم اللوحة فقط. البيانات تتسجل في Firebase (Firestore) وتتفتكر على نفس الموبايل. */
const firebaseConfig = {
  apiKey: "AIzaSyADJPWpPtNV3I336G3Z6eFrVvwWIkd0LqE",
  authDomain: "my-car-6d564.firebaseapp.com",
  projectId: "my-car-6d564",
  storageBucket: "my-car-6d564.firebasestorage.app",
  messagingSenderId: "354712857711",
  appId: "1:354712857711:web:2a6d2f9ac6fd1e89edf19a"
};
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const ACCOUNT_KEY = "chevrolety-account-v1"; // بيفتكر الاسم + اللوحة على الموبايل ده
const DATA_KEYS = ["chevrolety-settings-v16", "chevrolety-data-v1", "chevrolety-distance-v16", "chevrolety-track-v1"]; // كل بيانات البرنامج
const validJSON = (key, text) => { try { const v = JSON.parse(text); return key === "chevrolety-track-v1" ? Array.isArray(v) : !!v && typeof v === "object" && !Array.isArray(v); } catch { return false; } };
const MAX_LEN = 900000; // حد Firestore للحقل الواحد تقريباً 1MB
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------- تجهيز الاسم واللوحة (عشان نفس الكتابة بأشكال مختلفة تدخل نفس الحساب) ---------- */
function clean(s) {
  return String(s || "").normalize("NFKC")
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x660))
    .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x6F0))
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .toLowerCase();
}
const normName = s => clean(s).replace(/\s+/g, " ").trim();
const normPlate = s => clean(s).replace(/[\s\-_.\/\\]+/g, "");
const sig = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return `${s.length}:${h}`; };
async function accountId(name, plate) {
  const text = `${normName(name)}|${normPlate(plate)}`;
  try {
    if (crypto?.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    }
  } catch (_) { /* نكمل بالبديل */ }
  return "h" + sig(text).replace(":", "_");
}

/* ---------- الحساب المحفوظ على الموبايل ---------- */
function getSaved() { try { const v = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null"); return v && v.id ? v : null; } catch { return null; } }
function setSaved(v) { try { localStorage.setItem(ACCOUNT_KEY, JSON.stringify(v)); } catch (_) { /* التخزين ممتلئ */ } }

/* ---------- Firebase (بيتحمل وقت الحاجة بس، فالبرنامج مايتأثرش لو مفيش إنترنت) ---------- */
let fbPromise = null;
function fb() {
  fbPromise ||= (async () => {
    const [appMod, fsMod] = await Promise.all([import(FB + "firebase-app.js"), import(FB + "firebase-firestore.js")]);
    const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
    return { db: fsMod.getFirestore(app), ...fsMod };
  })().catch(error => { fbPromise = null; throw error; });
  return fbPromise;
}
async function pushKeys(id, only) {
  const f = await fb(); const saved = getSaved(); const synced = { ...(saved?.synced || {}) };
  let changed = false;
  for (const key of DATA_KEYS) {
    const value = localStorage.getItem(key);
    if (value === null || value.length > MAX_LEN || !validJSON(key, value)) continue;
    const s = sig(value);
    if (!only && synced[key] === s) continue;
    await f.setDoc(f.doc(f.db, "accounts", id, "store", key), { key, value, updatedAt: Date.now() });
    synced[key] = s; changed = true;
  }
  if (changed) { await f.setDoc(f.doc(f.db, "accounts", id), { updatedAt: Date.now() }, { merge: true }); const cur = getSaved(); if (cur && cur.id === id) setSaved({ ...cur, synced }); }
  return synced;
}
async function pullKeys(id) {
  const f = await fb(); const synced = {};
  for (const key of DATA_KEYS) {
    const snap = await f.getDoc(f.doc(f.db, "accounts", id, "store", key));
    if (snap.exists() && typeof snap.data().value === "string" && validJSON(key, snap.data().value)) { localStorage.setItem(key, snap.data().value); synced[key] = sig(snap.data().value); }
  }
  return synced;
}

/* ---------- الصفحة ---------- */
export function accountPage() {
  const s = getSaved();
  const status = s ? `<p class="subtle account-status">حسابك متسجل على الموبايل ده، والتطبيق بيفتكرك. بياناتك بتتحفظ لوحدها.</p>` : `<p class="subtle account-status">اكتب اسمك ورقم لوحة العربية مرة واحدة بس.</p>`;
  return `<div class="page-heading"><div><h1>حسابي</h1><p>اسمك + رقم اللوحة = بياناتك على أي موبايل.</p></div></div>
  <section class="panel account-panel">
    <label class="mod-field"><span>اسمي</span><input class="field" id="account-name" type="text" autocomplete="name" maxlength="60" value="${esc(s?.name || "")}"></label>
    <label class="mod-field"><span>رقم لوحة العربية</span><input class="field" id="account-plate" type="text" autocomplete="off" maxlength="20" value="${esc(s?.plate || "")}"></label>
    <div class="button-row"><button class="btn primary" type="button" data-action="account-save" id="account-save">حفظ / دخول</button></div>
    <p class="subtle account-msg" id="account-msg" role="status">${status}</p>
  </section>`;
}
function setMsg(text, bad = false) { const el = document.getElementById("account-msg"); if (el) { el.textContent = text; el.style.color = bad ? "var(--red)" : ""; } }

export async function accountSave(toast) {
  const name = document.getElementById("account-name")?.value.trim() || "";
  const plate = document.getElementById("account-plate")?.value.trim() || "";
  if (normName(name).length < 2 || normPlate(plate).length < 2) { setMsg("اكتب اسمك ورقم اللوحة الأول.", true); return; }
  const btn = document.getElementById("account-save"); if (btn) btn.disabled = true;
  setMsg("ثواني...");
  try {
    const id = await accountId(name, plate);
    const f = await fb();
    const exists = (await f.getDoc(f.doc(f.db, "accounts", id))).exists();
    if (exists) {
      const synced = await pullKeys(id);                    // موبايل جديد: بياناتك ترجع
      setSaved({ id, name, plate, synced });
      setMsg("تمام، رجّعت بياناتك. هيتعمل تحديث للصفحة...");
      toast?.("تم الدخول واسترجاع بياناتك.");
      setTimeout(() => location.reload(), 1200);              // عشان كل الشاشات تقرا البيانات الراجعة
    } else {
      await f.setDoc(f.doc(f.db, "accounts", id), { name, plate, createdAt: Date.now(), updatedAt: Date.now() });
      setSaved({ id, name, plate, synced: {} });
      await pushKeys(id, true);                              // أول مرة: نسجّل بيانات الموبايل ده
      setMsg("تم تسجيل حسابك. من هنا التطبيق هيفتكرك.");
      toast?.("تم تسجيل حسابك.");
    }
  } catch (error) {
    console.warn("Account save failed", error);
    setMsg("مقدرتش أوصل لقاعدة البيانات. اتأكد من الإنترنت وإن قواعد Firebase متظبطة، وجرب تاني.", true);
  } finally { if (btn) btn.disabled = false; }
}

/* ---------- حفظ تلقائي في الخلفية (من غير ما تسأل) ---------- */
export function startAccountSync() {
  let busy = false;
  const run = async () => {
    const s = getSaved(); if (!s || busy || navigator.onLine === false) return;
    busy = true; try { await pushKeys(s.id, false); } catch (e) { console.warn("Account sync failed", e); } finally { busy = false; }
  };
  setTimeout(run, 4000);
  setInterval(run, 20000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") run(); });
}
