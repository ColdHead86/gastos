/* Gastos · app instalable de Pablo. Lee y escribe en la planilla «Gastos» a través del puente de Apps Script.
   Funciona sin señal: los cambios quedan en el celular y se envían solos al volver. */
(function () {
"use strict";
var VERSION = "1.4.0";
var $ = function (id) { return document.getElementById(id); };
var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
var NF = new Intl.NumberFormat("es-CL");
var peso = function (v) { return (v < 0 ? "−$" : "$") + NF.format(Math.abs(Math.round(v))); };
var corto = function (v) { var a = Math.abs(v), s = v < 0 ? "−" : ""; return a >= 1e6 ? s + "$" + new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 }).format(a / 1e6) + " M" : a >= 1e3 ? s + "$" + NF.format(Math.round(a / 1e3)) + " mil" : peso(v); };
var pct = function (v) { return new Intl.NumberFormat("es-CL", { style: "percent", maximumFractionDigits: 0 }).format(v); };
var MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
var DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
var pad = function (n) { return (n < 10 ? "0" : "") + n; };
var iso = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
var hoy = function () { return iso(new Date()); };
var ayer = function () { var d = new Date(); d.setDate(d.getDate() - 1); return iso(d); };
var fdate = function (s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
var mesLab = function (m) { return MES[+m.slice(5) - 1].replace(/^./, function (c) { return c.toUpperCase(); }) + " " + m.slice(0, 4); };
var diasMes = function (m) { var p = m.split("-"); return new Date(+p[0], +p[1], 0).getDate(); };
var addMes = function (m, k) { var p = m.split("-"); var d = new Date(+p[0], +p[1] - 1 + k, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
var n0 = function (v) { var x = Number(v); return isFinite(x) ? x : 0; };
var num = function (s) { var v = parseInt(String(s || "").replace(/[^\d]/g, ""), 10); return isNaN(v) ? 0 : v; };
var numD = function (s) { var v = parseFloat(String(s || "").replace(/[^\d.,]/g, "").replace(",", ".")); return isNaN(v) ? 0 : v; };

/* ---------- almacenamiento local ---------- */
var K = { datos: "gastos.datos", cola: "gastos.cola", con: "gastos.con", pref: "gastos.pref" };
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { } }
function lsJson(k, def) { var t = lsGet(k); if (!t) return def; try { var v = JSON.parse(t); return v == null ? def : v; } catch (e) { return def; } }

/* ---------- catálogo inicial (hasta que llegue el de la planilla) ---------- */
var CATS0 = [["Alimentación","Supermercado","Variable","Necesidad","Comida",""],["Alimentación","Almuerzos y colaciones","Variable","Necesidad","Comida",""],["Alimentación","Café y panadería","Variable","Deseo","Comida",""],["Alimentación","Restaurantes y salidas","Variable","Deseo","Comida","Mitad con Pau"],["Alimentación","Delivery","Variable","Deseo","Comida","Mitad con Pau"],["Alimentación","Botillería","Variable","Deseo","Comida",""],["Transporte","Transporte público","Variable","Necesidad","Hogar",""],["Transporte","Apps de transporte","Variable","Necesidad","Hogar",""],["Transporte","Combustible","Variable","Necesidad","Hogar",""],["Transporte","Estacionamiento y peajes","Variable","Necesidad","Hogar",""],["Transporte","Bicicleta","Variable","Necesidad","Hogar",""],["Salud","Plan de salud","Fijo","Necesidad","Personal",""],["Salud","Consultas y exámenes","Variable","Necesidad","Personal",""],["Salud","Farmacia","Variable","Necesidad","Personal",""],["Salud","Dental y óptica","Variable","Necesidad","Personal",""],["Seguros","Seguro de vida y salud","Fijo","Necesidad","Hogar",""],["Seguros","Otros seguros","Fijo","Necesidad","Hogar",""],["Cuidado personal y deporte","Peluquería y cuidado personal","Variable","Necesidad","Personal",""],["Cuidado personal y deporte","Deporte y gimnasio","Fijo","Deseo","Gustos",""],["Cuidado personal y deporte","Masajes","Variable","Deseo","Personal",""],["Ocio y cultura","Streaming y suscripciones","Fijo","Deseo","Gustos",""],["Ocio y cultura","Conciertos","Variable","Deseo","Gustos",""],["Ocio y cultura","Cine y eventos","Variable","Deseo","Gustos",""],["Ocio y cultura","Boreal","Variable","Deseo","Gustos",""],["Ocio y cultura","Marihuana","Variable","Deseo","Gustos",""],["Ocio y cultura","Música e instrumentos","Variable","Deseo","Gustos",""],["Ocio y cultura","Libros y revistas","Variable","Deseo","Gustos",""],["Ocio y cultura","Hobbies","Variable","Deseo","Gustos",""],["Ropa y calzado","Ropa y calzado","Variable","Deseo","Personal",""],["Tecnología","Telefonía móvil","Fijo","Necesidad","Hogar",""],["Tecnología","Equipos y accesorios","Variable","Deseo","Personal",""],["Tecnología","Software y nube","Fijo","Deseo","Personal",""],["Viajes y vacaciones","Pasajes","Variable","Deseo","Viajes","Mitad con Pau"],["Viajes y vacaciones","Alojamiento","Variable","Deseo","Viajes","Mitad con Pau"],["Viajes y vacaciones","Comidas y actividades en viaje","Variable","Deseo","Viajes","Mitad con Pau"],["Regalos y vida social","Regalos","Variable","Deseo","Gustos",""],["Regalos y vida social","Celebraciones y eventos","Variable","Deseo","Gustos",""],["Regalos y vida social","Donaciones","Variable","Deseo","Gustos",""],["Educación y trabajo","Cursos y capacitación","Variable","Necesidad","Personal",""],["Educación y trabajo","Libros y material de trabajo","Variable","Necesidad","Personal",""],["Educación y trabajo","Herramientas de trabajo","Variable","Necesidad","Personal",""],["Trámites e impuestos","Trámites y notaría","Variable","Necesidad","Hogar",""],["Trámites e impuestos","Impuestos y multas","Variable","Necesidad","Hogar",""],["Casa y Danko","Casa y menaje","Variable","Necesidad","Hogar",""],["Casa y Danko","Mantención y reparaciones","Variable","Necesidad","Hogar","Mitad con Pau"],["Casa y Danko","Danko","Variable","Necesidad","Hogar","Mitad con Pau"],["Costos financieros","Intereses","Financiero","—","Hogar",""],["Costos financieros","Comisión de mantención y administración","Financiero","—","Hogar",""],["Costos financieros","Seguro de desgravamen y protección","Financiero","—","Hogar",""],["Costos financieros","Comisión por compras en el extranjero","Financiero","—","Hogar",""],["Costos financieros","Impuestos y timbres","Financiero","—","Hogar",""],["Costos financieros","Otras comisiones bancarias","Financiero","—","Hogar",""],["Sin detalle","Giros en efectivo","Variable","—","Por clasificar",""],["Sin detalle","Recargas Prex y billeteras","Variable","—","Por clasificar",""],["Sin detalle","Transferencias a personas","Variable","—","Por clasificar",""],["Sin clasificar","Sin clasificar","Variable","—","Por clasificar",""],["Aporte a Hogar","Arriendo","Transferencia","—","",""],["Aporte a Hogar","Gastos comunes","Transferencia","—","",""],["Aporte a Hogar","Cuentas del hogar","Transferencia","—","",""],["Aporte a Hogar","Servicio doméstico","Transferencia","—","",""],["Aporte a Hogar","Aporte a la cuenta familiar","Transferencia","—","",""],["Aporte a Hogar","Reintegros de Pau y cuenta familiar","Transferencia","—","",""],["Ahorro, inversión y deuda","Aportes a inversiones","Fuera de consumo","—","",""],["Ahorro, inversión y deuda","Dividendo del departamento de inversión","Fuera de consumo","—","",""],["Ahorro, inversión y deuda","Gastos del departamento de inversión","Fuera de consumo","—","",""],["Compras para terceros","Viajes de familiares","Fuera de consumo","—","",""],["Compras para terceros","Otras compras para terceros","Fuera de consumo","—","",""]];
var MED0 = [["Tarjeta de crédito nacional", "CLP"], ["Tarjeta de crédito internacional", "USD"], ["Cuenta corriente / débito", "CLP"], ["Transferencia", "CLP"], ["Efectivo", "CLP"], ["Mercado Pago", "CLP"], ["Cuenta Hogar", "CLP"]];
function catsPorDefecto() { return CATS0.map(function (c, i) { return { clave: c[0] + "|" + c[1], categoria: c[0], subcategoria: c[1], naturaleza: c[2], necesidad: c[3], presupuesto: "", estado: "Activa", orden: i + 1, bolsillo: c[4], reparto: c[5] }; }); }
function medPorDefecto() { return MED0.map(function (m, i) { return { medio: m[0], tipo: "", banco: "", moneda: m[1], conciliable: "", estado: "Activo", orden: i + 1 }; }); }

var TABLAS = ["gas", "ing", "ree", "cat", "rul", "med", "con", "par"];
var LLAVE = { gas: "id", ing: "id", ree: "id", cat: "clave", rul: "patron", med: "medio", con: "id", par: "clave" };
var S = lsJson(K.datos, null) || {};
TABLAS.forEach(function (t) { if (!Array.isArray(S[t])) S[t] = []; });
if (!S.cat.length) S.cat = catsPorDefecto();
if (!S.med.length) S.med = medPorDefecto();
var cola = lsJson(K.cola, []);
var conn = lsJson(K.con, null);
var pref = lsJson(K.pref, {});
var ultimaSync = S.ultimaSync || null, errSync = "", sincronizando = false, undo = null;

/* ---------- bolsillos ---------- */
var BOL = { com: "Comida", gus: "Gustos", per: "Personal", hog: "Hogar", via: "Viajes y eventos", pcl: "Por clasificar" };
var BKEY = { "Comida": "com", "Gustos": "gus", "Personal": "per", "Hogar": "hog", "Viajes": "via", "Por clasificar": "pcl" };
var NAV = ["com", "gus", "per", "hog"], ALL = ["com", "gus", "per", "hog", "via", "pcl"], FORMB = ["com", "gus", "per", "hog", "via"];
var FL = { com: "Comida", gus: "Gustos", per: "Personal", hog: "Hogar", via: "Viaje" };
var BCOL = function (k) { return "var(--" + k + ")"; };
var QUI = ["Pau", "Amigos", "Familia", "Compañeros", "Otros"];
var debe = function (q) { return q === "Amigos" || q === "Compañeros" || q === "Otros" ? " te deben " : " te debe "; };
var IC = { com: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 21V3c-2 1-3 4-3 7h3"/>', gus: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', per: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>', hog: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>', plus: '<path d="M12 5v14M5 12h14"/>' };
var svg = function (n, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; };

var ST = { impmsg: "", v: pref.vista && (BOL[pref.vista]) ? pref.vista : "com", mes: hoy().slice(0, 7), sub: "", ev: null, form: null };

/* ---------- datos normalizados ---------- */
var Rc = null, CIc = null;
function invalidar() { Rc = null; HEc = null; CIc = null; REPc = null; PENDc = null; }
function CI() { if (!CIc) { CIc = {}; S.cat.forEach(function (c) { CIc[c.categoria + "|" + c.subcategoria] = c; }); } return CIc; }
var SINCAT = { naturaleza: "Variable", necesidad: "", bolsillo: "Por clasificar", reparto: "" };
function info(g, s) { return CI()[g + "|" + s] || SINCAT; }
function rows() {
  if (Rc) return Rc;
  Rc = S.gas.map(function (g) {
    var x = info(g.categoria, g.subcategoria), t = n0(g.total_clp !== "" && g.total_clp != null ? g.total_clp : g.total);
    return { id: String(g.id), f: String(g.fecha).slice(0, 10), c: g.comercio || "", g: g.categoria, s: g.subcategoria, m: g.medio, t: t, mi: g.mi_parte === "" || g.mi_parte == null ? t : n0(g.mi_parte), pc: n0(g.por_cobrar), q: g.con_quien || "Solo yo", e: g.evento || "", n: g.nota || "", x: x, b: BKEY[x.bolsillo] || "", nat: x.naturaleza, raw: g };
  });
  return Rc;
}
function ingresos() { return S.ing.map(function (i) { return { id: String(i.id), f: String(i.fecha).slice(0, 10), fuente: i.fuente || "", concepto: i.concepto || "", monto: n0(i.liquido !== "" ? i.liquido : i.bruto), raw: i }; }); }
var consumo = function (r) { return r.nat === "Fijo" || r.nat === "Variable"; };
var enBol = function (r, b) { return (consumo(r) || r.nat === "Financiero") && r.b === b; };
function tcUsd() { var p = S.par.filter(function (x) { return x.clave === "tc_usd"; })[0]; return p ? n0(p.valor) : 0; }
function medioMoneda(m) { var x = S.med.filter(function (y) { return y.medio === m; })[0]; return x ? x.moneda || "CLP" : "CLP"; }
function medios() { return S.med.filter(function (m) { return String(m.estado || "Activo") !== "Inactivo"; }).sort(function (a, b) { return n0(a.orden) - n0(b.orden); }).map(function (m) { return m.medio; }); }
function catsDe(b) { return S.cat.filter(function (c) { return BKEY[c.bolsillo] === b && String(c.estado || "Activa") !== "Inactiva"; }).sort(function (a, b2) { return n0(a.orden) - n0(b2.orden); }); }

/* ---------- cálculos ---------- */
function agg(m) {
  var z = function () { return { com: 0, gus: 0, per: 0, hog: 0, via: 0, pcl: 0 }; };
  var a = { comp: 0, cons: 0, fijo: 0, vari: 0, fin: 0, ap: 0, fuera: 0, hp: 0, ing: 0, b: z(), sub: {}, med: {}, nec: { Necesidad: 0, Deseo: 0 }, top: {}, n: 0, npc: 0, dia: { all: {}, com: {}, gus: {}, per: {}, hog: {}, via: {}, pcl: {} }, pcq: { com: {}, gus: {}, per: {}, hog: {}, via: {}, pcl: {} } };
  rows().forEach(function (r) {
    if (r.f.slice(0, 7) !== m) return;
    a.n++;
    var n = r.nat, b = r.b, d = +r.f.slice(8);
    if (n === "Fijo" || n === "Variable") {
      a.cons += r.mi; n === "Fijo" ? a.fijo += r.mi : a.vari += r.mi;
      if (a.nec[r.x.necesidad] != null) a.nec[r.x.necesidad] += r.mi;
      if (b !== "via") a.dia.all[d] = (a.dia.all[d] || 0) + r.mi;
      if (r.mi > 0 && b !== "pcl") a.top[r.c] = (a.top[r.c] || 0) + r.mi;
    } else if (n === "Financiero") { a.fin += r.mi; a.dia.all[d] = (a.dia.all[d] || 0) + r.mi; }
    else if (n === "Transferencia") a.ap += r.mi; else { a.fuera += r.mi; if (/^Dividendo del dep/.test(r.s)) a.hip = (a.hip || 0) + r.mi; }
    if (b && n !== "Transferencia" && n !== "Fuera de consumo") {
      a.b[b] += r.mi; var ks = r.g + "|" + r.s; a.sub[ks] = (a.sub[ks] || 0) + r.mi;
      a.dia[b][d] = (a.dia[b][d] || 0) + r.mi; if (b === "pcl") a.npc++;
      if (r.pc > 0) a.pcq[b][r.q] = (a.pcq[b][r.q] || 0) + r.pc;
    }
    if (r.m === "Cuenta Hogar") a.hp += r.mi;
    else if ((consumo(r) || n === "Financiero") && esComp(r)) a.comp += r.mi;
    if (r.t > 0 && n !== "Transferencia" && n !== "Fuera de consumo") a.med[r.m] = (a.med[r.m] || 0) + r.t;
  });
  ingresos().forEach(function (i) { if (i.f.slice(0, 7) === m) a.ing += i.monto; });
  a.via = a.b.via; a.corr = a.cons - a.via + a.fin;
  /* la casa: el aporte pactado en Hogar; antes de octubre de 2026, lo que pasó por la cuenta corriente */
  a.hm = hMes(m); a.apBanco = a.ap; if (a.hm) a.ap = a.hm.casa;
  a.res = a.ing - (a.cons + a.fin - a.hp) - a.ap; a.tasa = a.ing > 0 ? a.res / a.ing : null;
  return a;
}
var AGG = {};
function aggC(m) { if (!AGG[m]) AGG[m] = agg(m); return AGG[m]; }
function prom(m, f) { var v = []; for (var k = 1; k <= 3; k++) { var a = aggC(addMes(m, -k)); if (a.cons > 0) v.push(f(a)); } return v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null; }
/* lo que te deben, por persona: cada transferencia recibida cubre primero el gasto más antiguo */
function personas() {
  var s = {}; QUI.forEach(function (q) { s[q] = 1; });
  rows().forEach(function (r) { if (r.pc > 0 && r.q && r.q !== "Solo yo") s[r.q] = 1; });
  S.ree.forEach(function (p) { if (p.quien) s[p.quien] = 1; });
  return Object.keys(s);
}
function estado(q) {
  var ev = [];
  rows().forEach(function (r) { if (r.pc > 0 && r.q === q) ev.push({ f: r.f, t: 0, r: r }); });
  S.ree.forEach(function (p) { if (p.quien === q) ev.push({ f: String(p.fecha).slice(0, 10), t: 1, p: p }); });
  ev.sort(function (x, y) { return x.f < y.f ? -1 : x.f > y.f ? 1 : x.t - y.t; });
  var cola2 = [], saldo = 0, cred = 0;
  ev.forEach(function (e) {
    if (e.t === 0) { saldo += e.r.pc; var u = Math.min(cred, e.r.pc); cred -= u; if (e.r.pc - u > 0) cola2.push({ r: e.r, falta: e.r.pc - u }); }
    else { var a = n0(e.p.monto); saldo -= a;
      var gids = String(e.p.gasto_id || "").split(",").filter(Boolean);
      if (gids.length) cola2.forEach(function (c) { if (a > 0 && gids.indexOf(c.r.id) >= 0) { var u3 = Math.min(a, c.falta); c.falta -= u3; a -= u3; } });
      cola2 = cola2.filter(function (c) { return c.falta > 0; });
      while (a > 0 && cola2.length) { var c = cola2[0], u2 = Math.min(a, c.falta); c.falta -= u2; a -= u2; if (c.falta <= 0) cola2.shift(); } cred += a; }
  });
  return { saldo: saldo, pend: cola2 };
}
function primerMes() { var m = "9999"; rows().forEach(function (r) { if (r.f < m) m = r.f; }); return m === "9999" ? hoy().slice(0, 7) : m.slice(0, 7); }
function otrosTxt(pq) { var ks = Object.keys(pq).filter(function (q) { return pq[q] > 0; }); if (!ks.length) return ""; var t = ks.reduce(function (s, q) { return s + pq[q]; }, 0); return ks.length === 1 && ks[0] === "Pau" ? "Además, " + corto(t) + " fue la parte de Pau" : "Además, " + corto(t) + " fue de otros: " + ks.map(function (q) { return q + " " + corto(pq[q]); }).join(" · "); }
function eventos() {
  var m = {};
  rows().forEach(function (r) { if (r.b !== "via") return; var k = r.e || ""; var o = m[k] = m[k] || { ev: k, mi: 0, t: 0, n: 0, f0: "9", f1: "0" }; o.mi += r.mi; o.t += r.t; o.n++; if (r.f < o.f0) o.f0 = r.f; if (r.f > o.f1) o.f1 = r.f; });
  return Object.keys(m).map(function (k) { return m[k]; }).sort(function (x, y) { return x.f1 < y.f1 ? 1 : -1; });
}
function rango(a, b) { var x = MES[+a.slice(5, 7) - 1].slice(0, 3), y = MES[+b.slice(5, 7) - 1].slice(0, 3); return (x === y && a.slice(0, 4) === b.slice(0, 4) ? x : x + "–" + y) + " " + b.slice(0, 4); }
var ord = function (x, y) { return x.f < y.f ? 1 : x.f > y.f ? -1 : (x.id < y.id ? 1 : -1); };

/* ---------- sincronización con la planilla ---------- */
function guardarLocal() {
  S.ultimaSync = ultimaSync;
  var ok = lsSet(K.datos, JSON.stringify(S));
  lsSet(K.cola, JSON.stringify(cola));
  lsSet(K.pref, JSON.stringify(pref));
  if (!ok) aviso("El celular no tiene espacio para guardar la copia local.");
}
function aplicarLocal(o) {
  var arr = S[o.t], k = LLAVE[o.t], i = -1;
  if (!arr) return;
  arr.forEach(function (x, j) { if (String(x[k]) === String(o.id)) i = j; });
  if (o.op === "del") { if (i >= 0) arr.splice(i, 1); }
  else if (i >= 0) arr[i] = o.d; else arr.push(o.d);
  invalidar(); AGG = {};
}
function op(o) { aplicarLocal(o); cola.push(o); guardarLocal(); render(); enviar(); }
function put(t, d) { op({ t: t, op: "put", id: String(d[LLAVE[t]]), d: d }); }
function del(t, id) { op({ t: t, op: "del", id: String(id) }); }
function api(cuerpo) {
  return fetch(conn.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ k: conn.key }, cuerpo)), redirect: "follow" })
    .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function (j) { if (!j.ok) throw new Error(j.error || "error"); return j; });
}
function textoError(e) {
  var m = String(e && e.message || e);
  if (m === "clave") return "La clave no coincide con la de la planilla.";
  if (m.indexOf("http") === 0) return "La planilla respondió con un error (" + m + "). Revisa la URL.";
  if (/Failed to fetch|NetworkError|Load failed|JSON/i.test(m)) return navigator.onLine === false ? "Sin señal. Los cambios quedan en este celular y se envían solos al volver." : "La URL no devolvió datos de la planilla. Revisa que termine en /exec y que la implementación tenga acceso para «Cualquier usuario».";
  return "La planilla respondió: " + m;
}
function desdeServidor(d) {
  TABLAS.forEach(function (t) { if (Array.isArray(d[t])) S[t] = d[t]; });
  if (!S.cat.length) S.cat = catsPorDefecto();
  if (!S.med.length) S.med = medPorDefecto();
  cola.forEach(function (o) { aplicarLocal(o); });
  ultimaSync = Date.now(); errSync = ""; gFresco = Date.now();
  invalidar(); AGG = {}; guardarLocal(); conciliar();
  var act = document.activeElement;
  if (!ST.form && !(act && /INPUT|SELECT|TEXTAREA/.test(act.tagName))) render(); else pintarSync();
}
function enviar() {
  if (!conn || sincronizando || !cola.length) return;
  sincronizando = true; pintarSync();
  var lote = cola.slice();
  api({ a: "ops", ops: lote }).then(function (j) {
    cola = cola.slice(lote.length); errSync = ""; sincronizando = false; desdeServidor(j.data);
  }).catch(function (e) { errSync = textoError(e); guardarLocal(); }).then(function () {
    sincronizando = false; pintarSync();
    if (cola.length && !errSync) enviar();
  });
}
function traer(forzar) {
  if (!conn || sincronizando) return;
  if (cola.length) return enviar();
  if (!forzar && ultimaSync && Date.now() - ultimaSync < 45000) return;
  sincronizando = true; pintarSync();
  api({ a: "all" }).then(function (j) { sincronizando = false; desdeServidor(j.data); })
    .catch(function (e) { errSync = textoError(e); })
    .then(function () { sincronizando = false; pintarSync(); });
}
function actualizarDolar() {
  if (!conn) return aviso("Conecta la app a la planilla para actualizar el dólar.");
  if (sincronizando) return;
  if (cola.length) { enviar(); return aviso("Primero se envían tus cambios pendientes; vuelve a intentarlo en unos segundos."); }
  sincronizando = true; pintarSync();
  api({ a: "dolar" }).then(function (j) { sincronizando = false; desdeServidor(j.data); aviso(j.mensaje || "Dólar actualizado."); })
    .catch(function (e) { errSync = textoError(e); aviso(errSync); })
    .then(function () { sincronizando = false; pintarSync(); });
}
function conectar(url, clave) {
  url = String(url || "").trim(); clave = String(clave || "").trim();
  if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url) && !/^http:\/\/localhost[:/]/.test(url)) return aviso("La URL debe empezar con https://script.google.com/ y terminar en /exec.");
  var previa = conn; conn = { url: url, key: clave };
  sincronizando = true; pintarSync();
  api({ a: "all" }).then(function (j) {
    lsSet(K.con, JSON.stringify(conn)); sincronizando = false;
    desdeServidor(j.data); ST.v = "com"; render(); aviso("Conectado. Se trajeron los datos de la planilla.");
    if (cola.length) enviar();
  }).catch(function (e) {
    conn = previa; sincronizando = false; pintarSync(); aviso("No se pudo conectar. " + textoError(e));
  });
}
function hace(ts) { var s = Math.round((Date.now() - ts) / 1000); return s < 60 ? "recién" : s < 3600 ? "hace " + Math.round(s / 60) + " min" : s < 86400 ? "hace " + Math.round(s / 3600) + " h" : "hace " + Math.round(s / 86400) + " d"; }
function estadoSync() {
  if (!conn) return "Sin conectar a la planilla";
  if (sincronizando) return "Sincronizando…";
  if (errSync) return (navigator.onLine === false ? "Sin señal" : "Error de sincronización") + (cola.length ? " · " + cola.length + " por enviar" : "");
  if (cola.length) return cola.length + " por enviar";
  return ultimaSync ? "Sincronizado " + hace(ultimaSync) : "Conectado";
}
function pintarSync() { var t = $("tsub"); if (t) t.textContent = "Gastos de Pablo · " + estadoSync(); var m = $("syncmsg"); if (m) m.textContent = estadoSync() + (errSync ? ". " + errSync : ""); }

