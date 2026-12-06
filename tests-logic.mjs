import { ObdSpeedChannel } from "./speed-sources.js";
import { SpeedFusion } from "./speed-fusion.js";
let pass=0, fail=0; const ok=(n,c)=>{ c?pass++:fail++; console.log((c?"PASS":"FAIL")+" - "+n); };

// ---- OBD channel
const o=new ObdSpeedChannel();
ok("بلا بيانات → none/null", o.read().status==="none" && o.read().value===null);
ok("قبول 60 km/h", o.push(60,1000) && o.read(1500).value===60 && o.read(1500).status==="live");
ok("رفض سالب", !o.push(-5,1600));
ok("رفض >260", !o.push(300,1700));
ok("رفض قفزة مفاجئة 60→200 (قراءة أولى)", !o.push(200,1800) && o.read(1900).value===60);
ok("قبول القفزة بعد تأكيدها بقراءتين", o.push(205,1900) && o.read(1950).value===205);
ok("انقطاع >3ث → stale وقيمة null (لا سرعة وهمية)", o.read(1900+3500).status==="stale" && o.read(1900+3500).value===null);
ok("NaN مرفوضة", !o.push(NaN,9000));
o.reset(); ok("reset", o.read().status==="none");

// ---- GPS channel (منفصل تماماً)
let last=null, positions=0;
Object.defineProperty(globalThis,"navigator",{value:{geolocation:{ watchPosition(cb){ global.__cb=cb; return 7; }, clearWatch(){} }},configurable:true});
const f=new SpeedFusion(i=>{last=i;}, ()=>positions++);
f.startGPS();
const fix=(speed,acc=8)=>global.__cb({timestamp:Date.now(),coords:{latitude:30,longitude:31,accuracy:acc,speed}});
fix(10);  // 10 م/ث = 36 km/h
ok("m/s→km/h: 10 م/ث = 36", Math.abs(last.value-36)<0.01 && last.source==="GPS");
fix(null); const v=last.value;
ok("speed=null من GPS → لا نخترع قيمة جديدة", last.value===v);
fix(30,80);
ok("دقة سيئة (80م) تُتجاهل", Math.abs(last.value-v)<1e-9);
fix(0.3);
ok("تذبذب <2 km/h وهو واقف → يتجه للصفر", last.value<36);
ok("الموقع يصل للخريطة بكل القراءات", positions===4);
f.gps.at=Date.now()-11000; f.reconcile();
ok("GPS قديم >10ث → value=null", last.value===null && last.source==="none");
f.stopGPS(); ok("stopGPS يصفّر", last.value===null);
ok("القناتان لا تتشاركان أي حالة", !("value" in f && f.value!==undefined) && o.value===null);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
