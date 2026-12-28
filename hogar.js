/* Lógica de «Hogar» para saber qué se deben Pablo y Pau. Archivo generado desde Hogar: no editar a mano. */
window.HogarLogica = function (datos, hoy) {
"use strict";
var S = datos, TODAY = hoy;
var MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
var MES3 = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
var DIAS = ["dom","lun","mar","mié","jue","vie","sáb"];
var NAME = { cf: "Cuenta familiar", pablo: "Pablo", pau: "Pau" };
var SUBS = { arriendo: "Arriendo", ggcc: "Gastos comunes", luz: "Luz", gas: "Gas", internet: "Internet", streaming: "Streaming", otro: "Otra cuenta" };
var COMP_T = { salida: "Salida", extra: "Compra compartida" };
var OTROS_T = { evento: "Evento", casa: "Casa", otro: "Otro" };
var CARMEN_T = { visita: "Visita", cotiz: "Cotizaciones" };
var RUBROS = { comida: "Comida", supermercado: "Supermercado", alojamiento: "Alojamiento", transporte: "Transporte", paseos: "Paseos", otro: "Otro" };
function pad(n){ return (n < 10 ? "0" : "") + n; }
function iso(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function parse(s){ var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); }
function addDays(s, n){ var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
function mk(s){ return s.slice(0, 7); }
function addMonths(m, n){ var p = m.split("-"); var d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
function daysIn(m){ var p = m.split("-"); return new Date(+p[0], +p[1], 0).getDate(); }
function weekStart(s){ var d = parse(s); var wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return iso(d); }
function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
function monthName(m){ return MESES[+m.slice(5, 7) - 1]; }
function dShort(s){ var d = parse(s); return d.getDate() + " " + MES3[d.getMonth()]; }
function dDay(s){ var d = parse(s); return DIAS[d.getDay()] + " " + d.getDate() + " " + MES3[d.getMonth()]; }
function fmt(n){ var r = Math.round(n || 0); var s = Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."); return (r < 0 ? "−" : "") + "$" + s; }
function uid(){ return Math.random().toString(36).slice(2, 10); }
function sum(a, f){ var t = 0; for (var i = 0; i < a.length; i++) t += f ? f(a[i]) : a[i]; return t; }
function corteDe(m){ var o = S.config.cortes && S.config.cortes[m]; return o && o.slice(0, 7) === m ? o : m + "-" + pad(Math.min(S.config.corte, daysIn(m))); }
function dankoEnd(s){ var m = s.slice(0, 7), c = corteDe(m); return s <= c ? c : corteDe(addMonths(m, 1)); }
function dankoStart(end){ return addDays(corteDe(addMonths(end.slice(0, 7), -1)), 1); }
function recById(id){ for (var i = 0; i < S.config.rec.length; i++) if (S.config.rec[i].id === id) return S.config.rec[i]; return null; }
function recAmount(id, date){ var r = recById(id); if (!r) return 0; var v = 0; r.hist.slice().sort(function(a, b){ return a.desde < b.desde ? -1 : 1; }).forEach(function(h){ if (h.desde <= date) v = h.monto; }); return v; }
function aporte(m){ var d = m + "-01", a = { pablo: 0, pau: 0 }; S.config.aportes.slice().sort(function(x, y){ return x.desde < y.desde ? -1 : 1; }).forEach(function(x){ if (x.desde <= d) a = x; }); return { pablo: a.pablo, pau: a.pau, total: a.pablo + a.pau }; }
function movsIn(from, to, cat){ return S.movs.filter(function(x){ return x.fecha >= from && x.fecha <= to && (!cat || x.cat === cat); }); }
function liqById(id){ for (var i = 0; i < S.liqs.length; i++) if (S.liqs[i].id === id) return S.liqs[i]; return null; }
function enLiq(x, liq){ return !!x.liqId || !!(liq && liq.movIds && liq.movIds.indexOf(x.id) >= 0); }
function liqFind(tipo, clave){ for (var i = 0; i < S.liqs.length; i++) if (S.liqs[i].tipo === tipo && S.liqs[i].clave === clave) return S.liqs[i]; return null; }
function byId(id){ for (var i = 0; i < S.movs.length; i++) if (S.movs[i].id === id) return S.movs[i]; return null; }
function movTitle(x){
  if (x.cat === "hogar") return SUBS[x.sub] || "Cuenta del hogar";
  if (x.cat === "comp") return x.nota || COMP_T[x.tipo] || "Compartido";
  if (x.cat === "otros") return x.nota || (esViaje(x) ? RUBROS[rubroDe(x)] : OTROS_T[x.tipo]) || "Otros";
  if (x.cat === "carmen") return CARMEN_T[x.tipo] ? (x.tipo === "visita" ? "Carmen: visita" : "Carmen: cotizaciones") : "Carmen";
  if (x.cat === "danko") return x.nota || "Danko";
  return x.nota || (CATS[x.cat] ? CATS[x.cat].n : "Gasto");
}
function hogarCalc(m){
  var liq = liqFind("hogar", m);
  var items = S.movs.filter(function(x){ return x.cat === "hogar" && mk(x.fecha) === m && x.paga !== "cf" && correOf(x) === "ambos" && (liq ? liq.movIds.indexOf(x.id) >= 0 : !x.liqId); });
  var pPablo = sum(items.filter(function(x){ return x.paga === "pablo"; }), function(x){ return x.monto; });
  var pPau = sum(items.filter(function(x){ return x.paga === "pau"; }), function(x){ return x.monto; });
  var ap = aporte(m), nA = ap.pablo - pPablo, nB = ap.pau - pPau;
  var r = { pauAPablo: 0, pabloAPau: 0, pauACF: 0, pabloACF: 0 };
  if (nA < 0) { r.pauAPablo = -nA; r.pauACF = nB + nA; }
  else if (nB < 0) { r.pabloAPau = -nB; r.pabloACF = nA + nB; }
  else { r.pabloACF = nA; r.pauACF = nB; }
  var have = {};
  S.movs.forEach(function(x){ if (x.cat === "hogar" && mk(x.fecha) === m) have[x.sub] = true; });
  return { m: m, liq: liq, items: items, pPablo: pPablo, pPau: pPau, ap: ap, r: liq ? liq.montos : r, have: have, listo: !!have.arriendo };
}
function correOf(x){ var p = x.partes; if (!p) return "ambos"; if (!p.pau && p.pablo > 0) return "pablo"; if (!p.pablo && p.pau > 0) return "pau"; return "ambos"; }
function parte(x, who){ return x.partes ? (x.partes[who] || 0) : x.monto / 2; }
function debe(x){ return x.paga === "pablo" ? parte(x, "pau") : x.paga === "pau" ? -parte(x, "pablo") : 0; }
function reembFrom(x){ var c = correOf(x); return c === "ambos" ? "cf" : c; }
function reembItems(){
  return S.movs.filter(function(x){ return (x.cat === "super" || x.cat === "feria" || x.cat === "hogar") && x.paga !== "cf" && !x.liqId && reembFrom(x) !== x.paga && (x.cat !== "hogar" || reembFrom(x) !== "cf" || liqFind("hogar", mk(x.fecha))); });
}
function reembMontos(re){
  var m = { cfAPablo: 0, cfAPau: 0, pauAPablo: 0, pabloAPau: 0 };
  re.forEach(function(x){ var f = reembFrom(x); if (f === "cf") m[x.paga === "pablo" ? "cfAPablo" : "cfAPau"] += x.monto; else if (f === "pau") m.pauAPablo += x.monto; else m.pabloAPau += x.monto; });
  var n = m.pauAPablo - m.pabloAPau; m.pauAPablo = Math.max(0, n); m.pabloAPau = Math.max(0, -n);
  Object.keys(m).forEach(function(k){ if (!m[k]) delete m[k]; });
  return m;
}
function reembTxt(m){
  var p = [];
  if (m.cfAPablo) p.push(fmt(m.cfAPablo) + " a Pablo");
  if (m.cfAPau) p.push(fmt(m.cfAPau) + " a Pau");
  if (m.pauAPablo) p.push("Pau a Pablo " + fmt(m.pauAPablo));
  if (m.pabloAPau) p.push("Pablo a Pau " + fmt(m.pabloAPau));
  return p.join(" · ");
}
function carmenCalc(m){
  var liq = liqFind("carmen", m);
  var all = S.movs.filter(function(x){ return x.cat === "carmen" && mk(x.fecha) === m; });
  var items = all.filter(function(x){ return !enLiq(x, liq); });
  var pPablo = sum(items.filter(function(x){ return x.paga === "pablo"; }), function(x){ return x.monto; });
  var pPau = sum(items.filter(function(x){ return x.paga === "pau"; }), function(x){ return x.monto; });
  return { m: m, liq: liq, all: all, items: items, total: sum(all, function(x){ return x.monto; }), pPablo: pPablo, pPau: pPau, r: sum(items, debe), visitas: items.filter(function(x){ return x.tipo === "visita"; }).length };
}
function dankoCalc(end){
  var st = dankoStart(end);
  var liq = liqFind("danko", end);
  var items = movsIn(st, end, "danko").filter(function(x){ return !enLiq(x, liq); });
  var cact = recAmount("cactus", end);
  var cactusHist = recById("cactus");
  var desde = cactusHist && cactusHist.hist.length ? cactusHist.hist.slice().sort(function(a, b){ return a.desde < b.desde ? -1 : 1; })[0].desde : "9999";
  var virt = null;
  var pagado = movsIn(st, end, "danko").some(function(x){ return x.tipo === "seguro" || /cactus/i.test(x.nota || ""); });
  if (cact > 0 && st >= desde && !pagado && TODAY >= addDays(end, -6)) { virt = { id: "v-" + end, fecha: addDays(end, -6), cat: "danko", monto: cact, paga: recById("cactus").paga, nota: "Seguro Cactus (automático)", tipo: "seguro", virtual: true }; if (!(liq && liq.fecha >= addDays(end, -6))) items.push(virt); }
  items.sort(function(a, b){ return a.fecha < b.fecha ? 1 : -1; });
  var pPablo = sum(items.filter(function(x){ return x.paga === "pablo"; }), function(x){ return x.monto; });
  var pPau = sum(items.filter(function(x){ return x.paga === "pau"; }), function(x){ return x.monto; });
  var real = items.filter(function(x){ return !x.virtual; }).length;
  var done = end <= S.config.dankoLiqHasta || (!!liq && !real && !(virt && items.indexOf(virt) >= 0));
  return { end: end, st: st, liq: liq, done: done, virts: virt ? [virt] : [], items: items, total: sum(items, function(x){ return x.monto; }), pPablo: pPablo, pPau: pPau, r: sum(items, debe), enCurso: TODAY >= st && TODAY <= end };
}
function otrosCalc(){
  var items = S.movs.filter(function(x){ return x.cat === "otros" && !esViaje(x) && x.paga !== "cf" && !x.liqId; }).sort(function(a, b){ return a.fecha < b.fecha ? -1 : 1; });
  return { items: items, r: sum(items, debe), total: sum(items, function(x){ return x.monto; }) };
}
function semanaCalc(ws){
  var we = addDays(ws, 6), liq = liqFind("semana", ws);
  var all = movsIn(ws, we, "comp");
  var items = all.filter(function(x){ return x.paga !== "cf" && !enLiq(x, liq); });
  var hechos = all.filter(function(x){ return x.paga !== "cf" && enLiq(x, liq); });
  var debePau = sum(items.filter(function(x){ return x.paga === "pablo"; }), function(x){ return x.partes ? x.partes.pau : x.monto / 2; });
  var debePablo = sum(items.filter(function(x){ return x.paga === "pau"; }), function(x){ return x.partes ? x.partes.pablo : x.monto / 2; });
  return { ws: ws, we: we, liq: liq, all: all, items: items, hechos: hechos, hecho: sum(hechos, function(x){ return Math.abs(debe(x)); }), debePau: debePau, debePablo: debePablo, r: debePau - debePablo };
}
function dirText(r){ return r > 0 ? "Pau le transfiere a Pablo" : r < 0 ? "Pablo le transfiere a Pau" : "Quedan a mano"; }
function dirShort(r){ return r > 0 ? "Pau a Pablo" : r < 0 ? "Pablo a Pau" : "a mano"; }
function carmenLista(c){
  var v = sum(c.all.filter(function(x){ return x.tipo === "visita"; }), function(x){ return Math.max(1, Math.round(x.monto / (recAmount("visita", x.fecha) || 30000))); });
  return v >= 2 && c.all.some(function(x){ return x.tipo === "cotiz"; });
}
function porCobrar(g){
  var p = pendientes().filter(function(x){ return pendGroup(x.k) === g; });
  var due = p.filter(function(x){ return !x.abierto; }), nums = due.filter(function(x){ return typeof x.r === "number"; });
  return { all: p, due: due, cur: p.filter(function(x){ return x.abierto; }), main: nums.length ? nums[nums.length - 1] : null, olds: nums.slice(0, -1), net: sum(nums, function(x){ return Math.round(x.r); }) };
}
function habil(d){ var w = parse(d).getDay(); return w > 0 && w < 6 && ["12-31", "10-31", "01-01", "05-01"].indexOf(d.slice(5)) < 0; }
function cierreMes(m){ var d = m + "-" + pad(daysIn(m)), n = habil(d) ? 1 : 0; while (n < 3) { d = addDays(d, -1); if (habil(d)) n++; } return { desde: d, hasta: addMonths(m, 1) + "-05" }; }
function cierreTxt(m){ var c = cierreMes(m); return "del " + dShort(c.desde) + " al " + dShort(c.hasta); }
function enCierre(){ var m = mk(TODAY); return TODAY >= cierreMes(m).desde || TODAY <= m + "-05"; }
function pendientes(){
  var out = [], cur = mk(TODAY);
  for (var m = "2026-10"; m <= cur; m = addMonths(m, 1)) {
    var h = hogarCalc(m);
    if (!h.liq) {
      if (h.listo) out.push({ k: "hogar-" + m, t: "Hogar · " + monthName(m), d: (h.have.ggcc ? "del 2 al 5 de " : "faltan gastos comunes · del 2 al 5 de ") + monthName(m), r: h.r.pauAPablo - h.r.pabloAPau, sort: m + "-05", old: m < cur });
      else if (m === cur) out.push({ k: "hogar-" + m, t: "Hogar · " + monthName(m), d: "anota el arriendo y los gastos comunes", r: null, sort: m + "-05" });
    }
    var c = carmenCalc(m);
    if (c.items.length) out.push({ k: "carmen-" + m, t: "Carmen · " + monthName(m), d: c.visitas + (c.visitas === 1 ? " visita" : " visitas") + (c.items.some(function(x){ return x.tipo === "cotiz"; }) ? " y cotizaciones" : ""), r: c.r, sort: m + "-28", old: m < cur, abierto: m === cur && +TODAY.slice(8, 10) < 25 && !carmenLista(c) });
  }
  if (liqFind("hogar", cur)) {
    var nm = addMonths(cur, 1), hn = hogarCalc(nm);
    if (!hn.liq && hn.listo) out.push({ k: "hogar-" + nm, t: "Hogar · " + monthName(nm), d: hn.listo ? (hn.have.ggcc ? "del 2 al 5 de " : "faltan gastos comunes · del 2 al 5 de ") + monthName(nm) : "del 2 al 5 de " + monthName(nm) + " · anota arriendo y gastos comunes", r: hn.listo ? hn.r.pauAPablo - hn.r.pabloAPau : null, sort: nm + "-05" });
  }
  var re = reembItems();
  if (re.length) {
    out.push({ k: "reemb", t: "Devoluciones", d: re.length + (re.length === 1 ? " gasto" : " gastos") + " con plata propia", r: null, txt: reembTxt(reembMontos(re)), sort: TODAY });
  }
  var cs = weekStart(TODAY);
  for (var w = weekStart("2026-10-01"); w <= cs; w = addDays(w, 7)) {
    var s = semanaCalc(w);
    if (s.items.length) out.push({ k: "semana-" + w, t: w === cs ? "Esta semana" : "Semana del " + dShort(w), d: (s.hechos.length ? "ya transfirieron " + fmt(s.hecho) + " · " : "") + (w === cs ? "puede ser antes del " + dDay(s.we) : "del " + dShort(w) + " al " + dShort(s.we)), r: s.r, sort: s.we, old: w < addDays(cs, -7), abierto: w === cs && TODAY < s.we });
  }
  var ce = dankoEnd(TODAY);
  for (var e = dankoEnd(addDays(S.config.dankoLiqHasta, 1)); e <= ce; e = dankoEnd(addDays(e, 1))) {
    var dk = dankoCalc(e);
    var vt = cierreMes(mk(e));
    if (!dk.done && dk.items.length) out.push({ k: "danko-" + e, t: "Danko · " + dShort(dk.st) + " al " + dShort(e), d: dk.enCurso ? "en curso · cierra el " + dShort(e) : "cerró el " + dShort(e) + " · se transfiere " + cierreTxt(mk(e)), r: dk.r, sort: e, danko: true, cur: dk.enCurso, abierto: dk.enCurso, espera: !dk.enCurso && TODAY < vt.desde, old: TODAY > vt.hasta });
  }
  var oc = otrosCalc();
  if (oc.items.length && Math.round(oc.r) !== 0) out.push({ k: "otros", t: "Otros", d: oc.items.length + (oc.items.length === 1 ? " gasto" : " gastos") + " · desde el " + dShort(oc.items[0].fecha) + (enCierre() ? "" : " · se transfiere a fin de mes"), r: oc.r, sort: TODAY, espera: !enCierre(), old: mk(oc.items[0].fecha) < cur });
  viajesTodos().forEach(function(v){
    var vc = viajeCalc(v.id); if (!vc.items.length || Math.round(vc.r) === 0) return;
    out.push({ k: v.id, t: "Viaje · " + v.nombre, d: vc.items.length + (vc.items.length === 1 ? " gasto" : " gastos") + (TODAY < v.hasta ? " · termina el " + dShort(v.hasta) : " · terminó el " + dShort(v.hasta)), r: vc.r, sort: v.hasta, old: TODAY > addDays(v.hasta, 14), abierto: TODAY < v.hasta });
  });
  out.sort(function(x, y){ return x.sort < y.sort ? -1 : 1; });
  return out;
}
function other(p){ return p === "pablo" ? "pau" : "pablo"; }
function pendGroup(k){ return k.indexOf("viaje-") === 0 ? "viaje" : k.indexOf("danko") === 0 ? "danko" : k.indexOf("semana") === 0 ? "finde" : k.indexOf("otros") === 0 ? "otros" : "hogar"; }
function montosUno(x, ctx){
  if (ctx === "reemb") return reembMontos([x]);
  var r = debe(x), m = {};
  if (r > 0) m.pauAPablo = Math.round(r); else if (r < 0) m.pabloAPau = Math.round(-r);
  return m;
}
function liqDo(k, silent){
  var v;
  if (k.indexOf("hogar-") === 0) { v = k.slice(6); var hc = hogarCalc(v); if (!hc.listo || hc.liq) return null; return addLiq("hogar", v, hc.items.map(function(x){ return x.id; }), hc.r, silent); }
  if (k === "reemb") { var re = reembItems(); if (!re.length) return null; return addLiq("reemb", TODAY, re.map(function(x){ return x.id; }), reembMontos(re), silent); }
  if (k.indexOf("semana-") === 0) { v = k.slice(7); var sm = semanaCalc(v); if (!sm.items.length) return null; return addLiq("semana", v, sm.items.map(function(x){ return x.id; }), { pauAPablo: Math.max(0, Math.round(sm.r)), pabloAPau: Math.max(0, -Math.round(sm.r)) }, silent); }
  if (k.indexOf("danko-") === 0) { v = k.slice(6); var dk = dankoCalc(v); if (dk.done) return null; return addLiq("danko", v, dk.items.filter(function(x){ return !x.virtual; }).map(function(x){ return x.id; }), { pauAPablo: Math.max(0, Math.round(dk.r)), pabloAPau: Math.max(0, -Math.round(dk.r)) }, silent); }
  if (k.indexOf("carmen-") === 0) { v = k.slice(7); var c = carmenCalc(v); if (!c.items.length) return null; return addLiq("carmen", v, c.items.map(function(x){ return x.id; }), { pauAPablo: Math.max(0, Math.round(c.r)), pabloAPau: Math.max(0, -Math.round(c.r)) }, silent); }
  if (k.indexOf("viaje-") === 0) { var vj = viajeCalc(k); if (!vj.items.length) return null; return addLiq("otros", k, vj.items.map(function(x){ return x.id; }), { pauAPablo: Math.max(0, Math.round(vj.r)), pabloAPau: Math.max(0, -Math.round(vj.r)) }, silent); }
  if (k === "otros") { var oc = otrosCalc(); if (!oc.items.length) return null; return addLiq("otros", TODAY, oc.items.map(function(x){ return x.id; }), { pauAPablo: Math.max(0, Math.round(oc.r)), pabloAPau: Math.max(0, -Math.round(oc.r)) }, silent); }
  return null;
}
function esViaje(x){ return !!x && x.cat === "otros" && /^viaje-/.test(x.tipo || ""); }
function viajeId(x){ return esViaje(x) ? x.tipo.split("/")[0] : ""; }
function rubroDe(x){ var r = esViaje(x) ? x.tipo.split("/")[1] : ""; return RUBROS[r] ? r : "otro"; }
function viajesTodos(){
  var L = (S.config.viajes || []).slice(), hay = {}, ex = {};
  L.forEach(function(v){ hay[v.id] = 1; });
  S.movs.forEach(function(x){ var id = viajeId(x); if (!id || hay[id]) return; var e = ex[id] = ex[id] || { id: id, nombre: cap(id.slice(6).replace(/-\d{4}-\d{2}(-\d+)?$/, "").replace(/-/g, " ")), desde: x.fecha, hasta: x.fecha }; if (x.fecha < e.desde) e.desde = x.fecha; if (x.fecha > e.hasta) e.hasta = x.fecha; });
  Object.keys(ex).forEach(function(k){ L.push(ex[k]); });
  return L.sort(function(a, b){ return a.desde < b.desde ? 1 : -1; });
}
function viajeById(id){ return viajesTodos().filter(function(v){ return v.id === id; })[0] || null; }
function viajeCalc(id){
  var all = S.movs.filter(function(x){ return viajeId(x) === id; }).sort(function(a, b){ return a.fecha < b.fecha ? -1 : 1; }), items = all.filter(function(x){ return x.paga !== "cf" && !x.liqId; });
  return { all: all, items: items, r: sum(items, debe), total: sum(all, function(x){ return x.monto; }) };
}
function liqDe(x){
  if (!x) return null; if (x.liqId && liqById(x.liqId)) return liqById(x.liqId);
  for (var i = 0; i < S.liqs.length; i++) if (S.liqs[i].movIds && S.liqs[i].movIds.indexOf(x.id) >= 0) return S.liqs[i];
  return null;
}
function sacarDeLiq(x, d){
  var l = liqDe(x); delete x.liqId; if (!l) return;
  l.movIds = l.movIds.filter(function(id){ return id !== x.id; });
  var quedan = l.movIds.map(byId).filter(Boolean);
  if (!quedan.length) { S.liqs = S.liqs.filter(function(y){ return y !== l; }); return; }
  if (l.tipo === "reemb") { l.montos = reembMontos(quedan); return; }
  var n = Math.round((l.montos.pauAPablo || 0) - (l.montos.pabloAPau || 0) - (d == null ? debe(x) : d));
  l.montos = { pauAPablo: Math.max(0, n), pabloAPau: Math.max(0, -n) };
}
function esDevol(x){ return x.paga !== "cf" && correOf(x) !== x.paga && (x.cat === "super" || x.cat === "feria" || (x.cat === "hogar" && (correOf(x) !== "ambos" || !!liqFind("hogar", mk(x.fecha))))); }
function dankoViejo(x){ return !!x && x.cat === "danko" && dankoEnd(x.fecha) <= S.config.dankoLiqHasta; }
function addLiq(tipo, clave, movIds, montos) {
  var l = { id: uid(), tipo: tipo, clave: clave, fecha: TODAY, movIds: movIds, montos: montos };
  S.liqs.push(l); movIds.forEach(function (id) { var x = byId(id); if (x) x.liqId = l.id; });
  return l;
}
return { S: S, pendientes: pendientes, porCobrar: porCobrar, grupo: pendGroup, debe: debe, parte: parte, corre: correOf, titulo: movTitle, byId: byId, liqById: liqById, liqDo: liqDo, addLiq: addLiq, aporte: aporte, reembMontos: reembMontos, reembItems: reembItems, dirText: dirText, dirShort: dirShort, dShort: dShort, uid: uid, dankoEnd: dankoEnd, montosUno: montosUno, esViaje: esViaje, viajeId: viajeId, rubroDe: rubroDe, viajesTodos: viajesTodos, viajeById: viajeById, liqDe: liqDe, sacarDeLiq: sacarDeLiq, dankoViejo: dankoViejo };
};