/* ---------- vistas ---------- */
function render() {
  document.documentElement.setAttribute("data-g", ST.v);
  document.querySelectorAll(".ib").forEach(function (b) { b.setAttribute("aria-current", b.dataset.v === ST.v ? "page" : "false"); });
  $("ttl").textContent = ST.v === "est" ? "Estadísticas" : ST.v === "aju" ? "Ajustes" : BOL[ST.v];
  $("nav").innerHTML = NAV.slice(0, 2).map(navBtn).join("") + '<button type="button" class="add" data-act="add" aria-label="Anotar gasto"><span class="plus">' + svg("plus", 2.6) + '</span><span>Anotar</span></button>' + NAV.slice(2).map(navBtn).join("");
  $("view").innerHTML = ST.v === "est" ? vEst() : ST.v === "aju" ? vAju() : ST.v === "via" && ST.ev != null ? vEvento(ST.ev) : vBol(ST.v);
  pintarSync();
  if (BOL[ST.v] && !(ST.v === "via" && ST.ev != null)) drawCurva("curva", ST.v);
  if (ST.v === "est") { if (ST.et === "hist") drawHist(); else if (ST.et !== "anio") drawCurva("curva", "all"); }
  /* el resumen para Patrimonio se rehace con cada cambio, no solo al sincronizar con Hogar */
  if (AGG !== puente.de && S.gas.length && (HL() || !hcon())) { puente(); puente.de = AGG; }
}
function navBtn(k) { return '<button type="button" data-v="' + k + '" aria-current="' + (ST.v === k ? "page" : "false") + '">' + svg(k) + '<span>' + BOL[k] + '</span></button>'; }
function mnav() { return '<div class="mnav"><button type="button" data-act="mm" data-d="-1" aria-label="Mes anterior"' + (ST.mes <= primerMes() ? " disabled" : "") + '>‹</button><b>' + esc(mesLab(ST.mes)) + '</b><button type="button" data-act="mm" data-d="1" aria-label="Mes siguiente"' + (ST.mes >= hoy().slice(0, 7) ? " disabled" : "") + '>›</button></div>'; }
function vacio() { return !S.gas.length ? '<section class="card"><h2>Empecemos</h2><p class="sub">' + (conn ? "Aún no hay movimientos en tu planilla. Toca Anotar para registrar el primero." : "Conecta la app a tu planilla desde Ajustes para traer tus datos. También puedes anotar de inmediato: los gastos se envían cuando conectes.") + '</p>' + (conn ? "" : '<button type="button" class="btn" data-v="aju" style="margin-top:10px;width:100%">Ir a Ajustes</button>') + '</section>' : ""; }
function mvHtml(r) {
  var mitad = r.q === "Pau" && Math.abs(r.mi * 2 - r.t) <= 1;
  return '<button type="button" class="mv" data-act="edit" data-id="' + esc(r.id) + '"><span><span class="c">' + esc(r.c || r.s) + (r.pc > 0 ? '<span class="tag">' + (mitad ? "mitad con Pau" : "con " + esc(r.q)) + '</span>' : '') + (enlaces().g[r.id] ? '<span class="tag hg">Hogar</span>' : '') + '</span><span class="s">' + esc(r.s) + (r.e ? " · " + esc(r.e) : "") + ' · ' + esc(r.m) + '</span></span><span class="a' + (r.mi < 0 ? " neg" : "") + '">' + peso(r.mi) + (r.mi !== r.t ? '<small>de ' + peso(r.t) + '</small>' : '') + chipCobro(r) + '</span></button>';
}
function lista(rs) {
  var h = "", dia = "", pd = {};
  rs.forEach(function (r) { pd[r.f] = (pd[r.f] || 0) + r.mi; });
  rs.forEach(function (r) { if (r.f !== dia) { dia = r.f; var d = fdate(r.f); h += '<div class="day"><span>' + esc(DIA[d.getDay()].replace(/^./, function (c) { return c.toUpperCase(); }) + " " + d.getDate()) + '</span><span class="num">' + peso(pd[r.f]) + '</span></div>'; } h += mvHtml(r); });
  return h;
}
function barras(a, b) { return Object.keys(a.sub).filter(function (k) { var c = CI()[k] || SINCAT; return BKEY[c.bolsillo] === b && a.sub[k] !== 0; }).sort(function (x, y) { return a.sub[y] - a.sub[x]; }); }
var sNom = function (k) { return k.split("|")[1]; };
function vBol(b) {
  var a = aggC(ST.mes), v = a.b[b], p = b === "via" ? null : prom(ST.mes, function (x) { return x.b[b]; }), al = b === "via" ? null : altura(ST.mes, b);
  var h = vacio() + (NAV.indexOf(b) >= 0 ? preguntaCard() : "") + mnav() + '<section class="hero"><p class="k">' + esc(BOL[b]) + ' en ' + esc(MES[+ST.mes.slice(5) - 1]) + ', tu parte</p><p class="big">' + peso(v) + '</p>';
  h += '<p class="vs">' + (b === "via" ? "No entra en tu ritmo normal" : vsTxt(al, v)) + '</p>';
  var ot = otrosTxt(a.pcq[b]); if (ot) h += '<span class="pau">' + esc(ot) + '</span>';
  h += '<div class="fig" id="curva" role="img" aria-label="Gasto acumulado del mes contra tu ritmo normal"></div></section>';
  if (b === "pcl") h += '<p class="hint">Aquí esperan los giros en efectivo, las transferencias sin detalle y lo que aún no ordenas. Toca un movimiento y asígnale bolsillo y categoría: el mes siguiente se clasifica solo.</p>';
  if (b === "via") h += cardViajes();
  if (NAV.indexOf(b) >= 0) h += repCard(b) + atajos(b);
  var subs = barras(a, b), mx = Math.max.apply(null, [1].concat(subs.map(function (k) { return a.sub[k]; })));
  if (subs.length) h += '<section class="card"><h2>En qué se fue</h2><div class="rows">' + subs.map(function (k) {
    var pr = prom(ST.mes, function (x) { return x.sub[k] || 0; }), v2 = a.sub[k];
    return '<button type="button" class="bar" data-act="fsub" data-k="' + esc(k) + '"><span class="n">' + esc(sNom(k)) + '</span><span class="a">' + peso(v2) + '</span><span class="t"><i style="width:' + Math.max(0, 100 * v2 / mx).toFixed(1) + '%"></i>' + (pr > 0 && pr <= mx ? '<u style="left:' + (100 * pr / mx).toFixed(1) + '%"></u>' : '') + '</span>' + (pr ? '<span class="x">Promedio ' + corto(pr) + (v2 > pr * 1.2 && v2 - pr > 15000 ? ' · <span class="up">sobre lo normal</span>' : '') + '</span>' : '') + '</button>';
  }).join("") + '</div><p class="sub" style="margin-top:10px">La raya marca tu promedio de los 3 meses anteriores. Toca una fila para filtrar.</p></section>';
  var rs = rows().filter(function (r) { return r.f.slice(0, 7) === ST.mes && enBol(r, b); });
  if (ST.sub !== "") rs = rs.filter(function (r) { return r.g + "|" + r.s === ST.sub; });
  rs.sort(ord);
  h += '<section style="margin-top:16px"><div class="filters"><button type="button" class="chip" data-act="fsub" data-k="" aria-pressed="' + (ST.sub === "") + '">Todo</button>' + subs.map(function (k) { return '<button type="button" class="chip" data-act="fsub" data-k="' + esc(k) + '" aria-pressed="' + (k === ST.sub) + '">' + esc(sNom(k)) + '</button>'; }).join("") + '</div>';
  if (!rs.length) h += '<p class="empty">' + (b === "pcl" ? "Nada por clasificar este mes." : "Sin movimientos en " + esc(BOL[b].toLowerCase()) + " este mes. Toca Anotar para agregar uno.") + '</p>';
  return h + lista(rs) + '</section>';
}
function cardViajes() {
  var ev = eventos(); if (!ev.length) return "";
  return '<section class="card"><h2>Tus viajes y eventos</h2><p class="sub" style="margin-bottom:8px">Total de tu parte, sin importar el mes. No entran en tu ritmo normal.</p>' + ev.map(function (o) { return '<button type="button" class="who" data-act="fev" data-ev="' + esc(o.ev || "∅") + '"><span><b style="font-family:var(--f-b)">' + esc(o.ev || "Sin nombre asignado") + '</b><br><span class="sub">' + o.n + ' movimientos · ' + esc(rango(o.f0, o.f1)) + '</span></span><b>' + peso(o.mi) + '</b></button>'; }).join("") + '<p class="sub" style="margin-top:8px">Para nombrar un viaje, abre uno de sus movimientos y escribe el nombre.</p></section>';
}
function vEvento(ev) {
  var rs = rows().filter(function (r) { return r.b === "via" && (r.e || "") === ev; }).sort(ord);
  var mi = rs.reduce(function (s, r) { return s + r.mi; }, 0), t = rs.reduce(function (s, r) { return s + r.t; }, 0), pc = rs.reduce(function (s, r) { return s + Math.max(0, r.pc); }, 0);
  var by = {}; rs.forEach(function (r) { by[r.s] = (by[r.s] || 0) + r.mi; });
  var ks = Object.keys(by).sort(function (x, y) { return by[y] - by[x]; }), mx = Math.max.apply(null, [1].concat(ks.map(function (k) { return by[k]; })));
  var h = '<button type="button" class="back" data-act="fevx">‹ Viajes y eventos</button><section class="hero"><p class="k">' + esc(ev || "Sin nombre asignado") + ', tu parte</p><p class="big">' + peso(mi) + '</p><p class="vs">Se pagó ' + peso(t) + ' en total' + (pc > 0 ? ' · ' + corto(pc) + ' fue de otros' : '') + '</p></section>';
  h += '<section class="card"><h2>En qué se fue</h2><div class="rows">' + ks.map(function (k) { return '<div class="bar"><span class="n">' + esc(k) + '</span><span class="a">' + peso(by[k]) + '</span><span class="t"><i style="width:' + Math.max(0, 100 * by[k] / mx).toFixed(1) + '%"></i></span></div>'; }).join("") + '</div></section>';
  return h + '<section style="margin-top:16px">' + lista(rs) + '</section>';
}
function atajos(b) {
  var c = {}, lim = addMes(hoy().slice(0, 7), -2);
  rows().forEach(function (r) { if (enBol(r, b) && r.mi > 0 && r.f >= lim && (r.raw.fuente || "App") === "App") { var key = r.c + "|" + r.g + "|" + r.s; c[key] = c[key] || { n: 0, r: r }; c[key].n++; c[key].r = r; } });
  var top = Object.keys(c).map(function (k) { return c[k]; }).filter(function (x) { return x.n >= 3; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 5);
  return top.length ? '<div class="atajos" aria-label="Atajos">' + top.map(function (x) { return '<button type="button" class="atajo" data-act="atajo" data-id="' + esc(x.r.id) + '"><b>+ ' + esc(x.r.c || x.r.s) + '</b><span>' + esc(x.r.s) + ' · ' + peso(x.r.t) + '</span></button>'; }).join("") + '</div>' : "";
}
function vEst() {
  var et = ST.et || "mes";
  return vacio() + '<div class="tabs2 t3" role="group" aria-label="Vista">' + [["mes", "Este mes"], ["hist", "Historial"], ["anio", "Tu año"]].map(function (x) { return '<button type="button" data-act="et" data-k="' + x[0] + '" aria-pressed="' + (et === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>" + (!S.gas.length ? "" : et === "hist" ? vHist() : et === "anio" ? vAnio() : vMes());
}
function suma(L, f) { return L.reduce(function (s, x) { return s + (f(x) || 0); }, 0); }
function linea(t, v, cls) { return '<div class="kvl' + (cls ? " " + cls : "") + '"><span>' + t + '</span><b class="num">' + v + "</b></div>"; }
/* lo que queda del mes después de todo, incluido el dividendo del departamento; sin sueldo anotado no hay cálculo */
function conSueldo(a) { return a.ing > 1000000; }
function queda(a) { return a.res - (a.hip || 0); }

/* ---------- Historial: doce meses, qué cambió y cuánto quedó ---------- */
function mesesHist() { var m0 = hoy().slice(0, 7), p = primerMes(), L = []; for (var k = 11; k >= 0; k--) { var m = addMes(m0, -k); if (m >= p) L.push(m); } return L; }
function valB(a, k) { return k === "all" ? ALL.reduce(function (s, x) { return s + Math.max(0, a.b[x]); }, 0) : a.b[k]; }
function vHist() {
  var ms = mesesHist(), hm = hoy().slice(0, 7), cer = ms.filter(function (m) { return m < hm; }), b = ST.hb || "all", sel = ms.indexOf(ST.hm) >= 0 ? ST.hm : cer[cer.length - 1] || hm;
  var av = cer.length ? suma(cer, function (m) { return valB(aggC(m), b); }) / cer.length : 0;
  var h = '<div class="chips hs">' + ["all"].concat(ALL).map(function (k) { return '<button type="button" class="chip" data-act="hb" data-k="' + k + '" aria-pressed="' + (b === k) + '">' + (k === "all" ? "Todo" : '<i style="background:' + BCOL(k) + '"></i>' + BOL[k]) + "</button>"; }).join("") + "</div>";
  var x = aggC(sel);
  h += '<section class="card"><h2>' + (b === "all" ? "Gastas " + peso(Math.round(av)) + " al mes, con viajes y sin la casa" : BOL[b] + ": " + peso(Math.round(av)) + " al mes") + '</h2><p class="sub">Promedio de ' + cer.length + (cer.length === 1 ? " mes cerrado" : " meses cerrados") + ', en línea punteada. Toca un mes para ver su detalle.</p><div class="fig" id="hist1" style="height:230px"></div>';
  h += '<div class="det"><b>' + esc(mesLab(sel)) + (sel === hm ? " · en curso" : "") + "</b>" + (b === "all" ? ALL.filter(function (k) { return Math.round(x.b[k]); }).map(function (k) { return linea('<i style="background:' + BCOL(k) + '"></i>' + BOL[k], peso(x.b[k])); }).join("") + linea("Total", peso(suma(ALL, function (k) { return x.b[k]; })), "tot") + linea("La casa", peso(x.ap)) :
    Object.keys(x.sub).filter(function (k) { var c = CI()[k]; return c && BKEY[c.bolsillo] === b && Math.round(x.sub[k]); }).sort(function (p, q) { return x.sub[q] - x.sub[p]; }).slice(0, 6).map(function (k) { return linea(esc(sNom(k)), peso(x.sub[k])); }).join("") + linea("Total", peso(x.b[b]), "tot")) +
    '<button type="button" class="btn g sm" data-act="vermes" data-k="' + sel + '" style="margin-top:8px">Ver este mes completo</button></div></section>';
  var con = cer.filter(function (m) { return conSueldo(aggC(m)); });
  if (con.length > 1) {
    var qa = suma(con, function (m) { return queda(aggC(m)); }) / con.length, neg = con.filter(function (m) { return queda(aggC(m)) < 0; }).length;
    h += '<section class="card"><h2>Te quedan ' + peso(Math.round(qa)) + ' al mes para ahorrar</h2><p class="sub">Ingresos menos tu gasto, los viajes, la casa y el dividendo del departamento. ' + (neg ? "En " + neg + " de " + con.length + " meses gastaste más de lo que entró." : "Todos los meses terminaron a favor.") + '</p><div class="fig" id="hist2" style="height:190px"></div><div class="det"><b>' + esc(mesLab(sel)) + "</b>" + (conSueldo(x) ? linea("Ingresos", peso(x.ing)) + linea("Tu gasto y viajes", "−" + peso(x.cons + x.fin - x.hp)) + linea("La casa", "−" + peso(x.ap)) + (x.hip ? linea("Dividendo del departamento", "−" + peso(x.hip)) : "") + linea(queda(x) >= 0 ? "Quedó" : "Faltó", peso(Math.abs(queda(x))), "tot") : '<p class="sub">Falta anotar el sueldo de este mes, así que no se puede calcular.</p>') + "</div></section>";
  }
  if (cer.length >= 6) {
    var r3 = cer.slice(-3), a3 = cer.slice(-6, -3), D = {};
    r3.concat(a3).forEach(function (m) { var a = aggC(m), sg = r3.indexOf(m) >= 0 ? 1 : 0; Object.keys(a.sub).forEach(function (k) { var c = CI()[k]; if (!c || BKEY[c.bolsillo] === "via" || BKEY[c.bolsillo] === "pcl" || c.naturaleza === "Financiero") return; D[k] = D[k] || [0, 0]; D[k][sg] += a.sub[k] / 3; }); });
    var L = Object.keys(D).map(function (k) { return { k: k, a: D[k][0], n: D[k][1], d: D[k][1] - D[k][0] }; }), up = L.filter(function (o) { return o.d > 8000; }).sort(function (p, q) { return q.d - p.d; }).slice(0, 3), dn = L.filter(function (o) { return o.d < -8000; }).sort(function (p, q) { return p.d - q.d; }).slice(0, 3);
    var rg = function (q) { return MES[+q[0].slice(5) - 1] + " a " + MES[+q[2].slice(5) - 1]; }, fl = function (o) { return '<div class="cm"><div class="grow"><b>' + esc(sNom(o.k)) + '</b><span class="sub">de ' + peso(Math.round(o.a)) + " a " + peso(Math.round(o.n)) + ' al mes</span></div><b class="num ' + (o.d > 0 ? "up" : "dn") + '">' + (o.d > 0 ? "+" : "") + peso(Math.round(o.d)) + "</b></div>"; };
    if (up.length || dn.length) h += '<section class="card"><h2>Qué cambió</h2><p class="sub">Promedio mensual de ' + rg(r3) + " frente a " + rg(a3) + ", sin viajes.</p>" + (up.length ? '<p class="sec">Subió</p>' + up.map(fl).join("") : "") + (dn.length ? '<p class="sec">Bajó</p>' + dn.map(fl).join("") : "") + "</section>";
  }
  h += '<section class="card"><details class="more"><summary>Ver los meses en una tabla</summary><div class="scroll"><table class="tbl"><thead><tr><th>Mes</th><th>Tu gasto</th><th>Viajes</th><th>La casa</th><th>Quedó</th></tr></thead><tbody>' + ms.slice().reverse().map(function (m) { var a = aggC(m), k = function (v) { return v ? corto(v) : "—"; }; return "<tr><td>" + MES[+m.slice(5) - 1].slice(0, 3) + " " + m.slice(2, 4) + "</td><td>" + k(a.corr) + "</td><td>" + k(a.via) + "</td><td>" + k(a.ap) + "</td><td>" + (conSueldo(a) ? corto(queda(a)) : "—") + "</td></tr>"; }).join("") + "</tbody></table></div></details></section>";
  return h;
}
/* barras por mes, apiladas o con signo; cada columna es un botón */
function barrasMes(id, D, av) {
  obs(id, function (s, W, H) {
    var pos = function (d) { return suma(d.seg, function (g) { return Math.max(0, g[1]); }); }, ne = function (d) { return -suma(d.seg, function (g) { return Math.min(0, g[1]); }); };
    var hi = Math.max.apply(null, [1, av || 0].concat(D.map(pos))) * 1.06, lo = Math.max.apply(null, [0].concat(D.map(ne))) * 1.06, L = 46, T = 8, Bt = 24, bw = (W - L - 4) / D.length, sc = (H - T - Bt) / (hi + lo), y = function (v) { return T + (hi - v) * sc; };
    var paso = [1e5, 2e5, 25e4, 5e5, 1e6, 2e6, 5e6].filter(function (p) { return (hi + lo) / p <= 5; })[0] || 1e7, g = "", bt = "";
    for (var v = -Math.floor(lo / paso) * paso; v <= hi; v += paso) g += '<line x1="' + L + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)"' + (v ? "" : ' stroke-width="1.6"') + '/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" font-size="11.5" text-anchor="end" fill="var(--muted)">' + (v ? corto(v).replace("$", "") : "0") + "</text>";
    D.forEach(function (d, i) {
      var x0 = L + i * bw + bw * .16, w = bw * .68, up = 0;
      if (d.on) g += '<rect x="' + (L + i * bw) + '" y="' + T + '" width="' + bw + '" height="' + (H - T - Bt) + '" rx="6" fill="var(--sunk)"/>';
      d.seg.forEach(function (q) { if (!q[1]) return; var a = q[1] > 0 ? up + q[1] : 0, z = q[1] > 0 ? up : q[1]; g += '<rect x="' + x0.toFixed(1) + '" y="' + y(a).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(1, y(z) - y(a)).toFixed(1) + '" fill="' + q[0] + '" fill-opacity="' + (d.curso ? .5 : 1) + '"/>'; if (q[1] > 0) up += q[1]; });
      g += '<text x="' + (L + i * bw + bw / 2) + '" y="' + (H - 7) + '" font-size="11.5" text-anchor="middle" fill="var(--' + (d.on ? "ink" : "muted") + ')" font-weight="' + (d.on ? 800 : 400) + '">' + MES[+d.m.slice(5) - 1].slice(0, 1).toUpperCase() + "</text>";
      bt += '<button type="button" class="colb" data-act="hm" data-k="' + d.m + '" aria-pressed="' + !!d.on + '" aria-label="' + esc(mesLab(d.m) + ": " + peso(suma(d.seg, function (q) { return q[1]; }))) + '" style="left:' + (L + i * bw) + "px;width:" + bw + 'px"></button>';
    });
    if (av) g += '<line x1="' + L + '" x2="' + W + '" y1="' + y(av) + '" y2="' + y(av) + '" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="5 4"/>';
    s.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + g + "</svg>" + bt;
  });
}
function drawHist() {
  var ms = mesesHist(), hm = hoy().slice(0, 7), cer = ms.filter(function (m) { return m < hm; }), b = ST.hb || "all", sel = ms.indexOf(ST.hm) >= 0 ? ST.hm : cer[cer.length - 1] || hm;
  barrasMes("hist1", ms.map(function (m) { var a = aggC(m); return { m: m, on: m === sel, curso: m === hm, seg: (b === "all" ? ALL : [b]).map(function (k) { return [BCOL(k), Math.max(0, a.b[k])]; }) }; }), cer.length ? suma(cer, function (m) { return valB(aggC(m), b); }) / cer.length : 0);
  barrasMes("hist2", ms.map(function (m) { var a = aggC(m), q = conSueldo(a) ? queda(a) : 0; return { m: m, on: m === sel, curso: m === hm, seg: [[q < 0 ? "var(--neg)" : "var(--com)", q]] }; }), 0);
}

/* ---------- Tu año: el balance completo, y qué ajustar para el siguiente ---------- */
function vAnio() {
  var hm = hoy().slice(0, 7), y1 = +hm.slice(0, 4), y0 = +primerMes().slice(0, 4), ys = []; for (var q = y1; q >= y0; q--) ys.push(String(q));
  /* en enero se parte mostrando el año que recién terminó */
  var y = ys.indexOf(ST.ay) >= 0 ? ST.ay : hm.slice(5) === "01" && ys.length > 1 ? ys[1] : ys[0], cur = y === String(y1), prev = String(+y - 1);
  var mesesDe = function (yy) { var L = []; for (var k = 1; k <= 12; k++) { var m = yy + "-" + (k < 10 ? "0" : "") + k; if (m <= hm && aggC(m).n) L.push(m); } return L; }, ms = mesesDe(y), A = ms.map(aggC);
  var h = ys.length > 1 ? '<div class="chips hs">' + ys.map(function (a) { return '<button type="button" class="chip" data-act="ay" data-k="' + a + '" aria-pressed="' + (a === y) + '">' + a + "</button>"; }).join("") + "</div>" : "";
  if (!ms.length) return h + '<section class="card"><p class="sub">Todavía no hay gastos en ' + y + ".</p></section>";
  var n = ms.length, yo = suma(A, function (a) { return a.cons + a.fin - a.hp; }), casa = suma(A, function (a) { return a.ap; }), via = suma(A, function (a) { return a.via; }), W = function (c, k, b) { return '<section class="wr ' + c + '"><p class="wr-k">' + k + "</p>" + b + "</section>"; }, big = function (v) { return '<b class="wr-big num">' + v + "</b>"; }, li = function (t) { return '<p class="wr-l">' + t + "</p>"; }, nt = function (t) { return '<p class="wr-n">' + t + "</p>"; };
  var barras = function (L) { var mx = Math.max.apply(null, [1].concat(L.map(function (x) { return x[1]; }))); return '<div class="wr-bars">' + L.map(function (x) { return '<div class="wr-bar"><span>' + x[0] + '</span><i><em style="width:' + Math.max(0, 100 * x[1] / mx).toFixed(1) + '%"></em></i><b class="num">' + (x[2] || corto(x[1])) + "</b></div>"; }).join("") + "</div>"; }, top = function (L) { return '<ol class="wr-top">' + L.map(function (x) { return "<li><span>" + esc(x[0]) + '</span><b class="num">' + peso(x[1]) + "</b></li>"; }).join("") + "</ol>"; };
  var pm = mesesDe(prev), PA = pm.map(aggC), yp = PA.length ? suma(PA, function (a) { return a.cons + a.fin - a.hp + a.ap; }) / PA.length : 0, prom1 = (yo + casa) / n;
  h += W("wr1", cur ? "Tu año hasta hoy" : "Tu año", '<h2 class="wr-y">' + y + "</h2>" + li("Vivir te costó") + big(peso(yo + casa)) + li("en " + n + (n === 1 ? " mes" : " meses") + ": " + peso(Math.round(prom1)) + " al mes, con la casa y los viajes.") + '<div class="wr-g"><div><b class="num">' + peso(yo) + '</b><span>tu gasto y viajes</span></div><div><b class="num">' + peso(casa) + "</b><span>la casa</span></div></div>" + (yp ? nt((prom1 >= yp ? pct(prom1 / yp - 1) + " más" : pct(1 - prom1 / yp) + " menos") + " al mes que en " + prev + ".") : ""));
  var C = A.filter(conSueldo), ing = suma(C, function (a) { return a.ing; });
  if (C.length) {
    var g1 = suma(C, function (a) { return a.cons + a.fin - a.hp; }), g2 = suma(C, function (a) { return a.ap; }), g3 = suma(C, function (a) { return a.hip || 0; }), q0 = ing - g1 - g2 - g3, sin = ms.filter(function (m) { return !conSueldo(aggC(m)); });
    h += W("wr2", "De cada $100 que ganaste", big((q0 < 0 ? "−$" : "$") + Math.abs(Math.round(100 * q0 / ing))) + li((q0 >= 0 ? "quedaron para ahorrar: " : "faltaron: ") + peso(Math.abs(Math.round(q0 / C.length))) + " al mes.") + barras([["Tu gasto", g1, "$" + Math.round(100 * g1 / ing)], ["La casa", g2, "$" + Math.round(100 * g2 / ing)], ["Dividendo", g3, "$" + Math.round(100 * g3 / ing)], [q0 >= 0 ? "Quedó" : "Faltó", Math.abs(q0), "$" + Math.abs(Math.round(100 * q0 / ing))]]) + nt("Entraron " + peso(ing) + " en " + C.length + (C.length === 1 ? " mes." : " meses.") + (sin.length ? " No cuenta " + sin.map(function (m) { return MES[+m.slice(5) - 1]; }).join(", ") + ": falta anotar el sueldo." : "")));
  }
  var B = ALL.map(function (k) { return [BOL[k], suma(A, function (a) { return a.b[k]; })]; }).filter(function (x) { return x[1] > 0; }).sort(function (p, q) { return q[1] - p[1]; });
  h += W("wr3", "En qué se fue", li("<b>" + B[0][0] + "</b> fue lo más grande: " + pct(B[0][1] / suma(B, function (x) { return x[1]; })) + " de tu gasto.") + barras(B));
  var Sb = {}; A.forEach(function (a) { Object.keys(a.sub).forEach(function (k) { var c = CI()[k]; if (c && BKEY[c.bolsillo] !== "pcl") Sb[k] = (Sb[k] || 0) + a.sub[k]; }); });
  var St = Object.keys(Sb).map(function (k) { return [k, Sb[k]]; }).sort(function (p, q) { return q[1] - p[1]; });
  h += W("wr4", "Tus cinco categorías más grandes", top(St.slice(0, 5).map(function (x) { return [sNom(x[0]), x[1]]; })) + nt("Suman " + pct(suma(St.slice(0, 5), function (x) { return x[1]; }) / yo) + " de todo tu gasto."));
  var mc = ms.filter(function (m) { return m < hm; });
  if (mc.length >= 3) {
    var o = mc.slice().sort(function (p, q) { return aggC(q).corr - aggC(p).corr; }), mx = aggC(o[0]).corr, mn = o[o.length - 1];
    h += W("wr5", "Tus meses, sin viajes ni la casa", '<div class="wr-g"><div><b class="num">' + peso(mx) + "</b><span>el más caro: " + MES[+o[0].slice(5) - 1] + '</span></div><div><b class="num">' + peso(aggC(mn).corr) + "</b><span>el más liviano: " + MES[+mn.slice(5) - 1] + '</span></div></div><div class="wr-mm" aria-hidden="true">' + ms.map(function (m) { return '<span><i class="' + (m === o[0] ? "top" : "") + '" style="height:' + Math.max(3, 42 * aggC(m).corr / mx).toFixed(0) + 'px"></i><small>' + MES[+m.slice(5) - 1][0].toUpperCase() + "</small></span>"; }).join("") + "</div>");
  }
  var ev = {}; rows().forEach(function (r) { if (r.b === "via" && r.f.slice(0, 4) === y) { var k = r.e || "Otros viajes"; ev[k] = (ev[k] || 0) + r.mi; } });
  var E0 = Object.keys(ev).map(function (k) { return [k, ev[k]]; }).filter(function (x) { return x[1] > 0; }).sort(function (p, q) { return q[1] - p[1]; });
  if (E0.length) h += W("wr6", "Tus viajes y eventos", big(peso(via)) + li("tu parte, un " + pct(via / yo) + " de tu gasto.") + top(E0.slice(0, 4)));
  var cp = suma(A, function (a) { return a.comp; }), ad = 0; rows().forEach(function (r) { if (r.f.slice(0, 4) === y && r.pc > 0) ad += r.pc; });
  if (cp > 0) h += W("wr7", "Con otros", big(peso(cp)) + li("fue tu parte en gastos compartidos con Pau.") + nt("Además pusiste " + peso(ad) + " por otras personas, que se descuenta de tu gasto."));
  var fj = suma(A, function (a) { return a.fijo; }), va = suma(A, function (a) { return a.vari; }), ne = suma(A, function (a) { return a.nec.Necesidad; }), de = suma(A, function (a) { return a.nec.Deseo; }), md = {}, mt = 0; A.forEach(function (a) { Object.keys(a.med).forEach(function (k) { md[k] = (md[k] || 0) + a.med[k]; mt += a.med[k]; }); });
  h += W("wr8", "Cómo gastas", '<div class="wr-g"><div><b>' + pct(de / (ne + de || 1)) + "</b><span>fueron deseos</span></div><div><b>" + pct(ne / (ne + de || 1)) + "</b><span>necesidades</span></div><div><b>" + pct(va / (fj + va || 1)) + "</b><span>gasto variable</span></div><div><b>" + pct(suma(Object.keys(md).filter(function (k) { return /crédito/.test(k); }), function (k) { return md[k]; }) / (mt || 1)) + "</b><span>pagado con tarjeta de crédito</span></div></div>");
  /* presupuesto contra lo real: la parte útil para decidir */
  if (mc.length >= 3) {
    var pr = 0, re = 0, X = S.cat.map(function (c) { var p = n0(c.presupuesto), k = c.categoria + "|" + c.subcategoria, v = suma(mc, function (m) { return aggC(m).sub[k] || 0; }) / mc.length; if (!(p > 0) || (c.naturaleza !== "Fijo" && c.naturaleza !== "Variable")) return null; pr += p; re += v; return { k: k, p: p, v: v, d: v - p }; }).filter(Boolean), so = X.filter(function (x) { return x.d >= 5000 && x.v >= x.p * 1.15; }).sort(function (p, q) { return q.d - p.d; }).slice(0, 6), mxs = Math.max.apply(null, [1].concat(so.map(function (x) { return x.v; })));
    if (pr) h += '<section class="card"><h2>Para planificar ' + (cur ? y1 + 1 : +y + 1) + '</h2><p class="sub">Tu presupuesto actual suma <b>' + peso(pr) + "</b> al mes. En " + y + " esas mismas categorías costaron <b>" + peso(Math.round(re)) + "</b>" + (re > pr ? ", " + peso(Math.round(re - pr)) + " más" : "") + ".</p>" + (so.length ? '<p class="sec">Donde más lejos quedaste</p><div class="rows">' + so.map(function (x) { return '<div class="bar"><span class="n">' + esc(sNom(x.k)) + '</span><span class="a">' + peso(Math.round(x.v)) + '</span><span class="t"><i style="width:' + (100 * x.v / mxs).toFixed(1) + '%;background:var(--gus)"></i><u style="left:' + (100 * x.p / mxs).toFixed(1) + '%"></u></span><span class="sub" style="grid-column:1/-1">pasaste el presupuesto de ' + peso(x.p) + " en " + peso(Math.round(x.d)) + "</span></div>"; }).join("") + '</div><p class="sub" style="margin-top:10px">El promedio incluye compras puntuales, como un equipo. Si no se van a repetir, deja el presupuesto; si se repiten, súbelo o recorta. Se cambia en Ajustes › Bolsillos y categorías.</p>' : "") + "</section>";
  }
  return h;
}
function vMes() {
  var a = aggC(ST.mes), p = prom(ST.mes, function (x) { return x.corr; });
  var h = mnav() + preguntaCard() + completoCard() + cobroCard() + resumenCard() + '<section class="hero"><p class="k">Tu gasto corriente de ' + esc(MES[+ST.mes.slice(5) - 1]) + ', sin la casa</p><p class="big">' + peso(a.corr) + '</p><p class="vs">' + vsTxt(altura(ST.mes, "all"), a.corr) + '</p>' + (a.via ? '<span class="pau">Con viajes y eventos: ' + peso(a.corr + a.via) + '</span>' : '') + '<div class="fig" id="curva" role="img" aria-label="Gasto acumulado del mes contra tu ritmo normal"></div></section>';
  h += '<div class="tiles">' + ALL.map(function (k) { var v = a.b[k], pr = k === "pcl" ? null : prom(ST.mes, function (x) { return x.b[k]; }); return '<button type="button" class="tile" style="background:' + BCOL(k) + '" data-v="' + k + '"><span>' + BOL[k] + '</span><b>' + peso(v) + '</b><small>' + (k === "pcl" ? a.npc + " movimientos" : k !== "via" && ST.mes === hoy().slice(0, 7) && altura(ST.mes, k).n ? "normal al día " + (+hoy().slice(8)) + ": " + corto(altura(ST.mes, k).alt) : pr ? "promedio " + corto(pr) : "") + '</small></button>'; }).join("") + '</div>';
  h += repCard();
  var P = function (f) { return prom(ST.mes, f); };
  var fila = function (l, k, em) { var v = a[k], pr = P(function (x) { return x[k]; }), d = pr != null ? v - pr : null; if (!a.ing && (k === "ing" || k === "res")) return '<tr' + (em ? ' class="em"' : '') + '><td>' + l + '</td><td>' + (k === "ing" ? "por anotar" : "—") + '</td><td>' + (pr != null ? corto(pr) : "—") + '</td><td>—</td></tr>'; return '<tr' + (em ? ' class="em"' : '') + '><td>' + l + '</td><td>' + peso(v) + '</td><td>' + (pr != null ? corto(pr) : "—") + '</td><td class="' + (d > 0 && k !== "ing" && k !== "res" ? "up" : "") + '">' + (d == null ? "—" : (d > 0 ? "+" : "") + corto(d)) + '</td></tr>'; };
  h += '<section class="card"><h2>Resumen del mes</h2>' + (ST.mes === hoy().slice(0, 7) ? '<p class="sub" style="margin-bottom:6px">El mes va en curso: el promedio es de meses completos, así que la diferencia se achica a medida que avanza.</p>' : '') + '<div class="scroll"><table class="tbl"><thead><tr><th>Concepto</th><th>Mes</th><th>Prom. 3 m</th><th>Dif.</th></tr></thead><tbody>' + fila("Ingresos líquidos", "ing") + fila("Gasto corriente", "corr", 1) + fila("Viajes y eventos", "via") + fila("La casa (Hogar)", "ap") + fila("Resultado del mes", "res", 1) + '<tr><td>Tasa de ahorro</td><td>' + (a.tasa != null ? pct(a.tasa) : "—") + '</td><td>' + (P(function (x) { return x.tasa || 0; }) != null ? pct(P(function (x) { return x.tasa || 0; })) : "—") + '</td><td></td></tr></tbody></table></div><p class="sub" style="margin-top:8px">Gasto corriente incluye los costos del banco. Resultado = ingresos − gasto corriente − viajes − la casa: es lo que queda para invertir. «La casa» es tu aporte pactado en Hogar más tu mitad de Carmen; antes de octubre de 2026, lo que pasó por tu cuenta corriente.</p></section>';
  var ins = ingresos().filter(function (i) { return i.f.slice(0, 7) === ST.mes; }).sort(function (x, y) { return x.f < y.f ? 1 : -1; });
  h += '<section class="card"><h2>Ingresos del mes</h2>' + (ins.length ? ins.map(function (i) { return '<button type="button" class="who" data-act="eding" data-id="' + esc(i.id) + '"><span><b style="font-family:var(--f-b)">' + esc(i.fuente || "Ingreso") + '</b><br><span class="sub">' + esc(i.concepto || i.f) + '</span></span><b>' + peso(i.monto) + '</b></button>'; }).join("") : '<p class="sub">Aún no hay ingresos este mes.</p>') + '<button type="button" class="btn g" data-act="adding" style="width:100%;margin-top:10px">+ Anotar ingreso</button></section>';
  var bar = function (xs) { var t = xs.reduce(function (s, x) { return s + Math.max(0, x[1]); }, 0) || 1; return '<div class="split">' + xs.filter(function (x) { return x[1] > 0; }).map(function (x) { return '<span style="width:' + (100 * x[1] / t) + '%;background:' + x[2] + '">' + (x[1] / t > .12 ? pct(x[1] / t) : "") + '</span>'; }).join("") + '</div><div class="legend">' + xs.map(function (x) { return '<span><i style="background:' + x[2] + '"></i>' + x[0] + ' ' + corto(x[1]) + '</span>'; }).join("") + '</div>'; };
  h += '<section class="card"><details class="more"><summary>Fijo o variable, necesidad o deseo</summary><h2 style="margin-top:8px">Fijo o variable</h2>' + bar([["Fijo", a.fijo, "#2A78D6"], ["Variable", a.vari, "#0B6E4F"]]) + '<h2 style="margin-top:16px">Necesidad o deseo</h2>' + bar([["Necesidad", a.nec.Necesidad, "#3B7A8C"], ["Deseo", a.nec.Deseo, "#B8406F"], ["Sin marcar", a.cons - a.nec.Necesidad - a.nec.Deseo, "#9AA0A6"]]) + '<p class="sub">«Sin marcar» son giros, transferencias sin detalle y lo sin clasificar. Incluye viajes y eventos.</p></details></section>';
  var med = Object.keys(a.med).map(function (k) { return [k, a.med[k]]; }).sort(function (x, y) { return y[1] - x[1]; }), tm = med.reduce(function (s, x) { return s + x[1]; }, 0) || 1, tc = med.filter(function (x) { return /crédito/.test(x[0]); }).reduce(function (s, x) { return s + x[1]; }, 0);
  if (med.length) h += '<section class="card"><h2>Medios de pago</h2><p class="sub">' + pct(tc / tm) + ' con tarjeta de crédito, que suma puntos.</p><div class="rows" style="margin-top:8px">' + med.map(function (x) { return '<div class="bar"><span class="n">' + esc(x[0]) + '</span><span class="a">' + peso(x[1]) + '</span><span class="t"><i style="width:' + (100 * x[1] / med[0][1]).toFixed(1) + '%;background:var(--est)"></i></span></div>'; }).join("") + '</div></section>';
  var com = Object.keys(a.top).map(function (c) { return [c, a.top[c]]; }).sort(function (x, y) { return y[1] - x[1]; }).slice(0, 8);
  if (com.length) h += '<section class="card"><h2>Dónde más gastaste</h2><div class="scroll"><table class="tbl"><tbody>' + com.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + peso(x[1]) + '</td></tr>'; }).join("") + '</tbody></table></div></section>';
  var fuera = rows().filter(function (r) { return r.f.slice(0, 7) === ST.mes && !consumo(r) && r.nat !== "Financiero"; }).sort(ord);
  return h + '<section class="card"><details class="more"><summary>Aporte a Hogar, inversiones y compras para terceros del mes (' + fuera.length + ')</summary>' + fuera.map(mvHtml).join("") + '</details></section>';
}
function vAju() {
  var h = apCard() + hAjustes() + '<section class="card"><h2>Conexión con la planilla</h2><p class="sub" id="syncmsg"></p>';
  if (conn) h += '<div class="two" style="margin-top:10px"><button type="button" class="btn g" data-act="sync">Sincronizar ahora</button><button type="button" class="btn g" data-act="dolar">Actualizar dólar</button></div><p class="sub" style="margin-top:8px">Dólar en la planilla: ' + (tcUsd() ? "$" + NF.format(tcUsd()) : "sin dato") + '.</p>';
  h += '<details class="more"' + (conn ? "" : " open") + '><summary>' + (conn ? "Cambiar conexión" : "Conectar") + '</summary><p class="sub">Lo más simple es abrir en este celular el enlace que te llega con «enviarEnlace». También puedes pegar la URL (termina en /exec) y la clave.</p><input id="c-url" placeholder="https://script.google.com/…/exec" autocomplete="off" style="margin-top:8px"><input id="c-key" placeholder="Clave" autocomplete="off" style="margin-top:8px"><button type="button" class="btn" data-act="conectar" style="width:100%;margin-top:8px">Conectar</button></details></section>';
  h += '<section class="card"><h2>Importar desde Claude</h2><p class="sub" style="overflow-wrap:anywhere">Pega el bloque que te entrego al revisar la cartola. Líneas aceptadas:<br>G|fecha|comercio|categoría|subcategoría|medio|total|mi parte|por cobrar|con quién|evento (G+ agrega sin revisar duplicados)<br>C|id|mes (conciliado) · E|id|campo|valor (corrige) · X|id (borra) · K|mes|medio|cartola|app|nota<br>I|fecha|fuente|concepto|bruto|retención|líquido|nota<br>R|fecha|monto|quién|nota</p><textarea id="imp" rows="4" style="margin-top:8px" placeholder="G|2026-12-03|ARTE VEGETAL|Alimentación|Almuerzos y colaciones|Tarjeta de crédito nacional|6690|6690|0"></textarea><button type="button" class="btn" data-act="imp" style="width:100%;margin-top:8px">Importar</button><p class="sub" id="impmsg" style="margin-top:6px">'+esc(ST.impmsg)+'</p></section>';
  h += '<section class="card"><h2>Bolsillos y categorías</h2>' + ALL.map(function (k) {
    var cs = S.cat.filter(function (c) { return BKEY[c.bolsillo] === k; }), gs = []; cs.forEach(function (c) { if (gs.indexOf(c.categoria) < 0) gs.push(c.categoria); });
    return '<details class="more"><summary><span style="color:' + BCOL(k) + '">' + BOL[k] + '</span>&nbsp;<span class="sub">· ' + cs.length + ' subcategorías</span></summary><ul class="sub" style="margin:0 0 10px;padding-left:18px">' + gs.map(function (g) { return '<li><b>' + esc(g) + '</b>: ' + cs.filter(function (c) { return c.categoria === g; }).map(function (c) { return esc(c.subcategoria) + (c.reparto ? " (con Pau por defecto)" : ""); }).join(", ") + '</li>'; }).join("") + '</ul></details>';
  }).join("") + '<p class="sub">Para agregar o cambiar categorías, edita la hoja «Categorias» de la planilla; la app las trae al sincronizar.</p></section>';
  var cn = S.con.slice().sort(function (x, y) { return String(y.periodo) < String(x.periodo) ? -1 : 1; }).slice(0, 12);
  if (cn.length) h += '<section class="card"><h2>Cartolas conciliadas</h2><div class="scroll"><table class="tbl"><thead><tr><th>Mes</th><th>Medio</th><th>Estado</th></tr></thead><tbody>' + cn.map(function (c) { return '<tr><td>' + esc(c.periodo) + '</td><td style="white-space:normal">' + esc(c.medio) + '</td><td>' + esc(c.estado) + '</td></tr>'; }).join("") + '</tbody></table></div></section>';
  return h + '<p class="sub" style="margin:14px 2px">Gastos ' + VERSION + '</p>';
}


/* ===================== Versión 1.1.0 (18 dic 2026) ===================== */

/* ---------- Apariencia: tema, tamaño de letra y tipografía (en este celular) ---------- */
var AP_KEY = "gastos.apariencia", AP_Z = { s: 0.92, m: 1, l: 1.12, xl: 1.25 };
function apGet() { var a = lsJson(AP_KEY, {}) || {}; return { tema: a.tema || "auto", letra: AP_Z[a.letra] ? a.letra : "m", fuente: a.fuente || "atkinson" }; }
function apApply() {
  var a = apGet(), r = document.documentElement;
  if (a.tema === "claro") r.setAttribute("data-theme", "light"); else if (a.tema === "oscuro") r.setAttribute("data-theme", "dark"); else r.removeAttribute("data-theme");
  r.setAttribute("data-font", a.fuente);
  r.style.zoom = a.letra === "m" ? "" : String(AP_Z[a.letra]);
  var dark = a.tema === "oscuro" || (a.tema === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  var mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute("content", dark ? "#0D1512" : "#0B6E4F");
}
try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { apApply(); }); } catch (e) { }
apApply();
function apCard() {
  var a = apGet();
  var seg = function (k, ops) { return '<div class="seg ap">' + ops.map(function (o) { return '<button type="button" data-act="ap" data-k="' + k + '" data-x="' + o[0] + '" aria-pressed="' + (a[k] === o[0]) + '"' + (o[2] ? ' style="' + o[2] + '"' : "") + ">" + o[1] + "</button>"; }).join("") + "</div>"; };
  return '<section class="card"><h2>Apariencia</h2><p class="sub">Se guarda en este celular.</p>' +
    '<div class="lab">Tema</div>' + seg("tema", [["auto", "Automático"], ["claro", "Claro"], ["oscuro", "Oscuro"]]) +
    '<p class="sub" style="margin-top:6px">Automático usa el modo claro u oscuro que tenga el celular.</p>' +
    '<div class="lab">Tamaño de letra</div>' + seg("letra", [["s", "Chica", "font-size:12.5px"], ["m", "Normal"], ["l", "Grande", "font-size:15px"], ["xl", "Muy grande", "font-size:15.5px"]]) +
    '<div class="lab">Tipografía</div>' + seg("fuente", [["atkinson", "Legible", "font-family:'Atkinson Hyperlegible'"], ["onest", "Onest", "font-family:Onest"], ["sistema", "Del celular", "font-family:system-ui,sans-serif"]]) +
    '<div class="ap-prev"><b class="num">$1.234.567</b><span>Café y panadería · Tarjeta de crédito nacional</span></div>' +
    '<p class="sub" style="margin-top:8px">«Legible» es Atkinson Hyperlegible, hecha para distinguir bien números y letras parecidas. «Onest» es más redondeada.</p></section>';
}

