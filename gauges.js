const SPEED_META = { live: "السرعة من OBD-II (وحدة تحكم السيارة)", demo: "محاكاة — ليست قراءة حقيقية من السيارة", stale: "انقطعت قراءة السرعة من OBD-II", none: "لا توجد قراءة OBD-II — اتصل بالمحول من «اتصال أجهزة العربية»" };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const fmt = (value, digits = 0) => Number.isFinite(value) ? value.toFixed(digits) : "--";

export function gaugeAngle(value, max) {
  return -135 + clamp(Number(value) / max || 0, 0, 1) * 270;
}

export function gaugeSelfTest() {
  const tests = [
    { name: "zero", value: 0, expected: -135 },
    { name: "midpoint", value: 110, expected: 0 },
    { name: "maximum", value: 220, expected: 135 }
  ];
  const results = tests.map(test => ({ ...test, actual: gaugeAngle(test.value, 220) }));
  console.table(results);
  const passed = results.every(item => Math.abs(item.actual - item.expected) < 0.001);
  console.info(`Gauge arc self-test: ${passed ? "PASS" : "FAIL"}`);
  return passed;
}

function point(value, max, radius) {
  const screenAngle = (135 + clamp(value / max, 0, 1) * 270) * Math.PI / 180;
  return { x: 150 + Math.cos(screenAngle) * radius, y: 150 + Math.sin(screenAngle) * radius };
}

