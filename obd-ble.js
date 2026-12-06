/**
 * CHEVROLETY OBD BLE transport — Stage 2
 * Transport and ELM327 initialization only. No live PID polling in this stage.
 * Web Bluetooth is not a universal OBD adapter protocol: service UUIDs vary by adapter.
 */
const UUID = {
  nordicService: "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
  nordicRx: "6e400002-b5a3-f393-e0a9-e50e24dcca9e",
  nordicTx: "6e400003-b5a3-f393-e0a9-e50e24dcca9e",
  ffe0: "0000ffe0-0000-1000-8000-00805f9b34fb",
  ffe1: "0000ffe1-0000-1000-8000-00805f9b34fb"
};
const COMMON_SERVICES = [UUID.nordicService, UUID.ffe0, "generic_access", "device_information"];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export class OBDQueue {
  constructor({ gapMs = 120, timeoutMs = 2200, retries = 1, onLog = () => {} } = {}) {
    this.gapMs = gapMs;
    this.timeoutMs = timeoutMs;
    this.retries = retries;
    this.onLog = onLog;
    this.items = [];
    this.running = false;
    this.lastCommandAt = 0;
  }
  enqueue(command, options = {}) {
    return new Promise((resolve, reject) => {
      this.items.push({ command, options, resolve, reject });
      this.#drain();
    });
  }
  async #drain() {
    if (this.running) return;
    this.running = true;
    while (this.items.length) {
      const item = this.items.shift();
      const wait = Math.max(0, this.gapMs - (Date.now() - this.lastCommandAt));
      if (wait) await sleep(wait);
      let attempt = 0;
      while (true) {
        try {
          const result = await item.options.execute(item.command, item.options);
          this.lastCommandAt = Date.now();
          item.resolve(result);
          break;
        } catch (error) {
          if (attempt++ >= (item.options.retries ?? this.retries)) {
            item.reject(error);
            break;
          }
          this.onLog({ type: "retry", command: item.command, message: `إعادة المحاولة ${attempt}` });
          await sleep(180);
        }
      }
    }
    this.running = false;
  }
  clear(reason = "تم إلغاء قائمة الأوامر") {
    const error = new Error(reason);
    this.items.splice(0).forEach(item => item.reject(error));
  }
}