/* ---------- Gastos anotados dos veces ---------- */
var REP_GEN = { compra: 1, pago: 1, del: 1, los: 1, las: 1, con: 1, para: 1, santiago: 1, merpago: 1, mercadopago: 1, payu: 1, tuu: 1, sumup: 1, transferencia: 1, ltda: 1, spa: 1 };
function repToks(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(function (t) { return t.length > 2 && !REP_GEN[t]; }); }
/* Solo compara si al menos uno se anotó en la app: lo que viene de la cartola es del banco y no se repite */
function repScore(x, y) {
  if (!x || !y || (x.id && String(x.id) === String(y.id))) return 0;
  var fx = x.fuente || "App", fy = y.fuente || "App";
  if (fx !== "App" && fy !== "App") return 0;
  var a = n0(x.total_clp || x.total), b = n0(y.total_clp || y.total), hi = Math.max(a, b), df = Math.abs(a - b);
  if (hi < 2000) return 0;
  var d = Math.abs(Math.round((fdate(String(x.fecha).slice(0, 10)) - fdate(String(y.fecha).slice(0, 10))) / 864e5));
  if (d > (fx !== fy ? 2 : 0)) return 0;
  var am;
  if (df === 0) am = 3; else if (df <= Math.max(100, 0.015 * hi)) am = 2; else if ((a % 500 === 0 || b % 500 === 0) && df <= Math.max(300, 0.05 * hi)) am = 2; else return 0;
  var s = am + (d === 0 ? 2 : d === 1 ? 1 : 0) + (x.medio === y.medio ? 1 : 0) + (x.subcategoria === y.subcategoria ? 1 : 0);
  var tx = repToks(x.comercio), ty = repToks(y.comercio);
  if (tx.length && ty.length) s += tx.some(function (t) { return ty.indexOf(t) >= 0; }) ? 1 : -1;
  return s;
}
function repKey(a, b) { a = String(a); b = String(b); return a < b ? a + "|" + b : b + "|" + a; }
var REPc = null;
function repPares() {
  if (REPc) return REPc;
  var desde = iso(new Date(Date.now() - 60 * 864e5)), no = pref.noRep || [], out = [];
  var L = S.gas.filter(function (g) { return String(g.fecha).slice(0, 10) >= desde; });
  for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) {
    var s = repScore(L[i], L[j]);
    if (s >= 5 && no.indexOf(repKey(L[i].id, L[j].id)) < 0) out.push({ a: L[i], b: L[j], s: s });
  }
  REPc = out.sort(function (p, q) { return q.s - p.s; });
  return REPc;
}
function repCandidatos(d) { return S.gas.filter(function (g) { return repScore(d, g) >= 5; }).slice(0, 2); }
function repFila(g, borrar) {
  return '<div class="rep-r"><div class="grow"><b>' + esc(g.comercio || g.subcategoria) + '</b><span class="sub">' + esc(String(g.fecha).slice(8, 10) + " " + MES[+String(g.fecha).slice(5, 7) - 1].slice(0, 3)) + " · " + esc(g.subcategoria) + " · " + (g.fuente === "Cartola" ? "de la cartola" : g.fuente === "Hogar" ? "viene de Hogar" : "anotado en la app") + '</span></div><b class="num">' + peso(n0(g.total_clp || g.total)) + "</b>" +
    (borrar ? '<button type="button" class="btn g sm" data-act="rep-del" data-id="' + esc(g.id) + '">Borrar</button>' : "") + "</div>";
}
function repBol(g) { return BKEY[info(g.categoria, g.subcategoria).bolsillo] || ""; }
function repCard(b) {
  var P = repPares().filter(function (p) { return !b || repBol(p.a) === b || repBol(p.b) === b; }); if (!P.length) return "";
  return '<section class="card rep"><h2>¿Anotado dos veces? <span class="cnt">' + P.length + '</span></h2><p class="sub">Se parecen mucho: mismo monto (o redondeado), mismo día y comercio parecido. Si es el mismo gasto, borra uno; si no, márcalo y no vuelve a aparecer.</p>' +
    P.slice(0, 3).map(function (p) { return '<div class="rep-p">' + repFila(p.a, true) + repFila(p.b, true) + '<button type="button" class="lnk" data-act="rep-no" data-k="' + esc(repKey(p.a.id, p.b.id)) + '">No es repetido</button></div>'; }).join("") + "</section>";
}
function repAviso(c) {
  return '<div class="rep-av" role="alert"><p class="t">¿Ya estaba anotado?</p><p class="sub">Se parece a ' + (c.length > 1 ? "estos gastos" : "este gasto") + ":</p>" + c.map(function (g) { return repFila(g, false); }).join("") +
    '<div class="btns"><button type="button" class="btn" data-act="rep-skip">Es el mismo, no guardar</button><button type="button" class="btn g" data-act="rep-ok">Es otro gasto, guardar</button></div></div>';
}