function arcPath(from, to, max, radius) {
  const a = point(from, max, radius);
  const b = point(to, max, radius);
  const large = ((to - from) / max) * 270 > 180 ? 1 : 0;
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${radius} ${radius} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

function createTicks({ id, max, step, majorEvery, formatter, redline = Infinity }) {
  const count = Math.round(max / step);
  let lines = "";
  let labels = "";
  for (let i = 0; i <= count; i++) {
    const value = i * step;
    const p1 = point(value, max, i % majorEvery === 0 ? 111 : 116);
    const p2 = point(value, max, 125);
    const dangerous = value >= redline;
    lines += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="tick ${dangerous ? "tick-danger" : ""}"/>`;
    if (i % majorEvery === 0) {
      const p = point(value, max, 96);
      labels += `<text x="${p.x}" y="${p.y + 5}" class="dial-label">${formatter(value)}</text>`;
    }
  }
  return `<g aria-hidden="true">${lines}${labels}</g>`;
}

function gaugeSvg({ id, title, max, step, majorEvery, formatter, value, redline = Infinity, arcColor }) {
  const labels = createTicks({ id, max, step, majorEvery, formatter, redline });
  const start = point(0, max, 125);
  const end = point(max, max, 125);
  const angle = gaugeAngle(value ?? 0, max);
  const dangerStart = Number.isFinite(redline) ? clamp(redline, 0, max) : max;
  return `<svg class="dial-svg" viewBox="0 0 300 300" role="img" aria-label="${title}: ${value == null ? "--" : fmt(value)}">
    <defs>
      <radialGradient id="face-${id}" cx="42%" cy="28%"><stop offset="0" stop-color="#34465b"/><stop offset=".55" stop-color="#172435"/><stop offset="1" stop-color="#050a11"/></radialGradient>
      <linearGradient id="chrome-${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".16" stop-color="#66778c"/><stop offset=".32" stop-color="#e7edf5"/><stop offset=".55" stop-color="#536174"/><stop offset=".78" stop-color="#f5f8ff"/><stop offset="1" stop-color="#536174"/></linearGradient>
      <linearGradient id="needle-${id}" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#8c1f2c"/><stop offset=".48" stop-color="#ff5363"/><stop offset="1" stop-color="#fff"/></linearGradient>
      <linearGradient id="glass-${id}" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#fff" stop-opacity=".28"/><stop offset=".42" stop-color="#fff" stop-opacity=".035"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <filter id="glow-${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <circle cx="150" cy="150" r="145" fill="#02050a" stroke="url(#chrome-${id})" stroke-width="8"/>
    <circle cx="150" cy="150" r="136" fill="#111a27" stroke="#9caabd" stroke-opacity=".45" stroke-width="2"/>
    <circle cx="150" cy="150" r="128" fill="url(#face-${id})" stroke="#05080d" stroke-width="4"/>
    <path d="M ${start.x} ${start.y} A 125 125 0 1 1 ${end.x} ${end.y}" fill="none" stroke="#46566a" stroke-width="8" stroke-linecap="round"/>
    <path d="${arcPath(0, max, max, 125)}" fill="none" stroke="${arcColor}" stroke-width="5" opacity=".26"/>
    ${Number.isFinite(redline) ? `<path d="${arcPath(dangerStart, max, max, 125)}" fill="none" stroke="#ff4057" stroke-width="9" stroke-linecap="round" filter="url(#glow-${id})"/>` : ""}
    <path d="${arcPath(0, clamp(value ?? 0, 0, max), max, 125)}" fill="none" stroke="${(value ?? 0) >= dangerStart && Number.isFinite(redline) ? "#ff4057" : arcColor}" stroke-width="7" stroke-linecap="round" filter="url(#glow-${id})" class="value-arc"/>
    ${labels}
    <path d="M 38 89 Q 150 4 262 89 L 235 139 Q 150 93 65 139Z" fill="url(#glass-${id})" opacity=".8"/>
    <g class="needle-pivot" data-needle="${id}" style="transform:rotate(${angle}deg);opacity:${value == null ? 0.22 : 1}">
      <path d="M 146 157 L 148 42 Q 150 30 152 42 L 154 157Z" fill="#03070d" opacity=".8" transform="translate(2 3)"/>
      <path d="M 146 157 L 148 42 Q 150 30 152 42 L 154 157Z" fill="url(#needle-${id})" stroke="#ffd8dc" stroke-width=".8"/>
      <path d="M150 150 L150 48" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>
    </g>
    <circle cx="150" cy="150" r="15" fill="url(#chrome-${id})" stroke="#0b111a" stroke-width="4"/>
    <circle cx="150" cy="150" r="5" fill="#202c3b"/>
  </svg>`;
}

export function renderGaugeCard({ id, title, max, unit, value, color, type, redline }) {
  let svg;
  if (type === "rpm") {
    svg = gaugeSvg({ id, title, max: 8000, step: 500, majorEvery: 2, formatter: v => String(v / 1000), value, redline, arcColor: color });
  } else if (type === "fuel") {
    svg = gaugeSvg({ id, title, max: 100, step: 5, majorEvery: 5, formatter: v => ({ 0: "E", 25: "¼", 50: "½", 75: "¾", 100: "F" }[v] || ""), value, arcColor: color });
  } else {
    svg = gaugeSvg({ id, title, max: 220, step: 10, majorEvery: 2, formatter: v => String(v), value, arcColor: color });
  }
  return `<article class="gauge-card gauge-${id}" data-gauge-card="${id}">
    <div class="dial-bezel">${svg}<div class="dial-center-value" data-dial-value="${id}">${value == null ? "--" : fmt(value)}</div><div class="dial-center-unit">${unit}</div></div>
    <div class="gauge-caption"><h3>${title}</h3><p data-dial-meta="${id}">${id === "speed" ? SPEED_META.none : id === "rpm" ? `×1000 RPM • الأحمر من ${redline} RPM` : "لا توجد قراءة وقود — تتطلب اتصال OBD-II ودعم PID 012F"}</p></div>
  </article>`;
}

export function updateGauges({ speed, rpm, fuel, rpmLimit, speedStatus = "none", fuelReal = false }) {
  const values = { speed, rpm, fuel };
  for (const [id, value] of Object.entries(values)) {
    const number = document.querySelector(`[data-dial-value="${id}"]`);
    if (number) number.textContent = value == null ? "--" : fmt(value, id === "fuel" ? 0 : 0);
    const needle = document.querySelector(`[data-needle="${id}"]`);
    if (needle) needle.style.opacity = value == null ? 0.22 : 1;
    if (needle) needle.style.transform = `rotate(${gaugeAngle(value ?? 0, id === "speed" ? 220 : id === "rpm" ? 8000 : 100)}deg)`;
    const card = document.querySelector(`[data-gauge-card="${id}"]`);
    if (card) card.classList.toggle("alert", value != null && ((id === "rpm" && value >= rpmLimit * .95) || (id === "fuel" && value < 15)));
    const meta = document.querySelector(`[data-dial-meta="${id}"]`);
    if (meta && id === "speed") meta.textContent = SPEED_META[speedStatus] || SPEED_META.none;
    if (card && id === "speed") card.classList.toggle("is-offline", speedStatus === "stale" || speedStatus === "none");
    if (meta && id === "fuel") meta.textContent = fuelReal ? "قراءة PID 012F من السيارة" : (speedStatus === "demo" ? "محاكاة — ليست قراءة حقيقية" : "لا توجد قراءة وقود — تتطلب اتصال OBD-II ودعم PID 012F");
    if (meta && id === "rpm") meta.textContent = `×1000 RPM • الأحمر من ${rpmLimit} RPM`;
  }
}

