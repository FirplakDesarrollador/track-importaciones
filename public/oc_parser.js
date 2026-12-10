/* COMEX Track · Importaciones — lector de la OC de SAP Business One (PDF con texto).
 * Saca SOLO lo necesario para «Materiales de la OC»: código, descripción, cantidad y unidad de cada línea,
 * y la FECHA DE ENTREGA del encabezado (= «ETA según OC»). Lo demás (valor, forma de pago, emisión) solo se usa
 * para validar o informar; nunca se carga en el formulario.
 * Módulo ES: funciona en el navegador (pdf.js de /vendor/pdfjs) y en Node (pruebas). No guarda nada. */

const CODE_RE = /^[A-Z]{2,6}\d{2}-\d{3,4}-\d{3}-\d{3,4}$/;
const DATE_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const NUM_RE = /^\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?$|^\d+(?:[.,]\d+)?$/;
const toIso = s => { const m = DATE_RE.exec(s || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
// Los PDF de SAP usan punto decimal y coma de miles (USD 2,550.00); la cantidad puede traer separador de miles.
const parseNum = s => { if (s == null) return null; let t = String(s).replace(/USD/i, '').trim(); if (!t) return null; t = t.replace(/,(?=\d{3}(\D|$))/g, ''); const n = Number(t.replace(',', '.')); return isNaN(n) ? null : n; };
const norm = s => String(s || '').replace(/\s+/g, ' ').trim();

async function leerPagina(page) {
  const tc = await page.getTextContent();
  return tc.items.filter(i => i.str && i.str.trim()).map(i => ({ s: i.str.trim(), x: i.transform[4], y: i.transform[5] }));
}

function parsePagina(items) {
  const avisos = [];
  const find = (txt, from = 0) => items.find(i => i.s.toUpperCase().startsWith(txt));
  const hCod = find('CODIGO'), hUn = find('UN/M'), hCant = find('CANT'), hUnit = find('UNITARIO');
  const hEnt = items.find(i => /^FECHA DE ENTREGA$/i.test(i.s)), hEmi = items.find(i => /^FECHA DE EMISION$/i.test(i.s));
  const hProv = find('PROVEEDOR'), hOrden = find('ORDEN DE COMPRA');
  const res = { po: null, entrega: null, emision: null, forma_pago: null, lineas: [], total_oc: null, avisos };
  if (hOrden && hProv) { const c = items.filter(i => /^\d{3,5}$/.test(i.s) && i.y < hOrden.y && i.y > hProv.y).sort((a, b) => b.y - a.y)[0]; if (c) res.po = c.s; }
  const fechaBajo = h => h ? (items.filter(i => DATE_RE.test(i.s) && i.y < h.y && h.y - i.y < 30).sort((a, b) => Math.abs((a.x + 20) - (h.x + 40)) - Math.abs((b.x + 20) - (h.x + 40)))[0] || null) : null;
  const fe = fechaBajo(hEnt), fm = fechaBajo(hEmi);
  res.entrega = fe ? toIso(fe.s) : null; res.emision = fm ? toIso(fm.s) : null;
  const fp = find('FORMA DE PAGO'); if (fp) { const r = items.filter(i => Math.abs(i.y - fp.y) < 3 && i.x > fp.x + 5).sort((a, b) => a.x - b.x).map(i => i.s).join(' '); res.forma_pago = norm(r) || null; }
  if (!hCod || !hUn || !hCant) { if (items.some(i => CODE_RE.test(i.s))) avisos.push('No encontré los encabezados de la tabla en una página; revisa las líneas.'); return res; }
  const yTope = hCod.y - 6;
  const fin = items.filter(i => i.y < yTope && /^(SUBTOTAL|Condiciones|Autor|Agradecemos)/i.test(i.s)).sort((a, b) => b.y - a.y)[0];
  const yFin = fin ? fin.y + 6 : -1;
  const xCodIni = hCod.x - 15, xCodFin = hCod.x + 90, xUnIni = hUn.x - 15, xCantIni = hCant.x - 8, xCantFin = (hUnit ? hUnit.x : hCant.x + 45) - 4;
  const cuerpo = items.filter(i => i.y <= yTope && i.y > yFin);
  const anclas = cuerpo.filter(i => i.x >= xCodIni && i.x < xCodFin && !DATE_RE.test(i.s) && i.s.length >= 8 && /\d/.test(i.s)).sort((a, b) => b.y - a.y);
  anclas.forEach((a, k) => {
    const arriba = k === 0 ? yTope + 1 : (anclas[k - 1].y + a.y) / 2;
    const abajo = k === anclas.length - 1 ? yFin : (a.y + anclas[k + 1].y) / 2;
    const zona = cuerpo.filter(i => i.y <= arriba && i.y > abajo);
    const desc = zona.filter(i => i.x >= xCodFin && i.x < xUnIni).sort((p, q) => q.y - p.y || p.x - q.x).map(i => i.s).join(' ');
    const un = zona.filter(i => i.x >= xUnIni && i.x < xCantIni).map(i => i.s).join(' ');
    const cant = zona.filter(i => i.x >= xCantIni && i.x < xCantFin).map(i => i.s).join('');
    const tot = zona.filter(i => i.x >= xCantFin && /USD/i.test(i.s)).sort((p, q) => p.x - q.x);
    const l = { codigo: a.s, descripcion: norm(desc), cantidad: NUM_RE.test(cant) ? parseNum(cant) : null, unidad: norm(un) || null,
      precio: tot[0] ? parseNum(tot[0].s) : null, total: tot[1] ? parseNum(tot[1].s) : (tot.length === 1 ? parseNum(tot[0].s) : null) };
    if (!CODE_RE.test(a.s)) avisos.push(`Código con formato poco habitual: ${a.s}`);
    if (l.cantidad == null) avisos.push(`No pude leer la cantidad de ${a.s}`);
    if (!l.descripcion) avisos.push(`No pude leer la descripción de ${a.s}`);
    res.lineas.push(l);
  });
  // Total de la OC (solo para validar)
  // preferir SUBTOTAL (sin IVA): algunas OC, como la 1934, llevan IVA y el TOTAL final no cuadra con las líneas
  const tt = items.filter(i => /^SUBTOTAL$/i.test(i.s) && i.x > xCantFin - 30).sort((a, b) => a.y - b.y)[0]
          || items.filter(i => /^TOTAL$/i.test(i.s) && i.x > xCantFin - 30).sort((a, b) => a.y - b.y)[0];
  if (tt) { const v = items.find(i => Math.abs(i.y - tt.y) < 4 && i.x > tt.x + 5 && /USD/i.test(i.s)); if (v) res.total_oc = parseNum(v.s); }
  return res;
}

/** pdfjs: el módulo pdf.js ya cargado. data: ArrayBuffer/Uint8Array. nombre: nombre del archivo (solo para mensajes). */
export async function leerOC(pdfjs, data, nombre = '') {
  const doc = await pdfjs.getDocument({ data: data instanceof Uint8Array ? data : new Uint8Array(data), useSystemFonts: true }).promise;
  const oc = { archivo: nombre, po: null, entrega: null, emision: null, forma_pago: null, total_oc: null, paginas: doc.numPages, lineas: [], avisos: [] };
  for (let p = 1; p <= doc.numPages; p++) {
    const r = parsePagina(await leerPagina(await doc.getPage(p)));
    oc.po = oc.po || r.po; oc.entrega = oc.entrega || r.entrega; oc.emision = oc.emision || r.emision; oc.forma_pago = oc.forma_pago || r.forma_pago;
    if (r.total_oc != null) oc.total_oc = r.total_oc;
    oc.lineas.push(...r.lineas); oc.avisos.push(...r.avisos);
  }
  if (!oc.lineas.length) oc.avisos.push('No encontré líneas de materiales. ¿Es la OC de SAP (la que envía Abastecimiento) y no la PO en inglés del proveedor?');
  if (!oc.po) { const m = /(\d{4})(?!.*\d{4})/.exec(nombre.replace(/\.pdf$/i, '')); if (m) { oc.po = m[1]; oc.avisos.push('El número de OC salió del nombre del archivo, no del PDF.'); } }
  const suma = oc.lineas.reduce((s, l) => s + (l.total || 0), 0);
  oc.suma_lineas = Math.round(suma * 100) / 100;
  if (oc.total_oc != null && Math.abs(oc.suma_lineas - oc.total_oc) > 0.05) oc.avisos.push(`La suma de las líneas (USD ${oc.suma_lineas}) no coincide con el total de la OC (USD ${oc.total_oc}); puede faltar o sobrar una línea.`);
  return oc;
}

/** Une varias OC (varias páginas o varios PDF de una PO consolidada): suma cantidades del mismo código. */
export function unirOC(ocs) {
  const m = new Map();
  ocs.forEach(oc => oc.lineas.forEach(l => {
    const k = l.codigo;
    if (!m.has(k)) m.set(k, { codigo: l.codigo, descripcion: l.descripcion, cantidad: 0, unidad: l.unidad, _n: 0, _oc: [] });
    const t = m.get(k); t.cantidad = Math.round(((t.cantidad || 0) + (l.cantidad || 0)) * 1000) / 1000; t._n++;
    if (!t.unidad && l.unidad) t.unidad = l.unidad;
    if (oc.po && !t._oc.includes(oc.po)) t._oc.push(oc.po);
  }));
  return [...m.values()].map(t => ({ codigo: t.codigo, descripcion: t.descripcion, cantidad: t.cantidad, unidad: t.unidad, _repetida: t._n > 1, _oc: t._oc }));
}

/** Números de OC que se esperan según el # PO del tracker ("1939-1943", "1829-1853-1856-1863 PARCIAL 2", "1866-1876 ENVIO 4"). */
export const numerosDePO = numeroPo => [...new Set((String(numeroPo || '').match(/\b\d{4}\b/g) || []))];
