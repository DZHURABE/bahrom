/* build 261231152000
   BH Бильярд: Firebase билан алоқа.
   Клуб эгаси: рақам ва парол. Ишчи: эгаси берган ҳавола ва ўз коди. Бош админ: ADMIN рақами.
   Маълумотлар: bil/{рақам}/...  Рухсатлар: firestore.rules (у ерда ҳам админ рақами бор) */
window.BIL = (() => {
  const ADMIN = "992939911199", KEY = "bil_worker";
  const LS = { get(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }, set(k,v){ try{ v===null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
  const B = { mode:"loading", ph:"", wid:"", uid:"", info:null, cc:"" };
  let auth, fs;
  /* Кешдан кейин серверда тасдиқланганини ҳам билдирсин: усиз бўш база «юкланяпти»да қолиб кетади */
  const META = { includeMetadataChanges:true };
  const mail = (ph, wid, n) => `bw.${ph}.${wid}.${n}@bh-bilyard.app`;
  const pass = (wid, code) => `bil:${code}:${wid}`;
  const base = () => `bil/${B.ph}/`;
  const err = e => { const c = String(e && e.code || ""); throw { code: /permission-denied/.test(c) ? "invalid_argument" : /resource-exhausted/.test(c) ? "quota_exceeded" : "unavailable", message: String(e && e.message || "") }; };
  /* Тез очилиш: илгари бир марта тўлиқ очилган бўлса (warm), экран телефондаги нусхадан дарров чиқади, сервердагиси орқада текширилади */
  const WK = "bil_warm", KEYOF = () => B.own || (B.wid ? B.ph+"."+B.wid : "");
  B.setWarm = () => { const k = KEYOF(); if(k && LS.get(WK)!==k) LS.set(WK, k); };
  const quick = async r => { if(LS.get(WK)) try{ const s = await r.get({source:"cache"}); if(s.exists) return s; }catch(e){} return r.get(); };
  const later = (s, r, f) => { if(s.metadata.fromCache) r.get({source:"server"}).then(f).catch(()=>{}); };
  /* Суст интернетда кириш текшируви 1,2 сониядан ортиқ кутилмайди: тармоқ хатоси деб қаралади ва сақланган ҳисоб қолади */
  const hurry = () => { const f0 = window.fetch, end = Date.now()+1200; window.fetch = function(u, o){ const p = f0.apply(window, arguments), l = end-Date.now(); if(!/(identitytoolkit|securetoken)\.googleapis\.com/.test(String(u && u.url || u))) return p; return Promise.race([p, new Promise((_, n) => setTimeout(() => n(new TypeError("slow")), Math.max(0, l)))]); }; return () => { window.fetch = f0; }; };
  const firstUser = a => new Promise(r => { const un = a.onAuthStateChanged(u => { un(); r(u); }); });

  /* Ишчи ҳаволаси: #i=992XXXXXXXXX.кАлит */
  const m = /^#i=(\d{8,15})\.([a-z0-9]{6,40})$/.exec(location.hash) || /^\?i=(\d{8,15})\.([a-z0-9]{6,40})$/.exec(location.search);
  if(m){ const o=LS.get(KEY); if(!o || o.ph!==m[1] || o.wid!==m[2]) LS.set(KEY, {ph:m[1], wid:m[2]}); history.replaceState(null, "", location.pathname); }
  /* iPhone: экранга қўшилган илованинг хотираси Safari'дан алоҳида, шунинг учун ишчи ҳаволаси манзилда қолади */
  if(/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1)){
    const w=LS.get(KEY);
    if(w && w.wid){ history.replaceState(null, "", location.pathname+"?i="+w.ph+"."+w.wid+(m?"":location.hash)); const l=document.querySelector("link[rel=manifest]"); if(l) l.remove(); }
  }
  const tms = v => v==null ? 0 : typeof v==="number" ? v : v.toMillis ? v.toMillis() : (v.seconds||0)*1000;
  const omail = (ph, v) => `${ph}_${v}@bh-bilyard.app`;
  const ver0 = async ph => { const s = await fs.doc("vers/"+ph).get(); return s.exists ? s.data().v||0 : -1; };

  const SV = { get(){ try{ return sessionStorage.getItem("bil_view")||""; }catch(e){ return ""; } }, set(v){ try{ v ? sessionStorage.setItem("bil_view", v) : sessionStorage.removeItem("bil_view"); }catch(e){} } };
  B.enter = ph => { SV.set(ph); history.replaceState(null, "", location.pathname); location.reload(); };
  B.peek = (p, n, e) => fs[p.split("/").length%2 ? "doc" : "collection"]("bil/"+p).onSnapshot(META, n, e);
  /* Бош админ жойни тўхтатса: сабаби clubs/{рақам}.stop да (эгаси кўради), ишчига эса bil/{рақам}/pub/stop орқали билдирилади. Киришни firestore.rules ёпади (on:false) */
  B.stopped = async () => { try{ const s = await Promise.race([fs.doc(base()+"pub/stop").get(), new Promise((_,n)=>setTimeout(n, 8000))]); B.stop = s.exists && s.data().w!==false ? s.data() : null; }catch(e){ B.stop = null; } return !!B.stop; };
  B.stopWait = () => { B.mode = "stopw"; fs.doc(base()+"pub/stop").onSnapshot(META, s=>{ if((!s.exists || s.data().w===false) && !s.metadata.fromCache) location.reload(); }, ()=>{}); };
  /* Бош админнинг ўз клуби алоҳида рақамга ажратилган бўлса, маълумот ADMIN рақамида туради */
  B.dataOf = ph => B.mgrNum && ph===B.mgrNum ? ADMIN : ph;
  B.stopClub = async (ph, stop) => { const b = fs.batch(); b.set(fs.doc("clubs/"+ph), {stop, ...(stop.a && stop.w ? {on:false} : {})}, {merge:true}); b.set(fs.doc("bil/"+B.dataOf(ph)+"/pub/stop"), {k:stop.k==="f"?"f":"x", at:stop.at, a:!!stop.a, w:!!stop.w}); await b.commit().catch(err); };
  /* Очилганда pub/stop ўчмайди: op (очилган пайт) туради, админ ва ишчида 5 дақиқалик огоҳлантириш шундан чиқади */
  B.openClub = async (ph, o) => { const k = await fs.doc("clubs/"+ph).get().catch(()=>null), q = k && k.exists && k.data().stop, p = fs.doc("bil/"+B.dataOf(ph)+"/pub/stop"), b = fs.batch();
    b.set(fs.doc("clubs/"+ph), {...o, on:true, stop:null}, {merge:true}); if(q) b.set(p, {a:false, w:false, op:Date.now(), k:q.k==="f"?"f":"x", oa:q.a!==0, ow:q.w!==0}); else b.delete(p); await b.commit().catch(err); };
  /* Столни очиш-ёпиш админда ҳам турсинми: фақат бош админ ёзади (clubs/{рақам}.notb) */
  B.setTb = async (ph, off) => { const b = fs.batch(); for(const x of new Set(ph===ADMIN || ph===B.mgrNum ? [ADMIN, B.mgrNum].filter(Boolean) : [ph])) b.set(fs.doc("clubs/"+x), {notb:off}, {merge:true}); await b.commit().catch(err); };
  B.askLit = async (ph, H) => { const b = fs.batch(); for(const h of H) b.set(fs.doc("bil/"+B.dataOf(ph)+"/live/lit-"+h), {hall:h, at:Date.now()}, {merge:true}); await b.commit().catch(err); };
  B.picOf = async (ph, id) => { const s = await fs.doc("bil/"+B.dataOf(ph)+"/pics/"+id).get(), u = s.exists && String(s.data().d); if(!u || !u.startsWith("data:image/jpeg;base64,")) throw "pic"; return u; };
  /* Мой алмаштириш: машиналар live/car-РАҚАМ, кунлик ташрифлар live/md-КУН. Керагигина ўқилади */
  B.live1 = (id, n, e) => fs.doc(base()+"live/"+id).onSnapshot(META, n, e||(()=>{}));
  B.carGet = async pl => { const s = await fs.doc(base()+"live/car-"+pl).get().catch(err); return s.exists ? s.data() : null; };
  const rowsOf = s => s.docs.map(q => q.data());
  B.carFind = async t => rowsOf(await fs.collection(base()+"live").where("kw", "array-contains", t).limit(12).get().catch(err));
  B.carDue = async (f, t) => rowsOf(await fs.collection(base()+"live").where("nxd", ">=", f).where("nxd", "<=", t).limit(60).get().catch(err));
  B.moyDays = async (ph, f) => rowsOf(await fs.collection("bil/"+ph+"/live").where("d", ">=", f).get().catch(err));
  B.moySave = async (day, pl, car, id, v, x, st) => { const b = fs.batch(), L = "live/"; if(pl) b.set(fs.doc(base()+L+"car-"+pl), {pl, ...car, vs:{[id]:v}}, {merge:true}); b.set(fs.doc(base()+L+"md-"+day), {d:day, v:{[id]:v && {...v, ...x}}}, {merge:true});
    if(Object.keys(st).length) b.set(fs.doc(base()+L+"stock"), {s:Object.fromEntries(Object.entries(st).map(([k,n]) => [k, firebase.firestore.FieldValue.increment(n)]))}, {merge:true}); await b.commit().catch(err); };
  B.carDebts = async () => rowsOf(await fs.collection(base()+"live").where("dbt", ">", 0).limit(200).get().catch(err));
  B.moyPay = async (day, pl, left, id, p) => { const b = fs.batch(), L = "live/"; b.set(fs.doc(base()+L+"car-"+pl), {dbt:left, pays:{[id]:p}}, {merge:true}); b.set(fs.doc(base()+L+"md-"+day), {d:day, p:{[id]:p}}, {merge:true}); await b.commit().catch(err); };
  B.clubKind = async () => { const s = await quick(fs.doc(base()+"pub/club")); return s.exists ? s.data().kind||"" : ""; };
  B.watchOpen = () => fs.doc(base()+"pub/stop").onSnapshot(s=>{ const x = s.exists ? s.data() : null; B.opened = x && x.op ? x : null; dispatchEvent(new Event("bil-open")); }, ()=>{});
  B.init = async () => {
    if(!window.FIREBASE_CONFIG || /PASTE/.test(window.FIREBASE_CONFIG.apiKey||"PASTE")){ B.mode = "config"; return; }
    if(!window.firebase){ B.mode = "offline"; return; }
    let w = LS.get(KEY);
    const app = w ? firebase.initializeApp(window.FIREBASE_CONFIG, "bilw") : firebase.initializeApp(window.FIREBASE_CONFIG);
    const calm = LS.get(WK) ? hurry() : null;
    auth = app.auth(); fs = app.firestore();
    fs.settings({ ignoreUndefinedProperties:true, merge:true });
    try{ await fs.enablePersistence({synchronizeTabs:true}); }catch(e){}
    const u = await firstUser(auth); if(calm) calm();
    if(w && w.p && !u){ LS.set(KEY, null); location.reload(); return; }
    if(w){
      B.ph = w.ph; B.wid = w.wid; B.cc = w.ph;
      try{ const pr = fs.doc(base()+"pub/"+B.wid), s = await quick(pr); B.warm = !!s.metadata.fromCache; later(s, pr, x => { if(!x.exists || x.data().n!==s.data().n) location.reload(); }); B.info = s.exists ? s.data() : null; if(!s.exists){ B.mode = s.metadata.fromCache ? "offline" : "gone"; return; } }
      catch(e){ if(!u){ B.mode = "offline"; return; } B.info = {}; }
      let calmStop = false; if(B.warm) try{ const q = await fs.doc(base()+"pub/stop").get({source:"cache"}); calmStop = !(q.exists && q.data().w!==false); }catch(e){ calmStop = true; }
      if(!calmStop && await B.stopped()){ B.stopWait(); return; }
      fs.doc(base()+"pub/stop").onSnapshot(s=>{ if(s.exists && s.data().w!==false && !s.metadata.fromCache) location.reload(); }, ()=>{});
      B.mode = u && (B.info.n==null || u.email===mail(B.ph,B.wid,B.info.n)) ? "worker" : "code"; B.uid = B.mode==="worker" ? u.uid : "";
      return;
    }
    if(!u){ B.mode = "none"; return; }
    B.ph = String(u.email||"").split("@")[0].split("_")[0]; B.uid = u.uid; B.cc = B.ph; B.own = B.ph; B.admin = B.ph===ADMIN;
    try{
      const vr = fs.doc("vers/"+B.ph), sg = s => u.email===omail(B.ph, Math.max(0, s.exists ? s.data().v||0 : -1)); let vs = await quick(vr); if(vs.metadata.fromCache && !sg(vs)) vs = await vr.get();
      const me = B.ph; later(vs, vr, async s => { if(u.email!==omail(me, Math.max(0, s.exists ? s.data().v||0 : -1))){ await auth.signOut(); location.reload(); } });
      if(!sg(vs)){ await auth.signOut(); B.ph = ""; B.mode = "none"; return; }
      const ref = fs.doc("clubs/"+B.ph); let c = await quick(ref);
      if(!c.exists && !c.metadata.fromCache){ await ref.set({phone:B.ph, name:LS.get("bil_name")||"", at:firebase.firestore.FieldValue.serverTimestamp(), on:false}); c = await ref.get(); }
      const lv = x => x.on===true && !(x.stop && x.stop.a) && (!tms(x.until) || tms(x.until)>Date.now());
      /* Нусхада ёпиқ турган бўлса, балки очилгандир: сервердан сўралади */
      if(c.metadata.fromCache && !B.admin && !lv(c.data()||{})) c = await ref.get();
      B.warm = !!c.metadata.fromCache; const sum = x => JSON.stringify([x.kind||"", x.mgr||"", x.to||"", +x.price||0]); if(c.exists) later(c, ref, s => { if(s.exists && sum(s.data())!==sum(c.data())) location.reload(); });
      const cd = c.exists ? c.data() : {}, end = tms(cd.until), live = lv;
      B.notb = cd.notb===true; B.price = +cd.price||0; B.shop = cd.name||""; B.kind = cd.kind||""; B.tel = cd.tel||""; B.until = end;
      /* Бош админ ижарачининг ичига кирган: ҳамма маълумот ўша жойники бўлади, «Ижара» бўлими ёпиқ туради */
      const vw = B.admin && SV.get();
      B.hub = B.admin && !!cd.mgr; if(B.admin) B.mgrNum = cd.mgr||"";
      if(vw && (vw!==B.ph || B.hub)){ const x = await quick(fs.doc("clubs/"+vw)); if(x.exists){ const d = x.data(); B.view = true; B.notb = d.notb===true; B.admin = false; B.hub = false; B.ph = B.cc = vw; B.shop = d.name||""; B.kind = d.kind||""; B.tel = d.mgr||d.tel||""; B.until = tms(d.until); B.mode = "owner"; return; } SV.set(""); }
      if(!B.admin && !live(cd)){ B.mode = "wait"; B.stop = cd.stop && (cd.on!==true || cd.stop.a) ? cd.stop : null; B.ended = !B.stop && !!end && end<=Date.now(); const was = JSON.stringify(cd.stop||null);
        ref.onSnapshot(META, s=>{ if(s.exists && !s.metadata.fromCache && (live(s.data()) || JSON.stringify(s.data().stop||null)!==was)) location.reload(); }, ()=>{}); return; }
      /* Ижара муддати ёки ёқилгани ўзгарса, очиқ турган дастур ҳам билиб туради */
      if(!B.admin){ B.wstop = cd.stop||null; ref.onSnapshot(META, s=>{ if(!s.exists || s.metadata.fromCache) return; if(!live(s.data())){ location.reload(); return; } B.until = tms(s.data().until); const nb = s.data().notb===true; if(nb!==!!B.notb){ B.notb = nb; dispatchEvent(new Event("bil-stop")); } const n = s.data().stop||null; if(JSON.stringify(n)!==JSON.stringify(B.wstop)){ B.wstop = n; dispatchEvent(new Event("bil-stop")); } }, ()=>{}); setInterval(()=>{ if(B.until && Date.now()>B.until) location.reload(); }, 60000); }
      /* Бош админ клубининг алоҳида рақами: маълумот жойида туради, фақат кириш бошқа рақамдан */
      if(!B.admin && cd.to===ADMIN){ B.mgr = true; B.tel = B.own; B.ph = B.cc = ADMIN; }
    }catch(e){ B.mode = /permission-denied/.test(e.code||"") ? "rules" : "offline"; return; }
    B.mode = "owner";
  };
  /* Клуб эгаси */
  const authErr = e => { const c = String(e.code||""); if(/too-many/.test(c)) throw {many:true}; if(/network/.test(c)) throw {code:"unavailable"}; if(/permission-denied/.test(c)) throw {code:"invalid_argument"}; };
  /* Эгасининг рақами алмашган бўлса, who/{янги рақам} эски ҳисобга йўл кўрсатади (wid:"own"). Маълумот ва QR манзили эски рақамда қолади */
  const ownOf = async ph => { try{ const s = await fs.doc("who/"+ph).get(); return s.exists && s.data().wid==="own" ? s.data().ph : ""; }catch(e){ return ""; } };
  B.sign = async (ph, pw) => { try{ let v = await ver0(ph); if(v<0){ const o = await ownOf(ph); if(o){ ph = o; v = await ver0(ph); } } await auth.signInWithEmailAndPassword(omail(ph, Math.max(0, v)), pw); return true; }catch(e){ authErr(e); return false; } };
  B.register = async (ph, pw, name) => {
    try{ const v = await ver0(ph); LS.set("bil_name", name);
      await auth.createUserWithEmailAndPassword(omail(ph, Math.max(0,v)), pw);
      if(v<0) await fs.doc("vers/"+ph).set({v:0});
      const ref = fs.doc("clubs/"+ph), c = await ref.get();
      if(!c.exists) await ref.set({phone:ph, name, at:firebase.firestore.FieldValue.serverTimestamp(), on:false});
      return true;
    }catch(e){ if(/already-in-use/.test(e.code||"")) return false; authErr(e); throw {code:"unavailable"}; }
  };
  /* Бош админ */
  /* Ижарачига рақам ва паролни бош админ беради: алоҳида уланишда унинг кириши очилади */
  const aside = async f => { const app2 = firebase.initializeApp(window.FIREBASE_CONFIG, "bilnew"+Date.now()); try{ await app2.auth().setPersistence("none"); return await f(app2.auth(), app2.firestore()); }finally{ try{ await app2.auth().signOut(); }catch(e){} app2.delete().catch(()=>{}); } };
  B.numFree = async (tel, ph) => { try{ if(await ver0(tel)>=0) return false; const s = await fs.doc("who/"+tel).get(); return !s.exists || (s.data().ph===ph && s.data().wid==="own"); }catch(e){ err(e); } };
  B.setNum = async (ph, tel, pw, name, old) => { await B.setPw(ph, pw, name, async f => { if(old && old!==tel) await f.doc("who/"+old).delete(); if(tel!==ph) await f.doc("who/"+tel).set({ph, wid:"own"}); }); await fs.doc("clubs/"+ph).set({tel:tel===ph?"":tel}, {merge:true}).catch(err); };
  B.setPw = async (ph, pw, name, more) => { try{ await aside(async (a, f) => {
      let v = await ver0(ph);
      if(v<0){ try{ await a.createUserWithEmailAndPassword(omail(ph,0), pw); }catch(e){ if(!/already-in-use/.test(e.code||"")) throw e; await a.signInWithEmailAndPassword(omail(ph,0), pw); } await f.doc("vers/"+ph).set({v:0}); }
      else for(let k=0;;k++){ v++; let ok = true; try{ await a.createUserWithEmailAndPassword(omail(ph,v), pw); }catch(e){ if(!/already-in-use/.test(e.code||"") || k>20) throw e; ok = false; } await fs.doc("vers/"+ph).set({v}); if(ok) break; }
      const c = await fs.doc("clubs/"+ph).get(); if(!c.exists) await f.doc("clubs/"+ph).set({phone:ph, name:name||"", at:firebase.firestore.FieldValue.serverTimestamp(), on:false});
      if(more) await more(f);
    }); }catch(e){ err(e); } };
  /* free: бўш ёки ҳали очилмаган рақам */
  B.mgrFree = async tel => { try{ const s = await fs.doc("who/"+tel).get(); if(s.exists) return false; if(await ver0(tel)<0) return true; const c = await fs.doc("clubs/"+tel).get(); return !c.exists || !!c.data().to || (c.data().on!==true && !c.data().kind); }catch(e){ err(e); } };
  B.split = async (tel, pw, name, old) => { await B.setPw(tel, pw, name); try{ const oc = await fs.doc("clubs/"+ADMIN).get().catch(()=>null); await fs.doc("clubs/"+tel).set({on:true, stop:null, to:ADMIN, name:name||"", notb:!!(oc && oc.exists && oc.data().notb)}, {merge:true}); B.mgrNum = tel; await fs.doc("bil/"+ADMIN+"/pub/stop").delete(); await fs.doc("clubs/"+ADMIN).set({mgr:tel}, {merge:true}); if(old && old!==tel) await fs.doc("clubs/"+old).set({on:false}, {merge:true}); }catch(e){ err(e); } };
  B.unsplit = async old => { try{ await fs.doc("clubs/"+ADMIN).set({mgr:""}, {merge:true}); B.mgrNum = ""; await fs.doc("bil/"+ADMIN+"/pub/stop").delete(); if(old) await fs.doc("clubs/"+old).set({on:false}, {merge:true}); }catch(e){ err(e); } };
  /* Ном ҳамма жойда алмашади: рўйхат, ичи, мижознинг QR менюси. Логотип ҳарфлари ва жой номи эски номдан олинган бўлса, улар ҳам */
  B.rename = async (ph, name) => { try{
    const p = "bil/"+ph+"/", [c, m, h] = await Promise.all([fs.doc(p+"pub/club").get(), fs.doc(p+"pub/menu").get(), fs.collection(p+"halls").get()]);
    const x = c.exists ? c.data() : {}, k = await fs.doc("clubs/"+ph).get(), old = x.name || (k.exists && k.data().name) || "", b = fs.batch();
    b.set(fs.doc(p+"pub/club"), {name, ...(x.ini && x.ini===old.slice(0,2).toUpperCase() ? {ini:name.slice(0,2).toUpperCase()} : {})}, {merge:true});
    b.set(fs.doc("clubs/"+ph), {name}, {merge:true});
    if(m.exists) b.set(fs.doc(p+"pub/menu"), {name}, {merge:true});
    h.docs.forEach(q => { if(old && q.data().name===old) b.set(fs.doc(p+"halls/"+q.id), {name}, {merge:true}); });
    await b.commit(); }catch(e){ err(e); } };
  B.setPin = pin => fs.doc("clubs/"+ADMIN).set({pin}, {merge:true}).catch(err);
  B.daysOf = async (ph, m) => { const R = await fs.collection("bil/"+ph+"/rec").get(), L = await Promise.all(R.docs.map(d => fs.collection("bil/"+ph+"/rec/"+d.id+"/d").where("m", ">=", m).get())); const D = L.flatMap(q => q.docs.map(d => d.data())); return {g:Object.assign({}, ...D.map(d => d.g||{})), s:Object.assign({}, ...D.map(d => d.s||{}))}; };
  B.setRent = (ph, o) => { const x = {...o, ...("until" in o ? {until:o.until?firebase.firestore.Timestamp.fromMillis(o.until):null} : {})}; return o.on===true ? B.openClub(ph, x) : fs.doc("clubs/"+ph).set(x, {merge:true}).catch(err); };
  B.tms = v => tms(v);
  B.clubs = (n,e) => fs.collection("clubs").onSnapshot(META, n, e);
  B.setClub = (ph, on) => on ? B.openClub(ph, {}) : fs.doc("clubs/"+ph).set({on}, {merge:true}).catch(err);
  /* Ишчи рақам ва парол билан киради */
  B.signWorker = async (ph, pw) => {
    let w, p; try{ const s = await fs.doc("who/"+ph).get(); w = s.exists ? s.data() : null; if(!w) return false; const x = await fs.doc("bil/"+w.ph+"/pub/"+w.wid).get(); p = x.exists ? x.data() : null; }catch(e){ if(/permission-denied/.test(e.code||"")) return false; throw {code:"unavailable"}; }
    if(!p) return false;
    const a = firebase.initializeApp(window.FIREBASE_CONFIG, "bilw");
    try{ await a.auth().signInWithEmailAndPassword(mail(w.ph,w.wid,p.n), pass(w.wid,pw)); LS.set(KEY, {ph:w.ph, wid:w.wid, p:1}); return true; }catch(e){ await a.delete().catch(()=>{}); authErr(e); return false; }
  };
  /* Рақам банд эмаслиги: "" бўш, "old" қоидалар эски, "busy" бошқа жойники */
  B.telFree = async (tel, wid) => { try{ const s = await fs.doc("who/"+tel).get(); return s.exists && (s.data().ph!==B.ph || s.data().wid!==wid) ? "busy" : ""; }catch(e){ return /permission-denied/.test(e.code||"") ? "old" : "net"; } };
  B.setTel = async (tel, wid, old) => { if(old && old!==tel) await fs.doc("who/"+old).delete().catch(()=>{}); if(tel) await fs.doc("who/"+tel).set({ph:B.ph, wid}).catch(err); };
  /* Штраф қулфи қоидаларда ҳам борми (ver/4) */
  B.softLock = async () => { try{ await fs.doc("ver/4").get(); return false; }catch(e){ return /permission-denied/.test(e.code||""); } };
  B.oldRules = async () => { try{ await fs.doc("who/0").get(); await fs.doc("bil/0/norm/0").get(); await fs.doc("ver/3").get(); return false; }catch(e){ return /permission-denied/.test(e.code||""); } };
  B.asks = (n,e) => fs.collection(base()+"ask").onSnapshot(META, n, e);
  /* Ишчи код билан киради */
  B.login = async code => {
    try{ const r = await auth.signInWithEmailAndPassword(mail(B.ph,B.wid,B.info.n), pass(B.wid,code)); B.uid = r.user.uid; B.mode = "worker"; return true; }
    catch(e){ const c = String(e.code||""); if(/network/.test(c)) throw {code:"unavailable"}; if(/too-many/.test(c)) throw {many:true}; return false; }
  };
  /* Сотилган дона сони: қолдиқ шундан чиқади. live/stock ни ишчи ҳам ёза олади, маҳсулотнинг ўзини фақат админ */
  /* Бир нечта ёзув битта пакетда: ё ҳаммаси тушади, ё ҳеч бири */
  B.pack = (L, M) => { const b = fs.batch(); for(const [p, o, m] of L) m ? b.set(fs.doc(base()+p), o, {merge:true}) : b.set(fs.doc(base()+p), o);
    if(M && Object.keys(M).length) b.set(fs.doc(base()+"live/stock"), {s:Object.fromEntries(Object.entries(M).map(([k,n])=>[k, firebase.firestore.FieldValue.increment(n)]))}, {merge:true}); return b.commit().catch(err); };
  B.sold = M => fs.doc(base()+"live/stock").set({s:Object.fromEntries(Object.entries(M).map(([k,n])=>[k, firebase.firestore.FieldValue.increment(n)]))}, {merge:true}).catch(()=>{});
  B.club = (n,e) => fs.doc(base()+"pub/club").onSnapshot(META, n, e);
  B.logout = async () => { SV.set(""); try{ await auth.signOut(); }catch(e){} };
  B.forget = () => LS.set(KEY, null);
  B.link = wid => location.origin + location.pathname + `#i=${B.ph}.${wid}`;
  /* Админ ишчига код беради: алоҳида Firebase кириши очилади, эскиси ёпилади */
  B.saveWorker = async (wid, data, code, old) => {
    let uid = old && old.uid, n = old && old.n || 0;
    if(code){
      const app2 = firebase.initializeApp(window.FIREBASE_CONFIG, "bilnew"+Date.now());
      try{ await app2.auth().setPersistence("none");
        for(let k=0;;k++){ n++; try{ uid = (await app2.auth().createUserWithEmailAndPassword(mail(B.ph,wid,n), pass(wid,code))).user.uid; break; }catch(e){ if(!/already-in-use/.test(e.code||"") || k>8) throw e; } }
        await app2.auth().signOut();
      }catch(e){ err(e); }finally{ app2.delete().catch(()=>{}); }
    }
    const b = fs.batch();
    if(code && old && old.uid && old.uid!==uid) b.delete(fs.doc(base()+"members/"+old.uid));
    if(uid) b.set(fs.doc(base()+"members/"+uid), {wid});
    b.set(fs.doc(base()+"pub/"+wid), {n, name:data.name});
    b.set(fs.doc(base()+"staff/"+wid), {...data, uid:uid||"", n}, {merge:true});
    try{ await b.commit(); }catch(e){ err(e); }
  };
  B.fire = async (wid, old) => { const b = fs.batch(); if(old.uid) b.delete(fs.doc(base()+"members/"+old.uid)); b.delete(fs.doc(base()+"pub/"+wid)); b.set(fs.doc(base()+"staff/"+wid), {off:Date.now()}, {merge:true}); if(old.tel) fs.doc("who/"+old.tel).delete().catch(()=>{}); try{ await b.commit(); }catch(e){ err(e); } };

  const q = r => ({ where:(f,o,v)=>q(r.where(f,o,v)), onSnapshot:(n,e)=>r.onSnapshot(META, n, x=>{ try{ err(x); }catch(y){ e && e(y); } }) });
  B.db = {
    collection(p){
      /* Ишчи ходимлар рўйхатини эмас, фақат ўзини кўради */
      if(p==="staff" && B.mode==="worker") return { onSnapshot:(n,e)=>fs.doc(base()+"staff/"+B.wid).onSnapshot(META, s=>n({docs:s.exists?[s]:[], size:s.exists?1:0, metadata:s.metadata}), x=>{ try{ err(x); }catch(y){ e && e(y); } }) };
      return q(fs.collection(base()+p));
    },
    doc(p){ const r = fs.doc(base()+p); return { get:()=>r.get().catch(err), snap:()=>({ onSnapshot:(n,e)=>r.onSnapshot(META, n, x=>{ try{ err(x); }catch(y){ e && e(y); } }) }), set:d=>r.set(d).catch(err), merge:d=>r.set(d,{merge:true}).catch(err), update:d=>r.set(d,{merge:true}).catch(err), delete:()=>r.delete().catch(err) }; }
  };
  /* Расмлар базада кичрайтирилган ҳолда туради (Storage пулли тариф талаб қилади) */
  const PIC = {};
  B.upload = async blob => { const url = await new Promise((y,n)=>{ const f = new FileReader(); f.onload=()=>y(f.result); f.onerror=n; f.readAsDataURL(blob); });
    if(url.length>900000) throw {code:"too_large"};
    const r = fs.collection(base()+"pics").doc(); await r.set({by:B.uid, at:Date.now(), d:url}).catch(err); PIC[r.id] = url; return {id:r.id}; };
  const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  B.pic = id => { if(!/^[A-Za-z0-9]{4,40}$/.test(id)) return BLANK; if(typeof PIC[id]==="string") return PIC[id];
    if(!PIC[id]) PIC[id] = fs.doc(base()+"pics/"+id).get().then(s=>{ const d = s.exists && String(s.data().d); if(d && d.startsWith("data:image/jpeg;base64,")){ PIC[id] = d; document.querySelectorAll('img[src$="#'+id+'"]').forEach(e=>{ e.src = d; }); } else PIC[id] = BLANK; }).catch(()=>{ delete PIC[id]; });
    return BLANK+"#"+id; };
  /* Таом расми: bil/{рақам}/pub/f_{таом}. Мижоз ҳам QR менюда шуни кўради. v расм алмашганини билдиради */
  const DP = {};
  B.dish = (id, v) => { if(!/^[\w-]{1,60}$/.test(id)) return BLANK; const k = "f_"+id+"_"+(+v||0); if(typeof DP[k]==="string") return DP[k];
    if(!DP[k]) DP[k] = fs.doc(base()+"pub/f_"+id).get().then(s=>{ const x = s.exists ? String(s.data().d) : ""; DP[k] = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x) ? x : BLANK; if(DP[k]!==BLANK) document.querySelectorAll('img[src$="#'+k+'"]').forEach(e=>{ e.src = DP[k]; }); }).catch(()=>{ delete DP[k]; });
    return BLANK+"#"+k; };
  B.setDish = async (id, v, url) => { await fs.doc(base()+"pub/f_"+id).set({d:url, v}).catch(err); DP["f_"+id+"_"+v] = url; };
  B.delDish = id => fs.doc(base()+"pub/f_"+id).delete().catch(()=>{});

  /* Янги версия чиқса, саҳифа ўзи янгиланади */
  /* Ўзи янгиланиш: очиқ саҳифанинг рақами сайтдаги version.json билан солиштирилади */
  const mine = document.querySelector("meta[name=build]")?.content, SS = k => { try{ return sessionStorage.getItem(k); }catch(e){ return null; } };
  const busy = () => document.querySelector("dialog[open]") || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||"");
  let next = "";
  const swap = () => { if(!next || busy()) return; const [v,at] = (SS("bil_try")||"").split("|"); if(v===next && Date.now()-at<6e4) return;
    try{ sessionStorage.setItem("bil_try", next+"|"+Date.now()); }catch(e){ return; } fresh(next); };
  /* Экран нусхадан очилади, шунинг учун аввал янги нусха (sw.js) жойлашади, кейин саҳифа қайта очилади */
  const fresh = async v => { try{ const c = navigator.serviceWorker, g = c && await c.getRegistration(); if(g && c.controller){ await g.update(); for(let k=0;k<100;k++){ if(!g.installing && !g.waiting && await caches.has("bh-bilyard-v"+v)) break; await new Promise(r => setTimeout(r, 250)); } } }catch(e){} if(busy()){ next = v; try{ sessionStorage.removeItem("bil_try"); }catch(e){} return; } location.reload(); };
  const look = async () => { if(document.hidden) return; try{ const r = await fetch("version.json?_u="+Date.now(), {cache:"no-store"}); if(!r.ok) return; const sd = Date.parse(r.headers.get("date")||""); if(sd){ const n=Date.now(), x=n-sd, y=x-(+r.headers.get("age")||0)*1e3; B.skew = Math.round((Math.abs(x)<Math.abs(y)?x:y)/6e4); } const v = String((await r.json()).v||""); next = v && mine && v!==mine ? v : ""; swap(); }catch(e){} };
  setInterval(swap, 1000);
  look(); setInterval(look, 15000); document.addEventListener("visibilitychange", ()=>{ if(!document.hidden) look(); }); addEventListener("online", look);
  return B;
})();