/* ---------- Lo que te deben, gasto por gasto ---------- */
var PENDc = null;
function pendMap() {
  if (PENDc) return PENDc;
  PENDc = {};
  personas().forEach(function (q) { estado(q).pend.forEach(function (c) { PENDc[c.r.id] = c.falta; }); });
  return PENDc;
}
function chipCobro(r) {
  if (!(r.pc > 0)) return "";
  var f = pendMap()[r.id];
  return f > 0 ? '<small class="st pend">' + esc(r.q) + (r.q === "Amigos" || r.q === "Compañeros" || r.q === "Otros" ? " deben " : " debe ") + peso(f) + "</small>" : '<small class="st ok">' + esc(r.q) + " ya pagó</small>";
}
ST.pick = {};
/* con Hogar conectado, lo de Pau se lleva allá; aquí queda solo lo que no está en Hogar */
function cuentas() {
  var h = HL(), E = h ? enlaces() : null;
  return personas().map(function (q) { var e = estado(q); if (q === "Pau" && h) { var p = e.pend.filter(function (c) { return !E.g[c.r.id]; }); e = { pend: p, saldo: p.reduce(function (s, c) { return s + c.falta; }, 0) }; } return { q: q, e: e }; }).filter(function (x) { return (x.q === "Pau" && !h) || Math.abs(x.e.saldo) > 0; });
}
function cobroCard() {
  var es = cuentas(), hp0 = hPend();
  var tot = es.reduce(function (s, x) { return s + Math.max(0, x.e.saldo); }, 0) + (hp0 ? Math.max(0, hp0.net) : 0), a = aggC(ST.mes), mesq = {};
  ALL.forEach(function (k) { Object.keys(a.pcq[k]).forEach(function (q) { mesq[q] = (mesq[q] || 0) + a.pcq[k][q]; }); });
  var h = '<section class="card pauc" id="cobros"><h2>Te deben</h2><p class="big">' + peso(tot) + '</p><p class="sub">' + (Object.keys(mesq).length ? "Este mes pusiste por otros " + peso(Object.keys(mesq).reduce(function (s, q) { return s + mesq[q]; }, 0)) + ": " + Object.keys(mesq).map(function (q) { return q + " " + corto(mesq[q]); }).join(", ") + "." : "Este mes no pusiste plata por otros.") + "</p>";
  h += hCobro();
  es.forEach(function (x) {
    var s = x.e.saldo, pend = x.e.pend.slice().reverse(), ab = ST.cobroAbierto === x.q;
    h += '<details class="more"' + (ab ? " open" : "") + ' data-q="' + esc(x.q) + '"><summary style="justify-content:space-between;border-top:1px solid var(--line)"><span>' + esc(x.q) + (x.q === "Pau" && hp0 ? ", fuera de Hogar" : "") + (pend.length ? ' <span class="sub">· ' + pend.length + (pend.length === 1 ? " gasto" : " gastos") + "</span>" : "") + '</span><b class="num">' + (s < 0 ? "a favor " + peso(-s) : peso(s)) + "</b></summary>";
    if (!pend.length) { h += '<p class="sub" style="margin:0 0 8px">Nada pendiente.</p></details>'; return; }
    var sel = pend.filter(function (c) { return ST.pick[c.r.id]; }), sum = sel.reduce(function (t, c) { return t + c.falta; }, 0);
    h += '<p class="sub" style="margin:0 0 6px">Marca lo que ya te pagó (o lo que se saldó en Hogar) y regístralo de una vez.</p>';
    h += pend.map(function (c) { var on = !!ST.pick[c.r.id]; return '<label class="pq"><input type="checkbox" class="pk" data-id="' + esc(c.r.id) + '"' + (on ? " checked" : "") + '><span class="grow"><b>' + esc(c.r.c || c.r.s) + '</b><span class="sub">' + esc(+c.r.f.slice(8) + " " + MES[+c.r.f.slice(5, 7) - 1].slice(0, 3)) + " · " + esc(c.r.s) + '</span></span><b class="num">' + peso(c.falta) + "</b></label>"; }).join("");
    h += '<button type="button" class="lnk" data-act="pk-all" data-q="' + esc(x.q) + '" data-on="' + (sel.length < pend.length ? 1 : 0) + '">' + (sel.length < pend.length ? "Marcar los " + pend.length : "Desmarcar todos") + "</button>";
    if (sel.length) h += '<div class="pk-bar"><p><b>' + sel.length + (sel.length === 1 ? " marcado" : " marcados") + " · " + peso(sum) + '</b></p><div class="two"><button type="button" class="btn p" data-act="pk-pago" data-q="' + esc(x.q) + '" data-m="Transferencia">Me lo transfirió</button><button type="button" class="btn g" data-act="pk-pago" data-q="' + esc(x.q) + '" data-m="Hogar">Se saldó en Hogar</button></div></div>';
    h += "</details>";
  });
  return h + '<details class="more"><summary>Registrar un pago por monto</summary><form id="fpau"><div class="two"><select id="pq" aria-label="Quién te pagó">' + personas().map(function (q) { return "<option>" + esc(q) + "</option>"; }).join("") + '</select><input id="pf" type="date" value="' + hoy() + '" aria-label="Fecha"></div><input id="pm" inputmode="numeric" placeholder="Monto que te transfirió" aria-label="Monto que te transfirió" style="margin-top:8px"><button class="btn p" style="width:100%;margin-top:8px">Registrar pago recibido</button></form><p class="sub" style="margin-top:6px">Un pago por monto cubre primero los gastos más antiguos.</p></details></section>';
}

