// قراءة PIDs حقيقية من ELM327 (المرحلة 3). يعتمد على obd.command() فقط.
const hex = h => parseInt(h, 16);
const PIDS = {
  rpm:      { cmd: "010C", re: /410C([0-9A-F]{4})/, f: h => hex(h) / 4 },
  speed:    { cmd: "010D", re: /410D([0-9A-F]{2})/, f: h => hex(h) },
  coolant:  { cmd: "0105", re: /4105([0-9A-F]{2})/, f: h => hex(h) - 40 },
  load:     { cmd: "0104", re: /4104([0-9A-F]{2})/, f: h => hex(h) * 100 / 255 },
  throttle: { cmd: "0111", re: /4111([0-9A-F]{2})/, f: h => hex(h) * 100 / 255 },
  iat:      { cmd: "010F", re: /410F([0-9A-F]{2})/, f: h => hex(h) - 40 },
  map:      { cmd: "010B", re: /410B([0-9A-F]{2})/, f: h => hex(h) },
  maf:      { cmd: "0110", re: /4110([0-9A-F]{4})/, f: h => hex(h) / 100 },
  voltage:  { cmd: "0142", re: /4142([0-9A-F]{4})/, f: h => hex(h) / 1000 },
  fuel:     { cmd: "012F", re: /412F([0-9A-F]{2})/, f: h => hex(h) * 100 / 255 },
  stft:     { cmd: "0106", re: /4106([0-9A-F]{2})/, f: h => (hex(h) - 128) * 100 / 128 },
  ltft:     { cmd: "0107", re: /4107([0-9A-F]{2})/, f: h => (hex(h) - 128) * 100 / 128 },
  o2:       { cmd: "0114", re: /4114([0-9A-F]{2})/, f: h => hex(h) / 200 },
  timing:   { cmd: "010E", re: /410E([0-9A-F]{2})/, f: h => hex(h) / 2 - 64 }
};
const FAST = ["rpm", "speed"];
const SLOW = ["coolant", "voltage", "load", "throttle", "iat", "map", "maf", "fuel", "stft", "ltft", "o2", "timing"];
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function startLive(obd, { onData, onLost }) {
  let active = true, slowIndex = 0, errors = 0;
  const fails = {};
  async function read(key) {
    const p = PIDS[key];
    try {
      const text = (await obd.command(p.cmd, { timeoutMs: 1800, retries: 0 })).replace(/\s/g, "").toUpperCase();
      const m = text.match(p.re);
      if (!m) { fails[key] = (fails[key] || 0) + 1; return; }
      fails[key] = 0; errors = 0;
      const value = p.f(m[1]);
      if (Number.isFinite(value)) onData({ [key]: value });
    } catch (error) {
      if (!active) return;
      errors++; fails[key] = (fails[key] || 0) + 1;
    }
  }
  (async () => {
    while (active) {
      for (const key of FAST) if (active) await read(key);
      for (let tries = 0; tries < SLOW.length && active; tries++) {
        const key = SLOW[slowIndex++ % SLOW.length];
        if ((fails[key] || 0) >= 3) continue;   // الحساس غير مدعوم في هذه السيارة
        await read(key); break;
      }
      if (errors >= 8) { active = false; onLost?.(); return; }
      await sleep(40);
    }
  })();
  return () => { active = false; };
}