export class OBDConnection extends EventTarget {
  constructor() {
    super();
    this.device = null;
    this.server = null;
    this.service = null;
    this.writeCharacteristic = null;
    this.notifyCharacteristic = null;
    this.queue = new OBDQueue({ onLog: entry => this.log(entry.message, "warn") });
    this.decoder = new TextDecoder();
    this.encoder = new TextEncoder();
    this.responseBuffer = "";
    this.responseWaiter = null;
    this.connected = false;
    this.manualDisconnect = false;
    this.autoReconnect = true;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.reconnecting = false;
    this.customServiceUUID = "";
    this.adapterInfo = { name: "", id: "", service: "", write: "", notify: "", protocol: "غير محدد", version: "" };
    this.logs = [];
    this.onDisconnected = () => this.#handleDisconnect();
  }
  supported() {
    return typeof navigator !== "undefined" && !!navigator.bluetooth && window.isSecureContext;
  }
  log(message, level = "info") {
    const entry = { at: Date.now(), level, message: String(message) };
    this.logs.unshift(entry);
    this.logs = this.logs.slice(0, 100);
    this.dispatchEvent(new CustomEvent("log", { detail: entry }));
  }
  status(status, message) { this.dispatchEvent(new CustomEvent("status", { detail: { status, message, snapshot: this.snapshot() } })); }
  snapshot() {
    return { connected: this.connected, deviceName: this.device?.name || "", adapterInfo: { ...this.adapterInfo }, logs: [...this.logs], queueLength: this.queue.items.length, queueBusy: this.queue.running };
  }
  async connect({ customServiceUUID = "" } = {}) {
    if (!this.supported()) throw new Error(!window.isSecureContext ? "اتصال Bluetooth يحتاج HTTPS أو localhost." : "هذا المتصفح لا يدعم Web Bluetooth. استخدم Chrome على Android أو كمبيوتر متوافق.");
    if (this.connected) return this.snapshot();
    const custom = customServiceUUID.trim().toLowerCase();
    if (custom && !/^(0x)?[0-9a-f-]{4,36}$/.test(custom)) throw new Error("صيغة Service UUID غير صحيحة.");
    const optionalServices = [...new Set([...COMMON_SERVICES, ...(custom ? [custom] : [])])];
    this.status("searching", "افتح قائمة الأجهزة واختر محول OBD2 الخاص بك.");
    this.log("بدء طلب اختيار جهاز BLE من المستخدم.");
    this.device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices });
    this.device.addEventListener("gattserverdisconnected", this.onDisconnected);
    this.manualDisconnect = false;
    this.autoReconnect = true;
    this.customServiceUUID = custom;
    this.reconnectAttempts = 0;
    this.adapterInfo.name = this.device.name || "OBD2 BLE";
    this.adapterInfo.id = this.device.id || "";
    this.log(`تم اختيار الجهاز: ${this.adapterInfo.name}`);
    await this.#establishConnection(custom);
    return this.snapshot();
  }
  async #establishConnection(custom = this.customServiceUUID) {
    if (!this.device) throw new Error("لم يتم اختيار محول OBD2.");
    this.status("connecting", "جارٍ إنشاء اتصال GATT واكتشاف خدمة الاتصال التسلسلي.");
    this.server = await this.device.gatt.connect();
    const services = await this.#getServices(custom);
    const pair = await this.#findCharacteristics(services);
    this.service = pair.service;
    this.writeCharacteristic = pair.write;
    this.notifyCharacteristic = pair.notify;
    this.adapterInfo.service = this.service.uuid;
    this.adapterInfo.write = this.writeCharacteristic.uuid;
    this.adapterInfo.notify = this.notifyCharacteristic?.uuid || "غير متاح";
    if (this.notifyCharacteristic) {
      await this.notifyCharacteristic.startNotifications();
      this.notifyCharacteristic.addEventListener("characteristicvaluechanged", event => this.#onNotification(event));
    }
    this.connected = true;
    this.status("initializing", "تم الاتصال. جارٍ تهيئة محول ELM327 بأوامر AT.");
    this.log(`GATT جاهز — Service ${this.service.uuid}`);
    await this.initializeAdapter();
    this.reconnectAttempts = 0;
    this.status("connected", "تم الاتصال وتهيئة المحول بنجاح. جاهز لمرحلة قراءة PIDs.");
  }
  async #getServices(custom) {
    const found = [];
    for (const uuid of [UUID.nordicService, UUID.ffe0, ...(custom ? [custom] : [])]) {
      try { const service = await this.server.getPrimaryService(uuid); if (service) found.push(service); } catch (_) { /* adapter does not expose this optional service */ }
    }
    if (!found.length) {
      try {
        const all = await this.server.getPrimaryServices();
        for (const service of all) found.push(service);
      } catch (_) { /* optionalServices permissions can restrict enumeration */ }
    }
    if (!found.length) throw new Error("لم أجد خدمة BLE مناسبة. محولات ELM327 BLE تستخدم UUIDs مختلفة؛ جرّب UUID الخاص بمحولك في خانة Service UUID أو تحقق من أنه BLE وليس Bluetooth Classic.");
    return found;
  }
  async #findCharacteristics(services) {
    const candidates = [];
    for (const service of services) {
      let chars = [];
      try { chars = await service.getCharacteristics(); } catch (error) { this.log(`تعذر قراءة خصائص ${service.uuid}: ${error.message}`, "warn"); }
      for (const characteristic of chars) candidates.push({ service, characteristic });
    }
    const writable = candidates.find(x => x.characteristic.uuid === UUID.nordicRx) || candidates.find(x => x.characteristic.properties.write) || candidates.find(x => x.characteristic.properties.writeWithoutResponse);
    if (!writable) throw new Error("وجدت خدمة BLE لكن لم أجد خاصية تسمح بالكتابة. قد لا يكون هذا محول OBD2 تسلسلياً.");
    const notify = candidates.find(x => x.characteristic.uuid === UUID.nordicTx) || candidates.find(x => x.characteristic.properties.notify) || candidates.find(x => x.characteristic.properties.indicate) || (writable.characteristic.properties.notify ? writable : null);
    if (!notify) throw new Error("لم أجد خاصية Notifications لقراءة ردود المحول. هذا المحول قد يحتاج بروتوكولاً أو UUID مختلفاً.");
    if (writable.service.uuid !== notify.service.uuid) this.log("خصائص الكتابة والإشعارات في خدمتين مختلفتين؛ تم ربطهما تلقائياً.", "warn");
    return { service: writable.service, write: writable.characteristic, notify: notify.characteristic };
  }
  #onNotification(event) {
    const value = event.target.value;
    this.responseBuffer += this.decoder.decode(value, { stream: true });
    if (this.responseBuffer.includes(">")) {
      const response = this.responseBuffer;
      this.responseBuffer = "";
      if (this.responseWaiter) { const waiter = this.responseWaiter; this.responseWaiter = null; clearTimeout(waiter.timer); waiter.resolve(response); }
    }
  }
  async #write(text) {
    const data = this.encoder.encode(text);
    if (this.writeCharacteristic.properties.writeWithoutResponse && !this.writeCharacteristic.properties.write) await this.writeCharacteristic.writeValueWithoutResponse(data);
    else if (this.writeCharacteristic.writeValueWithResponse) await this.writeCharacteristic.writeValueWithResponse(data);
    else await this.writeCharacteristic.writeValue(data);
  }
  async #execute(command, { timeoutMs = 2200, settleMs = 0 } = {}) {
    if (!this.connected || !this.writeCharacteristic) throw new Error("اتصال OBD2 غير قائم.");
    if (this.responseWaiter) throw new Error("يوجد أمر آخر ينتظر الرد؛ Queue تمنع تداخل الأوامر.");
    this.responseBuffer = "";
    const responsePromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.responseWaiter = null; reject(new Error(`انتهت مهلة الرد على ${command}.`)); }, timeoutMs);
      this.responseWaiter = { resolve, reject, timer };
    });
    let response;
    try {
      await this.#write(`${command}\r`);
      this.log(`TX  ${command}`);
      response = await responsePromise;
    } catch (error) {
      if (this.responseWaiter) clearTimeout(this.responseWaiter.timer);
      this.responseWaiter = null;
      throw error;
    }
    if (settleMs) await sleep(settleMs);
    const clean = response.replace(/[\r\n>]/g, " ").replace(/\s+/g, " ").trim();
    this.log(`RX  ${clean || "<رد فارغ>"}`);
    if (/\bUNABLE TO CONNECT\b|\bBUS INIT: ERROR\b|\bCAN ERROR\b|\bSTOPPED\b/i.test(clean)) throw new Error(clean);
    return clean;
  }
  command(command, options = {}) {
    const normalized = String(command).trim().toUpperCase();
    if (!/^[0-9A-Z ]{2,12}$/.test(normalized)) return Promise.reject(new Error("صيغة الأمر غير مسموحة."));
    return this.queue.enqueue(normalized, { ...options, execute: (cmd, opts) => this.#execute(cmd, opts) });
  }
  async initializeAdapter() {
    const steps = [
      ["ATZ", { timeoutMs: 5000, settleMs: 900 }], ["ATE0", {}], ["ATL0", {}], ["ATS0", {}], ["ATH0", {}], ["ATSP0", {}], ["ATDP", {}], ["ATDPN", {}], ["ATI", {}]
    ];
    for (const [command, options] of steps) {
      const response = await this.command(command, { ...options, retries: command === "ATZ" ? 0 : 1 });
      if (command === "ATI") this.adapterInfo.version = response || "غير معروف";
      if (command === "ATDP" || command === "ATDPN") this.adapterInfo.protocol = response || this.adapterInfo.protocol;
    }
    this.log("اكتملت تهيئة ELM327. لم تبدأ قراءة PIDs في المرحلة 2.");
  }
  async disconnect() {
    this.manualDisconnect = true;
    this.autoReconnect = false;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.queue.clear("تم فصل اتصال OBD2.");
    this.connected = false;
    try { if (this.notifyCharacteristic) await this.notifyCharacteristic.stopNotifications(); } catch (_) { /* already disconnected */ }
    try { if (this.device?.gatt?.connected) this.device.gatt.disconnect(); } catch (_) { /* ignore */ }
    this.#clearReferences();
    this.status("disconnected", "تم فصل محول OBD2.");
  }
  #handleDisconnect() {
    this.connected = false;
    this.queue.clear("انقطع اتصال محول OBD2.");
    this.log("انقطع اتصال GATT بالجهاز.", "warn");
    this.#clearReferences(false);
    if (!this.manualDisconnect && this.autoReconnect && this.device && this.reconnectAttempts < 3) {
      const delay = [1000, 2500, 5000][this.reconnectAttempts];
      this.reconnectAttempts += 1;
      this.status("reconnecting", `انقطع الاتصال؛ محاولة إعادة الاتصال ${this.reconnectAttempts}/3 بعد ${Math.round(delay / 1000)} ث.`);
      this.log(`إعادة اتصال تلقائية مجدولة بعد ${delay}ms.`, "warn");
      this.reconnectTimer = setTimeout(() => this.#reconnectExisting(), delay);
    } else {
      this.status("disconnected", "انقطع اتصال محول OBD2. اضغط اتصال لإعادة المحاولة.");
    }
  }
  async #reconnectExisting() {
    if (this.reconnecting || this.manualDisconnect || !this.device) return;
    this.reconnecting = true;
    try {
      this.log("محاولة إعادة فتح اتصال GATT للجهاز المصرح به سابقاً.");
      await this.#establishConnection(this.customServiceUUID);
      this.log("نجحت إعادة الاتصال وإعادة تهيئة ELM327.");
    } catch (error) {
      this.connected = false;
      this.log(`فشلت إعادة الاتصال: ${error.message}`, "error");
      this.#clearReferences(false);
      if (this.reconnectAttempts < 3 && !this.manualDisconnect) {
        const delay = [1000, 2500, 5000][this.reconnectAttempts];
        this.reconnectAttempts += 1;
        this.status("reconnecting", `تعذرت إعادة الاتصال؛ المحاولة ${this.reconnectAttempts}/3 بعد ${Math.round(delay / 1000)} ث.`);
        this.reconnectTimer = setTimeout(() => this.#reconnectExisting(), delay);
      } else {
        this.status("disconnected", "لم تنجح إعادة الاتصال تلقائياً. اضغط اتصال وحاول مجدداً.");
      }
    } finally { this.reconnecting = false; }
  }
  #clearReferences(clearDevice = true) {
    if (clearDevice && this.device) this.device.removeEventListener("gattserverdisconnected", this.onDisconnected);
    if (clearDevice) this.device = null;
    this.server = this.service = this.writeCharacteristic = this.notifyCharacteristic = null;
  }
}