/* ---------- Comparación justa: lo que llevas contra lo normal al mismo día ---------- */
function acum(m, b, dia) { var d = aggC(m).dia[b] || {}, t = 0; for (var k = 1; k <= dia; k++) t += d[k] || 0; return t; }
function altura(m, b) {
  var esHoy = m === hoy().slice(0, 7), dia = esHoy ? +hoy().slice(8) : diasMes(m), cur = acum(m, b, dia), alt = [], full = [];
  for (var k = 1; k <= 3; k++) { var pm = addMes(m, -k), a = aggC(pm); if (!(a.cons > 0)) continue; alt.push(acum(pm, b, Math.min(dia, diasMes(pm)))); full.push(acum(pm, b, diasMes(pm))); }
  if (!alt.length) return { cur: cur, n: 0, esHoy: esHoy, dia: dia };
  var av = alt.reduce(function (s, x) { return s + x; }, 0) / alt.length, fv = full.reduce(function (s, x) { return s + x; }, 0) / full.length;
  return { cur: cur, n: alt.length, alt: av, full: fv, proj: cur + Math.max(0, fv - av), esHoy: esHoy, dia: dia };
}
function vsTxt(al, total) {
  if (!al.n) return "Sin meses anteriores para comparar";
  if (!al.esHoy) return (total >= al.full ? "+" : "") + pct(total / al.full - 1) + " frente a tu promedio (" + corto(al.full) + ")";
  if (!(al.alt > 0)) return "Lo normal a esta altura es casi nada";
  return (al.cur >= al.alt ? "+" : "") + pct(al.cur / al.alt - 1) + " frente a lo normal al día " + al.dia + " (" + corto(al.alt) + ") · cerraría en ~" + corto(Math.round(al.proj / 1000) * 1000);
}

