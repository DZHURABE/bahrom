const V = "261231153500", C = "bh-bilyard-v"+V, L = "bhlib-1";
const LIB = ["lib/firebase-app-compat.js","lib/firebase-auth-compat.js","lib/firebase-firestore-compat.js","lib/fonts.css","lib/vatan2.jpg","lib/vatan-qish.jpg",...["golos","unbounded"].flatMap(f=>["cyrillic","cyrillic-ext","latin"].map(x=>"lib/"+f+"-"+x+".woff2"))];
const APP = ["db.js","config.js","manifest.json","icon-192.png","icon-512.png"];
/* Саҳифа ва кутубхоналар телефонда сақланади: дастур интернетни кутмай очилади. Янги версия чиқса, sw.js янгиланади ва янги нусха тўлиқ тушгандан кейингина алмашади */
const take = async (c, u) => { const r = await fetch(u+"?v="+V, {cache:"reload"}); if(!r.ok || (u==="db.js" && !(await r.clone().text()).includes("build "+V))) throw u; await c.put(u, r); };
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(C), r = await fetch("./", {cache:"reload"}), t = await r.clone().text(); if(!r.ok || !t.includes('content="'+V+'"')) throw "old";
  await c.put("./", r); await Promise.all(APP.map(u => take(c, u)));
  const l = await caches.open(L); await Promise.all(LIB.map(async u => { if(!await l.match(u)) await take(l, u); }));
  await self.skipWaiting(); })()));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^bh(-bilyard|lib)/.test(k) && k !== C && k !== L).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const net = q => fetch(q.url, {cache:"no-cache"}).then(r => { if(r.ok){ const cp = r.clone(); caches.open(C).then(c => c.put(q, cp)); } return r; }).catch(() => caches.match(q, {ignoreSearch:true}).then(m => m || (q.mode==="navigate" ? caches.match("./") : Response.error())));
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url), root = new URL("./", self.location).pathname, p = u.pathname.slice(root.length), v = u.searchParams.get("v");
  if(q.method !== "GET" || u.origin !== location.origin || u.searchParams.has("_u") || p.endsWith(".apk")) return;
  const home = q.mode==="navigate" && (p==="" || p==="index.html");
  if(home || LIB.includes(p) || (APP.includes(p) && (!v || v===V))) e.respondWith(caches.open(LIB.includes(p) ? L : C).then(c => c.match(home ? "./" : p, {ignoreSearch:true})).then(m => m || net(q)));
  else e.respondWith(net(q));
});