/* ---------- En resumen: avisos con acción ---------- */
function rachaApp() {
  var dias = {}; S.gas.forEach(function (g) { if ((g.fuente || "App") === "App") dias[String(g.fecha).slice(0, 10)] = 1; });
  var d = new Date(), n = 0; if (!dias[iso(d)]) d.setDate(d.getDate() - 1);
  while (dias[iso(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function resumenCard() {
  if (ST.mes !== hoy().slice(0, 7)) return "";
  var it = [], es = cuentas().filter(function (x) { return x.e.saldo > 0 && x.e.pend.length; });
  es.forEach(function (x) {
    var viejo = x.e.pend[0].r.f, dias = Math.round((fdate(hoy()) - fdate(viejo)) / 864e5);
    if (x.e.saldo >= 20000 || dias > 30) it.push(["warn", "<b>" + esc(x.q) + debe(x.q) + peso(x.e.saldo) + "</b> en " + x.e.pend.length + (x.e.pend.length === 1 ? " gasto" : " gastos") + "; el más antiguo es del " + (+viejo.slice(8)) + " " + MES[+viejo.slice(5, 7) - 1].slice(0, 3) + ". Si algunos ya se saldaron (también en Hogar), márcalos.", '<button type="button" class="btn g sm" data-act="ir-cobro" data-q="' + esc(x.q) + '">Revisar</button>']);
  });
  var rp = repPares().length;
  if (rp) it.push(["warn", "Hay <b>" + rp + (rp === 1 ? " gasto que parece anotado dos veces" : " gastos que parecen anotados dos veces") + "</b>.", '<button type="button" class="btn g sm" data-act="ir-rep">Revisar</button>']);
  var a = aggC(ST.mes);
  if (a.npc) it.push(["info", "Tienes <b>" + a.npc + " movimientos por clasificar</b> este mes.", '<button type="button" class="btn g sm" data-v="pcl">Clasificar</button>']);
  /* lo que más se aleja de lo normal a esta altura del mes */
  var dia = +hoy().slice(8), peor = null;
  Object.keys(a.sub).forEach(function (k) {
    var c = CI()[k]; if (!c || BKEY[c.bolsillo] === "via" || BKEY[c.bolsillo] === "pcl") return;
    var cur = 0, al = [], n = 0;
    rows().forEach(function (r) { if (r.g + "|" + r.s === k && r.f.slice(0, 7) === ST.mes && consumo(r)) cur += r.mi; });
    for (var j = 1; j <= 3; j++) { var pm = addMes(ST.mes, -j); if (!(aggC(pm).cons > 0)) continue; n++; var t = 0; rows().forEach(function (r) { if (r.g + "|" + r.s === k && r.f.slice(0, 7) === pm && +r.f.slice(8) <= dia && consumo(r)) t += r.mi; }); al.push(t); }
    if (!n) return; var av = al.reduce(function (s, x) { return s + x; }, 0) / n, ex = cur - av;
    if (ex >= 20000 && cur >= av * 1.4 && (!peor || ex > peor.ex)) peor = { k: k, cur: cur, av: av, ex: ex };
  });
  if (peor) it.push(["info", "<b>" + esc(sNom(peor.k)) + "</b> va en " + peso(peor.cur) + ", " + corto(peor.ex) + " más que lo normal a esta altura del mes.", ""]);
  /* gastos chicos que se repiten */
  var fr = {}; rows().forEach(function (r) { if (r.f.slice(0, 7) === ST.mes && consumo(r) && r.mi > 0 && r.t <= 6000 && r.c) { var k2 = r.c.toLowerCase(); fr[k2] = fr[k2] || { c: r.c, n: 0, t: 0 }; fr[k2].n++; fr[k2].t += r.mi; } });
  var hor = Object.keys(fr).map(function (k3) { return fr[k3]; }).filter(function (x) { return x.n >= 5; }).sort(function (x, y) { return y.t - x.t; })[0];
  if (hor) it.push(["info", "<b>" + esc(hor.c) + "</b>: " + hor.n + " veces este mes, " + peso(hor.t) + " en total. A este ritmo son unos " + corto(hor.t / dia * 30) + " al mes.", ""]);
  var n = rachaApp();
  if (n >= 2) it.push(["ok", "Llevas <b>" + n + " días seguidos</b> anotando en la app.", ""]);
  if (!it.length) return "";
  return '<section class="card resumen"><h2>En resumen</h2>' + it.slice(0, 5).map(function (x) { return '<div class="rs-i"><span class="rs-d ' + x[0] + '"></span><div class="grow"><p>' + x[1] + "</p>" + (x[2] ? '<div class="rs-b">' + x[2] + "</div>" : "") + "</div></div>"; }).join("") + "</section>";
}

/* ---------- gráficos ---------- */
var RO = {};
function obs(id, fn) { var s = $(id); if (!s) return; if (RO[id]) RO[id].disconnect(); RO[id] = new ResizeObserver(function () { if (!s.isConnected || s.clientWidth < 60) return; fn(s, s.clientWidth, s.clientHeight); }); RO[id].observe(s); }
function drawCurva(id, b) {
  obs(id, function (s, W, H) {
    var a = aggC(ST.mes), dia = a.dia[b], n = diasMes(ST.mes), p = b === "via" ? null : prom(ST.mes, function (x) { return b === "all" ? x.corr : x.b[b]; });
    var fin = ST.mes === hoy().slice(0, 7) ? +hoy().slice(8) : n;
    var acc = 0, lo = 0, pts = [[0, 0]];
    for (var d = 1; d <= fin; d++) { acc += dia[d] || 0; lo = Math.min(lo, acc); pts.push([d, acc]); }
    var top = Math.max(acc, p || 0, 1) * 1.1, L = 4, Rm = 60, T = 8, B = 20;
    var x = function (d) { return L + (W - L - Rm) * d / n; }, y = function (v) { return T + (H - T - B) * (top - v) / (top - lo); };
    var g = "";
    if (p > 0) g += '<line x1="' + x(0) + '" y1="' + y(0) + '" x2="' + x(n) + '" y2="' + y(p) + '" stroke="currentColor" stroke-opacity=".6" stroke-width="2" stroke-dasharray="5 5"/><text x="' + (x(n) + 6) + '" y="' + (y(p) + 4) + '" font-size="12.5" fill="currentColor" fill-opacity=".9">ritmo</text><text x="' + (x(n) + 6) + '" y="' + (y(p) + 18) + '" font-size="12.5" fill="currentColor" fill-opacity=".9">normal</text>';
    var path = pts.map(function (q, i) { return (i ? "L" : "M") + x(q[0]).toFixed(1) + " " + y(q[1]).toFixed(1); }).join("");
    g += '<path d="' + path + "L" + x(fin).toFixed(1) + " " + y(0) + "L" + x(0) + " " + y(0) + 'Z" fill="currentColor" fill-opacity=".16"/><path d="' + path + '" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>';
    g += '<circle cx="' + x(fin) + '" cy="' + y(acc) + '" r="5" fill="currentColor"/>';
    [1, 10, 20, n].forEach(function (d) { g += '<text x="' + x(d) + '" y="' + (H - 4) + '" font-size="12" text-anchor="middle" fill="currentColor" fill-opacity=".8">' + d + '</text>'; });
    s.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + g + '</svg>';
  });
}

/* ---------- formulario de gasto ---------- */
function monto() { var e = $("f-monto"); if (!e) return 0; return ST.form && ST.form.usd ? numD(e.value) : num(e.value); }
function totalClp() { var F = ST.form, t = monto(); return F && F.usd ? Math.round(t * (F.tc || tcUsd() || 0)) : t; }
function topCat(b) {
  var c = {}, lim = addMes(hoy().slice(0, 7), -2);
  rows().forEach(function (r) { if (r.f >= lim && r.b === b && r.mi > 0) { var k = r.g + "|" + r.s; c[k] = (c[k] || 0) + 1; } });
  var ks = Object.keys(c).sort(function (x, y) { return c[y] - c[x]; });
  if (ks.length && CI()[ks[0]]) return ks[0];
  var cs = catsDe(b); return cs.length ? cs[0].categoria + "|" + cs[0].subcategoria : "";
}
function repDe(key) { var c = CI()[key]; return c && c.reparto ? 1 : 0; }
function abrirForm(r, plantilla) {
  var base = r || plantilla, pcl = base && base.b === "pcl";
  var b = base && !pcl ? base.b : base ? "" : (FORMB.indexOf(ST.v) >= 0 ? ST.v : "com");
  if (base && !pcl && FORMB.indexOf(b) < 0) b = "hog";
  var cat = base ? (pcl ? "" : base.g + "|" + base.s) : topCat(b);
  var sh = r ? r.pc > 0 : !!repDe(cat), half = r ? (r.pc > 0 && Math.abs(r.mi * 2 - r.t) <= 1) : sh;
  var med = base ? base.m : (pref.medio && medios().indexOf(pref.medio) >= 0 ? pref.medio : medios()[0]);
  var usd = r ? r.raw.moneda === "USD" : medioMoneda(med) === "USD";
  ST.form = { id: r ? r.id : null, b: b, cat: cat, pcl: pcl, sh: sh, half: half, q: r && r.pc > 0 ? r.q : "Pau", mi: r && r.pc > 0 ? r.mi : 0, ev: r ? r.e : (ST.v === "via" && ST.ev ? ST.ev : ""), usd: usd, tc: r && usd ? n0(r.raw.tc) : 0, med: med };
  var valor = base ? (usd && r ? String(n0(r.raw.total)).replace(".", ",") : base.t > 0 ? (usd ? "" : "$" + NF.format(plantilla && !r ? base.t : base.t)) : "") : "";
  if (r && !usd) valor = r.t !== 0 ? "$" + NF.format(Math.abs(r.t)) : "";
  var sheet = $("sheet");
  sheet.innerHTML = '<div class="pane" role="dialog" aria-modal="true" aria-labelledby="fttl"><div class="fhead"><h2 id="fttl">' + (r ? "Editar movimiento" : "Anotar gasto") + '</h2><button type="button" class="xb" data-act="close" aria-label="Cerrar">✕</button></div><form id="fg"><input id="f-monto" class="amt" inputmode="' + (usd ? "decimal" : "numeric") + '" placeholder="' + (usd ? "US$ 0" : "$0") + '" aria-label="Monto pagado" autocomplete="off" value="' + esc(valor) + '"><p class="sub" id="f-tc" style="text-align:center;margin-top:4px"></p><div id="f-body"></div>' +
    '<div class="two" style="margin-top:12px"><label class="lab" style="margin:0">Fecha<input id="f-fecha" type="date" value="' + esc(r ? r.f : hoy()) + '"></label><label class="lab" style="margin:0">Medio<select id="f-med">' + medios().concat(medios().indexOf(med) < 0 ? [med] : []).map(function (m) { return '<option' + (m === med ? " selected" : "") + '>' + esc(m) + '</option>'; }).join("") + '</select></label></div>' +
    '<div class="chips" style="margin-top:6px"><button type="button" class="chip sm" data-act="fecha" data-d="0">Hoy</button><button type="button" class="chip sm" data-act="fecha" data-d="1">Ayer</button></div>' +
    '<label class="lab" style="display:grid;gap:6px">¿Qué fue? (opcional)<input id="f-com" maxlength="60" value="' + esc(base ? base.c : "") + '" list="coms" autocomplete="off"><datalist id="coms"></datalist></label>' +
    '<label class="lab" style="display:grid;gap:6px">Nota (opcional)<input id="f-nota" maxlength="120" value="' + esc(r ? r.n : "") + '"></label>' +
    '<div id="f-rep"></div><div class="acts" id="f-acts"><button class="btn">' + (r ? "Guardar cambios" : "Guardar") + '</button>' + (r ? '<button type="button" class="btn d" data-act="del" data-id="' + esc(r.id) + '">Borrar</button>' : '<button type="button" class="btn g" data-act="close">Cancelar</button>') + '</div>' + (r ? '' : '<button type="button" class="lnk otro" data-act="save-otro">Guardar y anotar otro</button>') + '<p class="sub" id="f-err" style="color:var(--warn);margin-top:6px"></p></form></div>';
  sheet.hidden = false; cuerpo(); refrescaParte();
  var hx0 = r && hid(r.id) && hdat() ? HG.movs.filter(function (y) { return y.id === hid(r.id); })[0] : null;
  if (hx0) { var av = document.createElement("p"); av.className = "hint"; av.style.margin = "8px 0 0"; av.textContent = hx0.paga === "pau" ? "Lo pagó y anotó Pau en Hogar: el monto y la fecha se cambian allá. Aquí puedes ajustar categoría y nota." : "También está en Hogar: si cambias el monto o la fecha, se actualiza en las dos apps."; $("f-monto").insertAdjacentElement("afterend", av); if (hx0.paga === "pau") { $("f-monto").readOnly = true; $("f-fecha").readOnly = true; var sw = document.querySelector("#f-body .sw"); if (sw) sw.hidden = true; } }
  if (r) pagCampo(r, hx0);
  setTimeout(function () { if (!r) { var i = $("f-monto"); if (i) i.focus(); } }, 60);
}
/* al editar algo compartido: ¿ya se pagó? Se puede marcar o desmarcar sin borrar el gasto */
function pagEstado(r, x) {
  if (x) return hLista(x);
  return !estado(r.q).pend.some(function (c) { return String(c.r.id) === String(r.id); });
}
function pagCampo(r, x) {
  if (!x) { var en = enlaces().g[r.id]; if (en) x = en; }
  var L = HL(), l = x && L ? L.liqDe(L.byId(x.id)) : null, mio = x && x.paga === "pau"; if (!mio && !(r.pc > 0)) return; if (x && (!hcon() || !L || L.dankoViejo(x) || !Math.round(L.debe(x)))) return;
  var ya = pagEstado(r, x), F = ST.form, propio = S.ree.some(function (p) { return String(p.gasto_id) === String(r.id); }); F.pag0 = ya; F.pagX = x ? x.id : "";
  var q = mio ? "Ya le transferí mi parte a Pau" : "Ya me pagó su parte", nq = l ? l.movIds.filter(L.byId).length - 1 : 0, n = nq > 0 ? "Está en una transferencia con " + (nq === 1 ? "otro gasto" : "otros " + nq + " gastos") + ". Si lo desmarcas, solo este vuelve a pendiente." : x ? "Vale en las dos apps." : ya && !propio ? "Se pagó con un abono general de " + r.q + ": se corrige en ese abono, en Estadísticas." : "Desmárcalo si se marcó sin querer.";
  var w = document.createElement("div"); w.innerHTML = '<label class="pq ya"><input type="checkbox" id="f-pag2"' + (ya ? " checked" : "") + (!x && ya && !propio ? " disabled" : "") + '><span class="grow"><b>' + esc(q) + '</b><span class="sub">' + esc(n) + "</span></span></label>"; $("f-body").insertAdjacentElement("afterend", w);
}
/* aplica el cambio; devuelve el texto para el aviso */
function pagCambiar(id, xid, ya, q, monto, fecha) {
  if (!xid) {
    if (ya) put("ree", { id: nuevoId("r"), fecha: hoy(), monto: monto, quien: q, gasto_id: id, medio: "Transferencia", nota: "Marcado al editar" });
    else S.ree.filter(function (p) { return String(p.gasto_id) === String(id); }).forEach(function (p) { del("ree", p.id); });
  } else {
    var L = window.HogarLogica(JSON.parse(JSON.stringify(HG)), hoy()), x = L.byId(xid); if (!x) return "";
    var a = JSON.stringify(L.S.liqs), l; if (ya) { if (L.liqDe(x)) return ""; L.addLiq("gasto", x.id, [x.id], L.montosUno(x, "uno")); } else L.sacarDeLiq(x);
    var ops = [], v = {}; JSON.parse(a).forEach(function (y) { v[y.id] = JSON.stringify(y); });
    L.S.liqs.forEach(function (y) { if (v[y.id] !== JSON.stringify(y)) ops.push({ t: "liq", op: "put", id: y.id, d: y }); delete v[y.id]; });
    Object.keys(v).forEach(function (k) { ops.push({ t: "liq", op: "del", id: k }); });
    hop(ops.concat([{ t: "mov", op: "put", id: x.id, d: x }]));
  }
  return ya ? " Quedó como pagado." : " Volvió a quedar pendiente.";
}
function parte() { var F = ST.form, t = totalClp(); var mi = F.half ? Math.round(t / 2) : Math.min(t, Math.max(0, F.mi)); return { t: t, mi: mi, su: t - mi }; }
function resumenComp() { var F = ST.form, p = parte(); return F.sh && p.t ? "Tu parte " + peso(p.mi) + " · " + F.q + debe(F.q) + peso(p.su) : "Se anota tu parte y lo que te deben"; }
function cuerpo() {
  var F = ST.form, cs = F.b ? catsDe(F.b) : [];
  $("sheet").style.setProperty("--acc", F.b ? "var(--" + F.b + ")" : "var(--pcl)");
  if (F.b && !F.pcl && !cs.some(function (c) { return c.categoria + "|" + c.subcategoria === F.cat; })) F.cat = cs.length ? cs[0].categoria + "|" + cs[0].subcategoria : "";
  var h = (F.pcl ? '<p class="hint" style="margin-top:12px">Este movimiento está por clasificar. Elige su bolsillo y categoría.</p>' : '') + '<div class="lab">Bolsillo</div><div class="seg">' + FORMB.map(function (k) { return '<button type="button" data-act="fb" data-b="' + k + '" aria-pressed="' + (F.b === k) + '" style="' + (F.b === k ? "background:" + BCOL(k) : "") + '">' + FL[k] + '</button>'; }).join("") + '</div>';
  var gs = []; cs.forEach(function (c) { if (gs.indexOf(c.categoria) < 0) gs.push(c.categoria); });
  if (F.b) h += '<div class="lab">Categoría</div>' + gs.map(function (g) { return (gs.length > 1 ? '<p class="sub" style="margin:8px 0 4px">' + esc(g) + '</p>' : '') + '<div class="chips">' + cs.filter(function (c) { return c.categoria === g; }).map(function (c) { var k = c.categoria + "|" + c.subcategoria; return '<button type="button" class="chip" data-act="fk" data-k="' + esc(k) + '" aria-pressed="' + (k === F.cat) + '">' + esc(c.subcategoria) + '</button>'; }).join("") + '</div>'; }).join("");
  if (F.b === "via") h += '<label class="lab" style="display:grid;gap:6px">¿De qué viaje o evento?<input id="f-ev" list="evs" maxlength="50" placeholder="Ej.: Viaje a Brasil" value="' + esc(F.ev) + '"><datalist id="evs">' + eventos().filter(function (o) { return o.ev; }).map(function (o) { return '<option value="' + esc(o.ev) + '">'; }).join("") + '</datalist></label>';
  h += '<div class="sw"><div><b>Compartido</b><p class="sub" id="shsub">' + esc(resumenComp()) + '</p></div><button type="button" class="tg" role="switch" aria-checked="' + F.sh + '" aria-label="Compartido con otra persona" data-act="tsh"></button></div>';
  if (F.sh) {
    var p = parte(), nombres = QUI.concat(F.q && QUI.indexOf(F.q) < 0 && F.q !== "Solo yo" ? [F.q] : []);
    h += '<div class="shbox"><div class="lab" style="margin-top:0">¿Con quién?</div><div class="chips">' + nombres.map(function (q) { return '<button type="button" class="chip p" data-act="fq" data-q="' + esc(q) + '" aria-pressed="' + (F.q === q) + '">' + esc(q) + '</button>'; }).join("") + '</div><div class="two" style="margin-top:10px"><label class="lab" style="margin:0">Tu parte<input id="f-mi" inputmode="numeric" value="' + (p.t ? "$" + NF.format(p.mi) : "") + '"></label><label class="lab" style="margin:0"><span id="f-suL">Parte de ' + esc(F.q) + '</span><input id="f-su" inputmode="numeric" value="' + (p.t ? "$" + NF.format(p.su) : "") + '"></label></div><div class="chips" style="margin-top:8px"><button type="button" class="chip sm" data-act="mitad" aria-pressed="' + F.half + '">50 / 50</button></div></div>';
    if (!F.id && F.q === "Pau" && hdat() && hcon()) { var hf = ($("f-fecha") || {}).value || hoy(), hv = hViaje(hf), hg = F.hg || hGrupo(F.cat, hf); h += '<label class="pq ya"><input type="checkbox" id="f-hog"' + (F.hog !== false ? ' checked' : '') + '><span class="grow"><b>Anotar también en Hogar</b><span class="sub">Pau lo ve allá y no lo anotas dos veces.</span></span></label>' + (F.hog !== false ? '<div class="chips" style="margin:2px 0 6px">' + (hv ? ["viaje"] : []).concat(["comp", "danko", "otros"]).map(function (k) { return '<button type="button" class="chip sm" data-act="hg" data-g="' + k + '" aria-pressed="' + (hg === k) + '">' + esc(k === "viaje" ? "Viaje: " + hv.nombre : HGN[k]) + '</button>'; }).join("") + '</div>' : ''); }
    if (!F.id) h += '<label class="pq ya"><input type="checkbox" id="f-pag"' + (F.pag ? ' checked' : '') + '><span class="grow"><b>Ya me pagó su parte</b><span class="sub">Queda registrado como pagado y no aparece en «Te deben».</span></span></label>';
  }
  $("f-body").innerHTML = h;
}
function refrescaParte(desde) {
  var F = ST.form; if (!F) return;
  var tc = $("f-tc"); if (tc) tc.textContent = F.usd ? (tcUsd() || F.tc ? "Dólar a $" + NF.format(F.tc || tcUsd()) + (monto() ? " · equivale a " + peso(totalClp()) : "") : "No hay dólar en la planilla: actualízalo en Ajustes.") : "";
  if (!F.sh) return;
  var p = parte();
  if (desde !== "mi" && $("f-mi")) $("f-mi").value = p.t ? "$" + NF.format(p.mi) : "";
  if (desde !== "su" && $("f-su")) $("f-su").value = p.t ? "$" + NF.format(p.su) : "";
  var s = $("shsub"); if (s) s.textContent = resumenComp();
}
function nuevoId(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
function guardar() {
  var F = ST.form, tot = monto();
  if (!(tot > 0)) { $("f-err").textContent = "Falta el monto."; return; }
  if (!F.b || !F.cat) { $("f-err").textContent = "Elige un bolsillo y una categoría."; return; }
  var tclp = totalClp(); if (F.usd && !(tclp > 0)) { $("f-err").textContent = "No hay valor del dólar. Actualízalo en Ajustes o cambia el medio."; return; }
  var mi = tclp, pc = 0, q = "Solo yo";
  if (F.sh) { var p = parte(); mi = p.mi; if (p.su > 0) { pc = p.su; q = F.q; } }
  var gs = F.cat.split("|"), ev = F.b === "via" ? (($("f-ev") || {}).value || "").trim() : "";
  var com = ($("f-com").value || "").trim(), fecha = $("f-fecha").value || hoy(), medio = $("f-med").value;
  var ant = F.id ? S.gas.filter(function (x) { return String(x.id) === F.id; })[0] : null;
  var d = { id: F.id || nuevoId("g"), fecha: fecha, comercio: com || gs[1], categoria: gs[0], subcategoria: gs[1], medio: medio, moneda: F.usd ? "USD" : "CLP", total: tot, tc: F.usd ? (F.tc || tcUsd()) : "", total_clp: tclp, mi_parte: mi, con_quien: q, por_cobrar: pc, evento: ev, nota: ($("f-nota").value || "").trim(), fuente: ant ? ant.fuente : "App", conciliado: ant ? ant.conciliado : "" };
  if (!F.id && !F.repOk) { var cand = repCandidatos(d); if (cand.length) { $("f-rep").innerHTML = repAviso(cand); $("f-acts").hidden = true; var ot = document.querySelector(".otro"); if (ot) ot.hidden = true; $("f-rep").scrollIntoView({ block: "nearest" }); return; } }
  pref.medio = medio; ST.mes = fecha.slice(0, 7);
  var msg = F.id ? "Cambios guardados." : "Guardado en " + (F.b === "via" ? "Viajes" : FL[F.b]) + ": " + peso(mi) + (pc ? " (" + q + debe(q) + peso(pc) + ")" : "") + ".";
  if (NAV.indexOf(ST.v) >= 0 && F.b !== "via") ST.v = F.b; else if (F.b === "via" && ST.v !== "est") ST.v = "via";
  var otra = !!F.otra, p2 = $("f-pag2"), cambiaPag = p2 && !p2.disabled && p2.checked !== F.pag0;
  var pagoYa = !F.id && F.sh && F.pag && pc > 0;
  var aHogar = !F.id && F.sh && F.q === "Pau" && pc > 0 && F.hog !== false && hdat() && hcon(), mid = "", extra = "";
  if (aHogar) { mid = Math.random().toString(36).slice(2, 10); d.id = "h-" + mid; }
  cerrar(); put("gas", d);
  if (F.id && hid(F.id)) extra = hEditar(d);
  if (cambiaPag) extra = pagCambiar(d.id, F.pagX, p2.checked, q, pc, fecha);
  if (aHogar) {
    var hx = hMov(mid, d, F); if (HL().esViaje(hx)) { d.evento = hEvento(hx); var cv = hCategoria(hx); if (!/^Viajes/.test(d.categoria)) { d.categoria = cv[0]; d.subcategoria = cv[1]; } put("gas", d); } var hops = [{ t: "mov", op: "put", id: mid, d: hx }];
    if (pagoYa) { var hl = { id: Math.random().toString(36).slice(2, 10), tipo: "gasto", clave: mid, fecha: fecha, movIds: [mid], montos: { pauAPablo: pc } }; hx.liqId = hl.id; hops.unshift({ t: "liq", op: "put", id: hl.id, d: hl }); }
    hop(hops); msg = msg.replace(/\.$/, "") + ". También quedó en Hogar, " + (HL().esViaje(hx) ? "Viaje" : HGN[hx.cat]) + ".";
  } else if (pagoYa) put("ree", { id: nuevoId("r"), fecha: fecha, monto: pc, quien: q, gasto_id: d.id, medio: "Transferencia", nota: "Pagado al anotar" });
  aprender(d, F); aviso(pagoYa ? msg.replace(/ \([^)]*\)/, "") + " " + q + " ya pagó su parte." : msg + extra);
  if (otra) abrirForm(null);
}
/* cada comercio que clasificas queda como regla, para clasificar solo la próxima vez */
function aprender(d, F) {
  var pat = String(d.comercio || "").toUpperCase().replace(/\s+/g, " ").trim();
  if (pat.length < 4 || pat === String(d.subcategoria).toUpperCase()) return;
  var ex = S.rul.filter(function (x) { return x.patron === pat; })[0];
  if (ex && ex.categoria === d.categoria && ex.subcategoria === d.subcategoria) return;
  put("rul", { patron: pat, categoria: d.categoria, subcategoria: d.subcategoria, con_quien: "", pct_mia: "", nota: "Aprendida en la app" });
}
function sugerir(txt) {
  var F = ST.form; if (!F || F.id) return;
  var u = String(txt || "").toUpperCase().replace(/\s+/g, " ").trim(); if (u.length < 3) return;
  var r = S.rul.filter(function (x) { return u.indexOf(x.patron) >= 0 || (u.length >= 4 && x.patron.indexOf(u) === 0); }).sort(function (a, b) { return b.patron.length - a.patron.length; })[0];
  if (!r) return; var c = CI()[r.categoria + "|" + r.subcategoria]; if (!c || !BKEY[c.bolsillo] || BKEY[c.bolsillo] === "pcl") return;
  F.b = BKEY[c.bolsillo]; F.pcl = false; F.cat = r.categoria + "|" + r.subcategoria;
  var hc = histComp(u);
  if (hc) { F.sh = true; F.q = hc.q; F.half = Math.abs(hc.pct - 50) < 1; if (!F.half) F.mi = Math.round(totalClp() * hc.pct / 100); }
  else { F.sh = !!repDe(F.cat); F.half = F.sh; F.q = "Pau"; F.pag = false; }
  var com = $("f-com").value; cuerpo(); refrescaParte(); $("f-com").value = com;
}
/* lo compartido se propone solo si las últimas veces de ese mismo gasto fueron compartidas (al menos 3 de las últimas 5) */
function histComp(u) {
  var L = rows().filter(function (r) { return (r.raw.fuente || "App") === "App" && String(r.c || "").toUpperCase().replace(/\s+/g, " ").trim() === u; }).sort(function (a, b) { return a.f < b.f ? 1 : -1; }).slice(0, 5);
  var sh = L.filter(function (r) { return r.pc > 0; });
  if (L.length < 2 || sh.length * 2 <= L.length || (L.length >= 3 && sh.length < 3)) return null;
  var cq = {}; sh.forEach(function (r) { cq[r.q] = (cq[r.q] || 0) + 1; }); var q = Object.keys(cq).sort(function (a, b) { return cq[b] - cq[a]; })[0];
  return { q: q, pct: Math.round(100 * sh.reduce(function (t, r) { return t + r.mi; }, 0) / Math.max(1, sh.reduce(function (t, r) { return t + r.t; }, 0))) };
}
function cerrar() { $("sheet").hidden = true; $("sheet").innerHTML = ""; ST.form = null; }

/* ---------- formulario de ingreso ---------- */
function abrirIng(i) {
  var raw = i ? i.raw : null, fuentes = []; S.ing.forEach(function (x) { if (x.fuente && fuentes.indexOf(x.fuente) < 0) fuentes.push(x.fuente); });
  ST.form = { ing: true, id: i ? i.id : null };
  $("sheet").style.setProperty("--acc", "var(--est)");
  $("sheet").innerHTML = '<div class="pane" role="dialog" aria-modal="true" aria-labelledby="fttl"><div class="fhead"><h2 id="fttl">' + (i ? "Editar ingreso" : "Anotar ingreso") + '</h2><button type="button" class="xb" data-act="close" aria-label="Cerrar">✕</button></div><form id="fi">' +
    '<label class="lab" style="display:grid;gap:6px">Fuente<input id="i-fu" list="fus" maxlength="40" placeholder="Honorarios" value="' + esc(raw ? raw.fuente : "") + '"><datalist id="fus">' + fuentes.map(function (f) { return '<option value="' + esc(f) + '">'; }).join("") + '</datalist></label>' +
    '<label class="lab" style="display:grid;gap:6px">Concepto (opcional)<input id="i-co" maxlength="60" value="' + esc(raw ? raw.concepto : "") + '"></label>' +
    '<div class="two"><label class="lab" style="margin:0">Monto bruto<input id="i-br" inputmode="numeric" value="' + (raw && n0(raw.bruto) ? "$" + NF.format(n0(raw.bruto)) : "") + '"></label><label class="lab" style="margin:0">Retención<input id="i-re" inputmode="numeric" value="' + (raw && n0(raw.retencion) ? "$" + NF.format(n0(raw.retencion)) : "") + '"></label></div>' +
    '<p class="sub" id="i-li" style="margin-top:8px"></p>' +
    '<label class="lab" style="display:grid;gap:6px">Fecha<input id="i-fe" type="date" value="' + esc(i ? i.f : hoy()) + '"></label>' +
    '<label class="lab" style="display:grid;gap:6px">Nota (opcional)<input id="i-no" maxlength="120" value="' + esc(raw ? raw.nota : "") + '"></label>' +
    '<div class="acts"><button class="btn">' + (i ? "Guardar cambios" : "Guardar") + '</button>' + (i ? '<button type="button" class="btn d" data-act="deling" data-id="' + esc(i.id) + '">Borrar</button>' : '<button type="button" class="btn g" data-act="close">Cancelar</button>') + '</div><p class="sub" id="i-err" style="color:var(--warn);margin-top:6px"></p></form></div>';
  $("sheet").hidden = false; liquido();
}
function liquido() { var l = $("i-li"); if (!l) return; var b = num($("i-br").value), r = num($("i-re").value); l.textContent = b ? "Líquido: " + peso(b - r) : "El líquido es el bruto menos la retención."; }
function guardarIng() {
  var b = num($("i-br").value), r = num($("i-re").value), fu = ($("i-fu").value || "").trim();
  if (!(b > 0)) { $("i-err").textContent = "Falta el monto."; return; }
  if (!fu) { $("i-err").textContent = "Falta la fuente."; return; }
  var fecha = $("i-fe").value || hoy();
  var d = { id: ST.form.id || nuevoId("i"), fecha: fecha, fuente: fu, concepto: ($("i-co").value || "").trim(), bruto: b, retencion: r, liquido: b - r, nota: ($("i-no").value || "").trim() };
  ST.mes = fecha.slice(0, 7); cerrar(); put("ing", d); aviso("Ingreso guardado: " + peso(b - r) + " líquidos.");
}

/* ---------- importar desde Claude ---------- */
function importar() {
  var ls = ($("imp").value || "").split(/\n/).map(function (l) { return l.trim(); }).filter(function (l) { return /^(G\+?|ER|[IRCEXK])\|/.test(l); });
  var numS = function (x) { var v = num(x); return /^\s*-/.test(String(x || "")) ? -v : v; }, editados = 0, borrados = 0, concil = 0;
  var gasId = function (id) { var o = nuevos.filter(function (n) { return n.t === "gas" && n.id === id; })[0]; return o ? o.d : S.gas.filter(function (g) { return String(g.id) === id; })[0]; };
  var ok = 0, mal = 0, dup = 0, nuevos = [];
  var enNuevos = function (t, fn) { return nuevos.some(function (o) { return o.t === t && fn(o.d); }); };
  ls.forEach(function (l) {
    var p = l.split("|"), tipo = p[0], forzar = tipo === "G+";
    if (forzar) tipo = "G";
    if (tipo === "C" || tipo === "E") {
      var gx = gasId(p[1]); if (!gx) { mal++; return; }
      var d3 = Object.assign({}, gx);
      if (tipo === "C") { d3.conciliado = p[2] || hoy().slice(0, 7); concil++; }
      else { for (var k = 2; k + 1 < p.length; k += 2) { var cmp = p[k]; if (["total", "total_clp", "mi_parte", "por_cobrar"].indexOf(cmp) >= 0) d3[cmp] = numS(p[k + 1]); else if (["comercio", "categoria", "subcategoria", "medio", "con_quien", "nota", "fecha", "evento", "conciliado"].indexOf(cmp) >= 0) d3[cmp] = p[k + 1]; } editados++; }
      nuevos = nuevos.filter(function (n) { return !(n.t === "gas" && n.id === String(gx.id)); });
      nuevos.push({ t: "gas", op: "put", id: String(gx.id), d: d3 }); return;
    }
    if (tipo === "ER") {
      var rx = S.ree.filter(function (x) { return String(x.id) === p[1]; })[0]; if (!rx) { mal++; return; }
      var r3 = Object.assign({}, rx); for (var k2 = 2; k2 + 1 < p.length; k2 += 2) { if (p[k2] === "monto") r3.monto = numS(p[k2 + 1]); else if (["gasto_id", "nota", "medio", "quien", "fecha"].indexOf(p[k2]) >= 0) r3[p[k2]] = p[k2 + 1]; }
      nuevos.push({ t: "ree", op: "put", id: String(rx.id), d: r3 }); editados++; return;
    }
    if (tipo === "X") { var gb = gasId(p[1]); if (!gb) { mal++; return; } nuevos.push({ t: "gas", op: "del", id: String(gb.id) }); borrados++; return; }
    if (tipo === "K") { if (p.length < 5) { mal++; return; } nuevos.push({ t: "con", op: "put", id: p[1] + "|" + p[2], d: { id: p[1] + "|" + p[2], periodo: p[1], medio: p[2], total_cartola: numS(p[3]), total_app: numS(p[4]), diferencia: numS(p[3]) - numS(p[4]), estado: "Conciliada", nota: p[5] || "" } }); return; }
    if (tipo === "G") {
      var ck = CI()[p[3] + "|" + p[4]], m = medios().indexOf(p[5]);
      if (p.length < 9 || !ck || m < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(p[1])) { mal++; return; }
      var t = numS(p[6]), usd = (p[11] || "").trim() === "USD", fechaMs = fdate(p[1]).getTime();
      var igual = function (g) { return n0(g.total_clp) === t && g.medio === p[5] && Math.abs(fdate(String(g.fecha).slice(0, 10)).getTime() - fechaMs) <= 3 * 864e5; };
      var ya = S.gas.filter(igual)[0];
      if (!forzar && (ya || enNuevos("gas", igual))) { dup++; if (ya && !ya.conciliado) { var d2 = Object.assign({}, ya, { conciliado: p[1].slice(0, 7) }); nuevos.push({ t: "gas", op: "put", id: String(ya.id), d: d2 }); } return; }
      var pc = num(p[8]), q = "Solo yo";
      if (pc > 0) { q = (p[9] || "").trim(); if (!q || q === "Solo yo") q = ck.reparto ? "Pau" : "Otros"; }
      var gid = nuevoId("g"), pg0 = (p[14] || "").trim();
      if (pg0.indexOf("pagado") === 0 && pc > 0) nuevos.push({ t: "ree", op: "put", id: nuevoId("r"), d: { id: "", fecha: p[1], monto: pc, quien: q, gasto_id: gid, medio: pg0.split(":")[1] === "Hogar" ? "Compensación" : "Transferencia", nota: pg0.split(":")[1] === "Hogar" ? "Saldado en la app Hogar" : "Pagado al anotar" } });
      nuevos.push({ t: "gas", op: "put", id: gid, d: { id: "", fecha: p[1], comercio: p[2], categoria: p[3], subcategoria: p[4], medio: p[5], moneda: usd ? "USD" : "CLP", total: usd ? numD(p[12]) : t, tc: usd ? numD(p[13]) : "", total_clp: t, mi_parte: numS(p[7]), con_quien: q, por_cobrar: pc, evento: (p[10] || "").trim(), nota: (p[15] || "").trim(), fuente: "Cartola", conciliado: p[1].slice(0, 7) } });
      ok++;
    } else if (tipo === "I") {
      if (p.length < 8 || !/^\d{4}-\d{2}-\d{2}$/.test(p[1])) { mal++; return; }
      var li = num(p[6]) || (num(p[4]) - num(p[5])), igI = function (i) { return n0(i.liquido) === li && Math.abs(fdate(String(i.fecha).slice(0, 10)).getTime() - fdate(p[1]).getTime()) <= 3 * 864e5; };
      if (S.ing.some(igI) || enNuevos("ing", igI)) { dup++; return; }
      nuevos.push({ t: "ing", op: "put", id: nuevoId("i"), d: { id: "", fecha: p[1], fuente: p[2], concepto: p[3], bruto: num(p[4]) || li, retencion: num(p[5]), liquido: li, nota: p[7] || "" } }); ok++;
    } else if (tipo === "R") {
      if (p.length < 4 || !/^\d{4}-\d{2}-\d{2}$/.test(p[1]) || !num(p[2])) { mal++; return; }
      var igR = function (x) { return n0(x.monto) === num(p[2]) && x.quien === p[3] && String(x.fecha).slice(0, 10) === p[1]; };
      if (!p[5] && (S.ree.some(igR) || enNuevos("ree", igR))) { dup++; return; }
      nuevos.push({ t: "ree", op: "put", id: nuevoId("r"), d: { id: "", fecha: p[1], monto: num(p[2]), quien: p[3], gasto_id: (p[5] || "").trim(), medio: (p[6] || "").trim() || "Cuenta corriente / débito", nota: p[4] || "Importado de la cartola" } }); ok++;
    }
  });
  nuevos.forEach(function (o) { if (o.d) o.d[LLAVE[o.t]] = o.id; aplicarLocal(o); cola.push(o); });
  invalidar();
  ST.impmsg = ok + " agregados, " + dup + " ya estaban anotados, " + editados + " corregidos, " + borrados + " borrados, " + concil + " marcados como conciliados, " + mal + " con errores.";
  guardarLocal(); render(); enviar();
}

function aviso(t, u) { var el = $("toast"); el.innerHTML = '<span>' + esc(t) + '</span>' + (u ? '<button type="button" data-act="undo">Deshacer</button>' : ''); el.hidden = false; clearTimeout(aviso.h); aviso.h = setTimeout(function () { el.hidden = true; undo = null; }, 5000); }

/* ---------- eventos ---------- */
document.addEventListener("click", function (ev) {
  var t = ev.target.closest("button"); if (!t) return; var a = t.dataset.act;
  if (t.dataset.v && !a) { ST.et = "mes"; ST.v = t.dataset.v; ST.sub = ""; ST.ev = null; if (NAV.indexOf(ST.v) >= 0) { pref.vista = ST.v; lsSet(K.pref, JSON.stringify(pref)); } render(); window.scrollTo(0, 0); return; }
  if (a === "add") { abrirForm(null); return; }
  if (a === "ap") { var ap0 = apGet(); ap0[t.dataset.k] = t.dataset.x; lsSet(AP_KEY, JSON.stringify(ap0)); apApply(); var y0 = window.scrollY; render(); window.scrollTo(0, y0); return; }
  if (a === "rep-ok") { ST.form.repOk = true; guardar(); return; }
  if (a === "rep-skip") { cerrar(); aviso("No se guardó: ya estaba anotado."); return; }
  if (a === "save-otro") { ST.form.otra = true; guardar(); if (ST.form) ST.form.otra = false; return; }
  if (a === "rep-del") { if (borrarGas(t.dataset.id)) aviso("Borrado: queda uno solo.", true); return; }
  if (a === "rep-no") { pref.noRep = (pref.noRep || []).concat([t.dataset.k]); REPc = null; guardarLocal(); render(); aviso("Listo: no vuelve a aparecer como repetido."); return; }
  if (a === "ir-rep") { var rc = document.querySelector(".rep"); if (rc) rc.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (a === "ir-cobro") { ST.cobroAbierto = t.dataset.q; render(); var cb = $("cobros"); if (cb) cb.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (a === "pk-all") { var on = t.dataset.on === "1"; estado(t.dataset.q).pend.forEach(function (c) { if (on) ST.pick[c.r.id] = true; else delete ST.pick[c.r.id]; }); ST.cobroAbierto = t.dataset.q; var y1 = window.scrollY; render(); window.scrollTo(0, y1); return; }
  if (a === "pk-pago") {
    var q0 = t.dataset.q, md = t.dataset.m, sel = estado(q0).pend.filter(function (c) { return ST.pick[c.r.id]; });
    if (!sel.length) return;
    var tot0 = sel.reduce(function (s0, c) { return s0 + c.falta; }, 0), rid = nuevoId("r");
    put("ree", { id: rid, fecha: hoy(), monto: tot0, quien: q0, gasto_id: sel.map(function (c) { return c.r.id; }).join(","), medio: md === "Hogar" ? "Compensación" : "Transferencia", nota: md === "Hogar" ? "Saldado en la app Hogar (" + sel.length + " gastos)" : "Pago de " + sel.length + " gastos marcados en la app" });
    sel.forEach(function (c) { delete ST.pick[c.r.id]; }); ST.cobroAbierto = q0;
    undo = { t: "ree-del", id: rid }; render(); aviso((md === "Hogar" ? "Saldado en Hogar: " : "Pago de " + q0 + " registrado: ") + peso(tot0) + ".", true); return;
  }
  if (a === "et") { ST.et = t.dataset.k; render(); window.scrollTo(0, 0); return; }
  if (a === "hb") { ST.hb = t.dataset.k; render(); return; }
  if (a === "hm") { ST.hm = t.dataset.k; render(); return; }
  if (a === "ay") { ST.ay = t.dataset.k; render(); window.scrollTo(0, 0); return; }
  if (a === "vermes") { ST.mes = t.dataset.k; ST.et = "mes"; render(); window.scrollTo(0, 0); return; }
  if (a === "mm") { ST.mes = addMes(ST.mes, +t.dataset.d); ST.sub = ""; render(); return; }
  if (a === "fsub") { ST.sub = t.dataset.k; render(); return; }
  if (a === "fev") { ST.ev = t.dataset.ev === "∅" ? "" : t.dataset.ev; render(); window.scrollTo(0, 0); return; }
  if (a === "fevx") { ST.ev = null; render(); window.scrollTo(0, 0); return; }
  if (a === "edit") { var r = rows().filter(function (x) { return x.id === t.dataset.id; })[0]; if (r) abrirForm(r); return; }
  if (a === "atajo") { var r2 = rows().filter(function (x) { return x.id === t.dataset.id; })[0]; if (r2) abrirForm(null, r2); return; }
  if (a === "close") { cerrar(); return; }
  if (a === "fecha") { $("f-fecha").value = t.dataset.d === "0" ? hoy() : ayer(); return; }
  if (a === "fb") { var F = ST.form; F.b = t.dataset.b; if (F.pcl) F.cat = ""; else { F.cat = topCat(F.b); if (!F.id) { F.sh = !!repDe(F.cat); F.half = F.sh; F.q = "Pau"; } } cuerpo(); refrescaParte(); return; }
  if (a === "fk") { var F2 = ST.form; F2.cat = t.dataset.k; if (!F2.id || F2.pcl) { F2.sh = !!repDe(F2.cat); F2.half = F2.sh; F2.q = "Pau"; } F2.pcl = false; cuerpo(); refrescaParte(); return; }
  if (a === "tsh") { var F3 = ST.form; F3.sh = !F3.sh; if (F3.sh) { F3.half = true; if (!F3.q) F3.q = "Pau"; } cuerpo(); refrescaParte(); return; }
  if (a === "fq") { ST.form.q = t.dataset.q; cuerpo(); refrescaParte(); return; }
  if (a === "hg") { ST.form.hg = t.dataset.g; cuerpo(); refrescaParte(); return; }
  if (a === "hcon") { hConectar($("h-url").value); return; }
  if (a === "cf-no") { pref.pos = pref.pos || {}; var dp = new Date(); dp.setDate(dp.getDate() + 3); pref.pos[t.dataset.k] = iso(dp); guardarLocal(); render(); aviso("Te lo pregunto de nuevo en 3 días."); return; }
  if (a === "cf-si") {
    var kk = t.dataset.k; if (kk.indexOf("q:") !== 0) { hTransferir(kk); return; }
    var qk = kk.slice(2), pk = estado(qk).pend, tk = pk.reduce(function (s0, c) { return s0 + c.falta; }, 0), rk = nuevoId("r"); if (!tk) return;
    put("ree", { id: rk, fecha: hoy(), monto: tk, quien: qk, gasto_id: pk.map(function (c) { return c.r.id; }).join(","), medio: "Transferencia", nota: "Pago de " + pk.length + (pk.length === 1 ? " gasto" : " gastos") + ", confirmado en la app" });
    undo = { t: "ree-del", id: rk }; aviso("Pago de " + qk + " registrado: " + peso(tk) + ".", true); return;
  }
  if (a === "mitad") { ST.form.half = true; cuerpo(); refrescaParte(); return; }
  if (a === "del") { var bg = borrarGas(t.dataset.id); if (bg) aviso(bg === "hogar" ? "Borrado aquí y en Hogar." : "Movimiento borrado.", true); return; }
  if (a === "undo") { if (undo) { var u0 = undo; if (u0.t === "ree-del") del("ree", u0.id); else if (u0.t === "hog") hop(u0.ops); else { put(u0.t, u0.d); if (u0.h) hop([{ t: "mov", op: "put", id: u0.h.id, d: u0.h }]); } undo = null; } $("toast").hidden = true; return; }
  if (a === "adding") { abrirIng(null); return; }
  if (a === "eding") { var i = ingresos().filter(function (x) { return x.id === t.dataset.id; })[0]; if (i) abrirIng(i); return; }
  if (a === "deling") { var ig = S.ing.filter(function (x) { return String(x.id) === t.dataset.id; })[0]; if (ig) { undo = { t: "ing", d: ig }; cerrar(); del("ing", t.dataset.id); aviso("Ingreso borrado.", true); } return; }
  if (a === "imp") { importar(); return; }
  if (a === "sync") { traer(true); hsincro(true); return; }
  if (a === "dolar") { actualizarDolar(); return; }
  if (a === "conectar") { conectar($("c-url").value, $("c-key").value); return; }
});
document.addEventListener("submit", function (ev) {
  ev.preventDefault();
  if (ev.target.id === "fg") guardar();
  if (ev.target.id === "fi") guardarIng();
  if (ev.target.id === "fpau") {
    var m = num($("pm").value), q = $("pq").value;
    if (m > 0) { put("ree", { id: nuevoId("r"), fecha: $("pf").value || hoy(), monto: m, quien: q, gasto_id: "", medio: "Transferencia", nota: "Registrado en la app" }); aviso("Pago de " + q + " registrado: " + peso(m) + "."); }
  }
});
document.addEventListener("input", function (ev) {
  var id = ev.target.id, F = ST.form;
  if (id === "f-monto" && F && F.usd) { ev.target.value = ev.target.value.replace(/[^\d.,]/g, ""); }
  else if (id === "f-monto" || id === "f-mi" || id === "f-su" || id === "pm" || id === "i-br" || id === "i-re") { var v = num(ev.target.value); ev.target.value = v ? "$" + NF.format(v) : ""; }
  if (id === "f-monto" && F) { if (!F.half) F.mi = Math.min(F.mi, totalClp()); refrescaParte(); }
  if (id === "f-mi" && F) { F.half = false; F.mi = Math.min(num(ev.target.value), totalClp()); refrescaParte("mi"); }
  if (id === "f-su" && F) { F.half = false; var t = totalClp(); F.mi = t - Math.min(num(ev.target.value), t); refrescaParte("su"); }
  if (id === "f-ev" && F) F.ev = ev.target.value;
  if (id === "i-br" || id === "i-re") liquido();
  if (id === "f-com" && F && !F.ing) { var dl = $("coms"); if (dl && ev.target.value.length >= 2) { var u = ev.target.value.toUpperCase(), seen = {}, out = []; rows().forEach(function (r) { if (out.length < 8 && r.c && r.c.toUpperCase().indexOf(u) >= 0 && !seen[r.c]) { seen[r.c] = 1; out.push(r.c); } }); dl.innerHTML = out.map(function (c) { return '<option value="' + esc(c) + '">'; }).join(""); } }
});
document.addEventListener("change", function (ev) {
  if (ev.target.id === "f-hog" && ST.form) { ST.form.hog = ev.target.checked; cuerpo(); refrescaParte(); return; }
  if (ev.target.id === "f-pag" && ST.form) { ST.form.pag = ev.target.checked; return; }
  if (ev.target.classList && ev.target.classList.contains("pk")) { var id0 = ev.target.dataset.id; if (ev.target.checked) ST.pick[id0] = true; else delete ST.pick[id0]; var dq = ev.target.closest("details"); ST.cobroAbierto = dq ? dq.dataset.q : null; var y2 = window.scrollY; render(); window.scrollTo(0, y2); return; }
  var F = ST.form;
  if (ev.target.id === "f-med" && F) { F.med = ev.target.value; var usd = medioMoneda(F.med) === "USD"; if (usd !== F.usd) { F.usd = usd; var e = $("f-monto"); e.value = ""; e.inputMode = usd ? "decimal" : "numeric"; e.placeholder = usd ? "US$ 0" : "$0"; } refrescaParte(); }
  if (ev.target.id === "f-com" && F) sugerir(ev.target.value);
});
document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !$("sheet").hidden) cerrar(); });
$("sheet").addEventListener("click", function (ev) { if (ev.target.id === "sheet") cerrar(); });
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { traer(false); hsincro(false); } });
window.addEventListener("online", function () { enviar(); traer(true); hsincro(true); });
window.addEventListener("offline", pintarSync);

/* ===================== Versión 1.2.0 (24 dic 2026): Hogar y Gastos unidos =====================
   Hogar manda en lo compartido con Pau (monto, partes, fecha y si ya se transfirió); Gastos agrega categoría, medio y conciliación.
   Un gasto que está en las dos apps comparte identificador: «h-» + el id de Hogar. */
var HDESDE = "2026-12-24"; /* desde aquí lo de Hogar entra solo; lo anterior ya estaba anotado en ambas */
var HK = { d: "gastos.hogar", cola: "gastos.hcola", con: "gastos.hcon" };
var HG = lsJson(HK.d, null), hcola = lsJson(HK.cola, []), hsinc0 = false, herr = "", HLc = null, HEc = null, gFresco = 0, hFresco = 0;
var HGN = { comp: "Finde", danko: "Danko", otros: "Otros" };
function hcon() { return lsJson(HK.con, null) || lsJson("hogar-conexion", null); }
function hdat() {
  if (!HG || !HG.movs) { var o = lsJson("hogar-datos-v3", null); HG = o && o.movs && o.movs.length && o.config ? { movs: o.movs, liqs: o.liqs || [], config: o.config, t: o.lastSync || 0 } : null; }
  return HG;
}
function HL() { if (!hdat() || !window.HogarLogica) return null; var d = hoy(); if (!HLc || HLc.d !== d) HLc = { d: d, L: window.HogarLogica(HG, d) }; return HLc.L; }
function hlimpiar() { HLc = null; HEc = null; invalidar(); AGG = {}; }
function hguardar() { lsSet(HK.d, JSON.stringify(HG)); lsSet(HK.cola, JSON.stringify(hcola)); }
function haplicar(o) {
  if (!HG) return; var arr = o.t === "mov" ? HG.movs : o.t === "liq" ? HG.liqs : null; if (!arr) return;
  var i = -1; arr.forEach(function (x, j) { if (x.id === o.id) i = j; });
  if (o.op === "del") { if (i >= 0) arr.splice(i, 1); } else if (i >= 0) arr[i] = o.d; else arr.push(o.d);
}
/* cambia algo en Hogar: queda en este celular y se envía a la planilla compartida */
function hop(ops) { if (!hdat() || !hcon()) return false; ops.forEach(function (o) { haplicar(o); hcola.push(o); }); hguardar(); hlimpiar(); conciliar(); render(); hsincro(true); return true; }
function hsincro(forzar) {
  var c = hcon(); if (!c || !c.url || hsinc0) return;
  if (!hcola.length && !forzar && HG && HG.t && Date.now() - HG.t < 45000) return;
  hsinc0 = true; var lote = hcola.slice();
  fetch(c.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(lote.length ? { k: c.key, a: "ops", ops: lote } : { k: c.key, a: "all" }), redirect: "follow" })
    .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function (j) {
      if (!j.ok) throw new Error(j.error || "error"); if (!j.data || !Array.isArray(j.data.movs) || !j.data.config) throw new Error("Hogar no devolvió datos");
      hcola = hcola.slice(lote.length); HG = { movs: j.data.movs, liqs: j.data.liqs || [], config: j.data.config, t: Date.now() }; hcola.forEach(haplicar);
      herr = ""; hFresco = Date.now(); hguardar(); hlimpiar(); conciliar(); hpintar();
    }).catch(function (e) { herr = textoError(e); hguardar(); })
    .then(function () { hsinc0 = false; if (hcola.length && !herr) hsincro(true); });
}
function hpintar() { var act = document.activeElement; if (!ST.form && !(act && /INPUT|SELECT|TEXTAREA/.test(act.tagName))) { var y = window.scrollY; render(); window.scrollTo(0, y); } }
var hLista = function (x) { return !!x.liqId || HG.liqs.some(function (l) { return l.movIds && l.movIds.indexOf(x.id) >= 0; }); };
var hid = function (id) { id = String(id); return id.indexOf("h-") === 0 ? id.slice(2) : ""; };
/* qué gasto de aquí corresponde a cada movimiento de Hogar: por identificador o, si se anotó a mano en ambas, por monto y fecha */
function enlaces() {
  if (HEc) return HEc; HEc = { g: {}, m: {} }; var L = HL(); if (!L) return HEc;
  var ids = {}; S.gas.forEach(function (g) { var h = hid(g.id); if (h) ids[h] = g; });
  var M = HG.movs.filter(function (x) { return HGN[x.cat] && x.paga !== "cf" && x.fecha >= "2026-11-01"; });
  M.forEach(function (x) { if (ids[x.id]) { HEc.g[ids[x.id].id] = x; HEc.m[x.id] = ids[x.id]; } });
  var cand = [];
  M.forEach(function (x) {
    if (HEc.m[x.id]) return;
    var mi = Math.round(L.parte(x, "pablo")), su = x.monto - mi, dx = fdate(x.fecha).getTime(), tx = repToks(x.nota);
    S.gas.forEach(function (g) {
      if (hid(g.id)) return; var dd = Math.abs(Math.round((fdate(String(g.fecha).slice(0, 10)).getTime() - dx) / 864e5)); if (dd > 3) return;
      var t = n0(g.total_clp || g.total), pc = n0(g.por_cobrar), ty = repToks(g.comercio), tok = tx.some(function (a) { return ty.indexOf(a) >= 0; }), df;
      if (x.paga === "pablo") { df = Math.abs(t - x.monto); if (df > Math.max(100, .02 * x.monto)) return; if (!((g.con_quien === "Pau" && Math.abs(pc - su) <= Math.max(700, .05 * x.monto)) || (tok && df <= 100))) return; }
      else { df = Math.abs(t - mi); if (mi <= 0 || df > 5 || !(tok || /pau/i.test(g.nota + " " + g.comercio))) return; }
      cand.push({ x: x, g: g, s: df + dd * 50 - (tok ? 100 : 0) });
    });
  });
  cand.sort(function (a, b) { return a.s - b.s; }).forEach(function (c) { if (HEc.g[c.g.id] || HEc.m[c.x.id]) return; HEc.g[c.g.id] = c.x; HEc.m[c.x.id] = c.g; });
  return HEc;
}
function hCategoria(x) {
  if (HL().esViaje(x)) { var ru = HL().rubroDe(x); return ["Viajes y vacaciones", ru === "alojamiento" ? "Alojamiento" : ru === "transporte" ? "Pasajes" : "Comidas y actividades en viaje"]; }
  if (x.cat === "danko") return ["Casa y Danko", "Danko"];
  var u = String(x.nota || "").toUpperCase().replace(/\s+/g, " ").trim(), ok = function (r) { var c = CI()[r.categoria + "|" + r.subcategoria]; return c && NAV.concat("via").indexOf(BKEY[c.bolsillo]) >= 0; };
  if (u.length >= 4) { var r = S.rul.filter(function (y) { return ok(y) && (u.indexOf(y.patron) >= 0 || y.patron.indexOf(u) === 0); }).sort(function (a, b) { return b.patron.length - a.patron.length; })[0]; if (r) return [r.categoria, r.subcategoria]; }
  return x.cat === "comp" ? (x.tipo === "extra" ? ["Casa y Danko", "Casa y menaje"] : ["Alimentación", "Restaurantes y salidas"]) : x.tipo === "casa" ? ["Casa y Danko", "Casa y menaje"] : x.tipo === "evento" ? ["Ocio y cultura", "Cine y eventos"] : ["Regalos y vida social", "Celebraciones y eventos"];
}
/* cómo debe quedar en Gastos un movimiento de Hogar; null si no corresponde */
function hEvento(x) { var L = HL(), v = L.esViaje(x) ? L.viajeById(L.viajeId(x)) : null; return v ? v.nombre + " " + v.desde.slice(0, 4) : ""; }
/* viaje de Hogar que cubre esa fecha, para anotar directo ahí */
function hViaje(f) { var L = HL(); return L ? L.viajesTodos().filter(function (v) { return f >= v.desde && f <= v.hasta; })[0] || null : null; }
function hEsperado(x) {
  var L = HL(); if (!HGN[x.cat] || x.paga === "cf") return null;
  var mi = Math.round(L.parte(x, "pablo"));
  if (x.paga === "pau") return mi > 0 ? { fecha: x.fecha, total: mi, total_clp: mi, mi_parte: mi, por_cobrar: 0, con_quien: "Solo yo" } : null;
  return { fecha: x.fecha, total: x.monto, total_clp: x.monto, mi_parte: mi, por_cobrar: x.monto - mi, con_quien: x.monto - mi > 0 ? "Pau" : "Solo yo" };
}
/* Trae lo nuevo de Hogar, actualiza lo que cambió y marca como pagado lo que allá ya se transfirió. Se puede repetir sin duplicar. */
function conciliar() {
  if (!HL() || !conn || !S.gas.length || Date.now() - gFresco > 6e5 || !hFresco) return;
  var E = enlaces(), nuevos = [], put0 = function (t, d) { nuevos.push({ t: t, op: "put", id: String(d.id), d: d }); };
  HG.movs.forEach(function (x) {
    var e = hEsperado(x), g = E.m[x.id]; if (!e) return;
    if (!g) {
      if (x.fecha < HDESDE) return; var c = hCategoria(x);
      put0("gas", { id: "h-" + x.id, fecha: e.fecha, comercio: x.nota || (HL().titulo(x) || HGN[x.cat]), categoria: c[0], subcategoria: c[1], medio: x.paga === "pau" ? "Transferencia" : medios()[0], moneda: "CLP", total: e.total, tc: "", total_clp: e.total_clp, mi_parte: e.mi_parte, con_quien: e.con_quien, por_cobrar: e.por_cobrar, evento: hEvento(x), nota: x.paga === "pau" ? "Lo pagó Pau; es tu parte de " + peso(x.monto) : "", fuente: "Hogar", conciliado: "" });
    } else if (hid(g.id) && !g.conciliado && g.moneda !== "USD") {
      /* si en Hogar pasó a un viaje, o salió de uno, aquí cambia de bolsillo */
      var ev = hEvento(x), eraV = HL().viajesTodos().some(function (v) { return g.evento === v.nombre + " " + v.desde.slice(0, 4); });
      if (ev ? g.evento !== ev && (!g.evento || eraV) : eraV) { var cv = hCategoria(x); put0("gas", Object.assign({}, g, e, { evento: ev, categoria: cv[0], subcategoria: cv[1] })); return; }
      if (String(g.fecha).slice(0, 10) !== e.fecha || n0(g.total_clp) !== e.total_clp || n0(g.mi_parte) !== e.mi_parte || n0(g.por_cobrar) !== e.por_cobrar) put0("gas", Object.assign({}, g, e));
    }
  });
  /* lo que se borró en Hogar (con resguardo: nunca más de 5 de una vez, ni lo ya conciliado con la cartola) */
  var hay = {}; HG.movs.forEach(function (x) { if (hEsperado(x)) hay[x.id] = 1; });
  var fuera = HG.movs.length > 20 ? S.gas.filter(function (g) { var h = hid(g.id); return h && !hay[h] && !g.conciliado; }) : [];
  if (fuera.length <= 5) fuera.forEach(function (g) { nuevos.push({ t: "gas", op: "del", id: String(g.id) }); });
  nuevos.forEach(function (o) { aplicarLocal(o); cola.push(o); }); if (nuevos.length) { HEc = null; E = enlaces(); }
  /* pagos: la transferencia registrada en Hogar vale también aquí */
  var pagos = [];
  S.ree.forEach(function (p) { if (String(p.id).indexOf("rh-") !== 0) return; var gid = String(p.gasto_id), x = E.g[gid]; if (!S.gas.some(function (g) { return String(g.id) === gid; }) || (x && !hLista(x))) pagos.push({ t: "ree", op: "del", id: String(p.id) }); });
  pagos.forEach(function (o) { aplicarLocal(o); cola.push(o); });
  /* si después cambió el monto, el pago se ajusta al total, sin perder lo ya registrado */
  var previo = {}; S.ree.forEach(function (p) { if (String(p.id).indexOf("rh-") === 0) previo[String(p.id)] = n0(p.monto); });
  S.gas.forEach(function (g) {
    var k = "rh-" + g.id, x = E.g[g.id]; if (!(previo[k] > n0(g.por_cobrar)) || !x || !hLista(x)) return;
    var p0 = S.ree.filter(function (p) { return String(p.id) === k; })[0], o0 = !(n0(g.por_cobrar) > 0) ? { t: "ree", op: "del", id: k } : { t: "ree", op: "put", id: k, d: Object.assign({}, p0, { monto: n0(g.por_cobrar) }) }; previo[k] = n0(g.por_cobrar); pagos.push(o0); aplicarLocal(o0); cola.push(o0);
  });
  estado("Pau").pend.forEach(function (c) {
    var x = E.g[c.r.id]; if (!x || !hLista(x)) return; var l = HG.liqs.filter(function (q) { return q.id === x.liqId || (q.movIds && q.movIds.indexOf(x.id) >= 0); })[0];
    var o = { t: "ree", op: "put", id: "rh-" + c.r.id, d: { id: "rh-" + c.r.id, fecha: l ? l.fecha : hoy(), monto: c.falta + (previo["rh-" + c.r.id] || 0), quien: "Pau", gasto_id: c.r.id, medio: "Compensación", nota: "Transferido según Hogar" } };
    pagos.push(o); aplicarLocal(o); cola.push(o);
  });
  if (nuevos.length || pagos.length) { HEc = null; guardarLocal(); enviar(); }
  puente();
}
/* registra en Hogar una transferencia ya hecha */
function hTransferir(k) {
  if (!hdat() || !hcon()) return aviso("Este celular no está conectado a Hogar.");
  var L = window.HogarLogica(JSON.parse(JSON.stringify(HG)), hoy()), l = L.liqDo(k, true); if (!l) return aviso("Eso ya estaba registrado.");
  var orig = l.movIds.map(function (id) { return HG.movs.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
  undo = { t: "hog", ops: [{ t: "liq", op: "del", id: l.id }].concat(orig.map(function (x) { return { t: "mov", op: "put", id: x.id, d: JSON.parse(JSON.stringify(x)) }; })) };
  hop([{ t: "liq", op: "put", id: l.id, d: l }].concat(l.movIds.map(function (id) { return { t: "mov", op: "put", id: id, d: L.byId(id) }; })));
  aviso("Registrado en Hogar y aquí: " + peso(l.montos.pauAPablo || l.montos.pabloAPau || 0) + ".", true);
}
/* lo que hay entre Pau y Pablo según Hogar */
var HTR = function (x) { return typeof x.r === "number" && Math.round(x.r) !== 0; };
function hPend() {
  var L = HL(); if (!L) return null; var p = L.pendientes(), due = p.filter(function (x) { return HTR(x) && !x.abierto; }), cur = p.filter(function (x) { return HTR(x) && x.abierto; }), sm = function (a) { return a.reduce(function (s, x) { return s + Math.round(x.r); }, 0); };
  return { due: due, cur: cur, net: sm(due), netCur: sm(cur), dev: L.reembMontos(L.reembItems()), L: L };
}
var hBoton = function (k) { return k.indexOf("hogar-") !== 0; };
function hFila(x, en) {
  var r = Math.round(x.r);
  return '<div class="hp' + (en ? " cur" : "") + '"><div class="grow"><b>' + esc(x.t) + "</b>" + (x.old && !en ? ' <span class="tag at">' + (x.k === "otros" ? "viene de antes" : "atrasado") + "</span>" : "") + '<span class="sub">' + esc(x.d) + '</span></div><div class="hp-r"><b class="num">' + peso(Math.abs(r)) + '</b><span class="sub">' + (r > 0 ? "Pau a ti" : "tú a Pau") + "</span></div>" +
    (en ? "" : hBoton(x.k) ? '<button type="button" class="btn g sm" data-act="cf-si" data-k="' + esc(x.k) + '">' + (r > 0 ? "Ya me transfirió" : "Ya le transferí") + "</button>" : '<a class="btn g sm" href="../hogar/#hogar">Registrar en Hogar</a>') + "</div>";
}
function hCobro() {
  var h = hPend(); if (!h) return "";
  var o = '<div class="hbox"><p class="hbox-t">Con Pau <span class="sub">· según Hogar</span></p>';
  o += h.due.length ? h.due.map(function (x) { return hFila(x); }).join("") : '<p class="sub ok-l">Nada por transferir: están al día.</p>';
  if (h.dev.cfAPablo) o += '<p class="sub">La cuenta familiar te tiene que devolver <b>' + peso(h.dev.cfAPablo) + "</b>.</p>";
  if (h.cur.length) o += '<p class="lab" style="margin-top:12px">En curso, todavía no se transfiere</p>' + h.cur.map(function (x) { return hFila(x, true); }).join("");
  return o + '<a class="lnk" href="../hogar/">Ver el detalle en Hogar</a></div>';
}
/* ---------- «¿Ya te pagaron?»: la app pregunta, para que no dependa de acordarse ---------- */
function preguntas() {
  var out = [], h = hPend(), po = pref.pos || {}, d = hoy(), dia = +d.slice(8);
  if (h && hcon()) h.due.forEach(function (x) { if (!hBoton(x.k) || x.espera || (po[x.k] && po[x.k] > d)) return; out.push({ k: x.k, r: Math.round(x.r), q: "Pau", t: x.t }); });
  personas().forEach(function (q) {
    if (q === "Pau" && h) return; var p = estado(q).pend; if (!p.length) return; var k = "q:" + q; if (po[k] && po[k] > d) return;
    if (Math.round((fdate(d) - fdate(p[0].r.f)) / 864e5) < 3) return; out.push({ k: k, r: p.reduce(function (s, c) { return s + c.falta; }, 0), q: q, t: p.length === 1 ? p[0].r.c || p[0].r.s : p.length + " gastos, desde el " + (+p[0].r.f.slice(8)) + " " + MES[+p[0].r.f.slice(5, 7) - 1].slice(0, 3) });
  });
  return out;
}
function preguntaCard() {
  if (ST.mes !== hoy().slice(0, 7)) return ""; var P = preguntas(); if (!P.length) return ""; var x = P[0], pl = x.q === "Amigos" || x.q === "Compañeros" || x.q === "Otros";
  return '<section class="card preg"><p class="preg-q">' + (x.r > 0 ? "¿" + esc(x.q) + " ya te " + (pl ? "pagaron" : x.q === "Pau" ? "transfirió" : "pagó") + " <b>" + peso(x.r) + "</b>?" : "¿Ya le transferiste <b>" + peso(-x.r) + "</b> a Pau?") + '</p><p class="sub">' + esc(x.t) + (P.length > 1 ? " · y " + (P.length - 1) + " más por confirmar" : "") + '</p><div class="two" style="margin-top:10px"><button type="button" class="btn" data-act="cf-si" data-k="' + esc(x.k) + '">Sí, ya está</button><button type="button" class="btn g" data-act="cf-no" data-k="' + esc(x.k) + '">Todavía no</button></div></section>';
}
/* ---------- El mes completo: lo personal, lo compartido y la casa, cada uno con su origen ---------- */
function hMes(m) {
  var L = m >= "2026-10" ? HL() : null; if (!L) return null;
  var M = HG.movs.filter(function (x) { return x.fecha.slice(0, 7) === m; }), casa = M.filter(function (x) { return x.cat === "hogar" || x.cat === "super" || x.cat === "feria"; }); if (!casa.length) return null;
  var ap = L.aporte(m), carmen = 0, sub = {}, tot = 0, N = { arriendo: "Arriendo", ggcc: "Gastos comunes", luz: "Luz", gas: "Gas", internet: "Internet", streaming: "Streaming", otro: "Otra cuenta", super: "Supermercado", feria: "Feria" };
  M.forEach(function (x) { if (x.cat === "carmen") carmen += L.parte(x, "pablo"); });
  casa.forEach(function (x) { var k = x.cat === "hogar" ? N[x.sub] || "Otra cuenta" : N[x.cat]; sub[k] = (sub[k] || 0) + x.monto; tot += x.monto; });
  return { ap: ap.pablo, apT: ap.pablo + ap.pau, carmen: Math.round(carmen), casa: ap.pablo + Math.round(carmen), sub: sub, tot: tot };
}
var esComp = function (r) { return (r.q === "Pau" && r.pc > 0) || !!hid(r.id) || /pagó Pau/i.test(r.n + " " + r.c); };
function completoCard() {
  var a = aggC(ST.mes), H = a.hm, per = a.cons + a.fin - a.hp - a.comp, tot = per + a.comp + a.ap, col = ["var(--per)", "var(--gus)", "var(--hog)"];
  var fila = function (c, t, d, v) { return '<div class="cm"><i style="background:' + c + '"></i><div class="grow"><b>' + t + '</b><span class="sub">' + d + '</span></div><b class="num">' + peso(v) + "</b></div>"; };
  var bw = [per, a.comp, a.ap].map(function (v) { return Math.max(0, v); }), bt = bw[0] + bw[1] + bw[2] || 1, h = hPend();
  var o = '<section class="card" id="completo"><h2>Tu mes completo' + (H ? ", con Hogar" : "") + '</h2><p class="big">' + peso(tot) + '</p><p class="sub">Todo lo que te cuesta ' + esc(MES[+ST.mes.slice(5) - 1]) + ", separado según de dónde viene.</p>" +
    '<div class="split" aria-hidden="true">' + bw.map(function (v, i) { return v > 0 ? '<span style="width:' + (100 * v / bt) + "%;background:" + col[i] + '">' + (v / bt > .12 ? pct(v / bt) : "") + "</span>" : ""; }).join("") + "</div>";
  o += fila(col[0], "Solo tuyo", "Gastos", per) + fila(col[1], "Compartido con Pau, tu parte", "Salidas, Danko y otros" + (a.via ? ", viajes incluidos" : ""), a.comp) + fila(col[2], "La casa", H ? "Hogar: tu aporte " + peso(H.ap) + (H.carmen ? " y Carmen " + peso(H.carmen) : "") : "Neto de lo que pasó por tu cuenta corriente", a.ap);
  o += '<div class="cm tot"><div class="grow">Ingresos</div><b class="num">' + (a.ing ? peso(a.ing) : "por anotar") + "</b></div>" + (a.ing ? '<div class="cm tot"><div class="grow"><b>' + (a.res >= 0 ? "Te queda" : "Te falta") + '</b><span class="sub">' + (a.hip ? "antes del dividendo del departamento" : "para invertir o ahorrar") + '</span></div><b class="num">' + peso(Math.abs(a.res)) + "</b></div>" + (a.hip ? '<div class="cm tot"><div class="grow"><b>Para invertir o ahorrar</b><span class="sub">después del dividendo de ' + peso(a.hip) + '</span></div><b class="num">' + (a.res - a.hip < 0 ? "−" : "") + peso(Math.abs(a.res - a.hip)) + "</b></div>" : "") : "");
  if (h && ST.mes === hoy().slice(0, 7) && (h.net || h.netCur)) o += '<p class="nota">Aparte de tu gasto: ' + (h.net ? (h.net > 0 ? "Pau te debe <b>" : "le debes a Pau <b>") + peso(Math.abs(h.net)) + "</b> ahora" : "") + (h.net && h.netCur ? " y " : "") + (h.netCur ? peso(Math.abs(h.netCur)) + " " + (h.netCur > 0 ? "a tu favor" : "en contra") + " siguen en curso" : "") + ". No suma aquí, porque ya se descontó de tu parte.</p>";
  if (H) o += '<details class="more"><summary>Qué pagó la casa entre los dos: ' + peso(H.tot) + "</summary>" + Object.keys(H.sub).sort(function (x, y) { return H.sub[y] - H.sub[x]; }).map(function (k) { return '<div class="cm s"><div class="grow">' + esc(k) + '</div><span class="num">' + peso(H.sub[k]) + "</span></div>"; }).join("") + '<p class="sub" style="margin:8px 0">Tú aportas el ' + pct(H.ap / (H.apT || 1)) + " de la cuenta familiar (" + peso(H.ap) + " de " + peso(H.apT) + "). El arriendo y las cuentas que pagas directo ya están dentro de ese aporte.</p></details>";
  return o + "</section>";
}
/* resumen para Patrimonio: solo totales por mes, y solo en este celular */
function puente() { var o = {}, m0 = hoy().slice(0, 7); for (var k = 0; k < 14; k++) { var m = addMes(m0, -k), a = aggC(m); if (a.cons > 0) o[m] = { gasto: Math.round(a.cons + a.fin - a.hp + a.ap), viajes: Math.round(a.via), casa: Math.round(a.ap), ing: Math.round(a.ing), hip: Math.round(a.hip || 0) }; } lsSet("gastos.resumen", JSON.stringify({ t: Date.now(), meses: o })); }
/* ---------- anotar una sola vez ---------- */
function hGrupo(cat, f) { var F = ST.form; if (/^Viajes/.test(cat) || (F && F.b === "via")) { var v = hViaje(f || hoy()); if (v) return "viaje"; } return /\|Danko$/.test(cat) ? "danko" : /^Alimentación|^Transporte/.test(cat) ? "comp" : "otros"; }
function hMov(id, d, F) {
  var vj = hViaje(d.fecha), c = F.hg || hGrupo(F.cat, d.fecha), esV = c === "viaje"; if (esV) c = "otros"; var x = { id: id, fecha: d.fecha, cat: c, monto: d.total_clp, paga: "pablo", nota: d.comercio };
  if (c === "comp") x.tipo = "salida"; if (c === "otros") x.tipo = d.categoria === "Casa y Danko" ? "casa" : /Conciertos|Cine|Celebraciones/.test(d.subcategoria) ? "evento" : "otro";
  if (esV && vj) x.tipo = vj.id + "/" + (/Alojamiento/.test(d.subcategoria) ? "alojamiento" : /Pasajes|Combustible|^Transporte/.test(d.categoria + d.subcategoria) ? "transporte" : /Supermercado/.test(d.subcategoria) ? "supermercado" : "comida");
  if (c !== "danko" || Math.abs(d.mi_parte - d.por_cobrar) > 1) x.partes = { pablo: d.mi_parte, pau: d.por_cobrar };
  return x;
}
function hEditar(d) {
  var x = hdat() && HG.movs.filter(function (y) { return y.id === hid(d.id); })[0]; if (!x || x.paga !== "pablo") return "";
  var n = JSON.parse(JSON.stringify(x)), pau = d.con_quien === "Pau" ? d.por_cobrar : 0, L = HL(), antes = Math.round(L.debe(x));
  n.fecha = d.fecha; n.monto = d.total_clp;
  if (n.cat !== "danko" || Math.abs(d.total_clp - 2 * pau) > 1) n.partes = { pablo: d.total_clp - pau, pau: pau }; else delete n.partes;
  if (JSON.stringify(n) === JSON.stringify(x)) return ""; hop([{ t: "mov", op: "put", id: x.id, d: n }]);
  return hLista(x) && antes !== pau ? " Ya estaba transferido: queda una diferencia de " + peso(Math.abs(pau - antes)) + " " + (pau > antes ? "a tu favor." : "a favor de Pau.") : " También se cambió en Hogar.";
}
function borrarGas(id) {
  var g = S.gas.filter(function (x) { return String(x.id) === String(id); })[0]; if (!g) return false;
  var x = hid(id) && hdat() ? HG.movs.filter(function (y) { return y.id === hid(id); })[0] : null;
  if (x && (x.paga === "pau" || hLista(x))) { aviso(x.paga === "pau" ? "Este gasto lo pagó Pau: se borra desde Hogar." : "Ya está transferido: primero desmarca que está pagado y guarda."); return false; }
  if (x && !hcon()) { aviso("Sin conexión con Hogar no se puede borrar."); return false; }
  undo = { t: "gas", d: g, h: x ? JSON.parse(JSON.stringify(x)) : null }; if (ST.form) cerrar();
  del("gas", id); if (x) hop([{ t: "mov", op: "del", id: x.id }]); return x ? "hogar" : "solo";
}
function hAjustes() {
  var c = hcon(), d = hdat();
  return '<section class="card"><h2>Unión con Hogar</h2><p class="sub">' + (c && d ? "Conectado. Lo que tú o Pau anotan en Finde, Danko y Otros desde el 24 de diciembre entra solo aquí con tu parte, y las transferencias que se registran en una app valen en las dos. " + (herr ? "Último intento: " + esc(herr) : HG.t ? "Leído " + hace(HG.t) + "." : "") + (hcola.length ? " " + hcola.length + " por enviar." : "") : "Si Hogar está instalada en este mismo celular, se conecta sola. Si no, pega aquí el enlace que entrega Hogar en Ajustes › Copiar enlace para Pau.") + "</p>" +
    '<details class="more"' + (c ? "" : " open") + "><summary>" + (c ? "Cambiar la conexión" : "Conectar") + '</summary><input id="h-url" placeholder="Enlace de Hogar" autocomplete="off" style="margin-top:8px"><button type="button" class="btn" data-act="hcon" style="width:100%;margin-top:8px">Conectar con Hogar</button></details></section>';
}
function hConectar(t) {
  try { var c = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(String(t).split("#c=")[1] || ""))))); if (!c.u || !c.k || !/^https:\/\/script\.google/.test(c.u)) throw 0; lsSet(HK.con, JSON.stringify({ url: c.u, key: c.k })); aviso("Conectando con Hogar…"); hsincro(true); } catch (e) { aviso("Ese enlace no sirve. Cópialo de nuevo desde Hogar."); }
}

/* ---------- arranque ---------- */
(function () {
  var h = location.hash || "";
  if (h.indexOf("#c=") === 0) {
    try {
      var c = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(h.slice(3))))));
      if (c.u && c.k) { conn = { url: c.u, key: c.k }; lsSet(K.con, JSON.stringify(conn)); ultimaSync = null; }
    } catch (e) { setTimeout(function () { aviso("El enlace de conexión no es válido. Genera uno nuevo con «enviarEnlace»."); }, 300); }
    try { history.replaceState(null, "", location.pathname + location.search + "#com"); } catch (e) { }
  }
  render();
  if (conn) traer(true);
  hsincro(true);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () { });
})();
})();
