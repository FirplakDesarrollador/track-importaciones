/* COMEX Track · Importaciones — front-end. Los datos pasan por /api (server.py en local o la función de Vercel); el navegador solo conoce la llave anon para iniciar sesión. */
'use strict';

// ------------------------------------------------------------------ catálogos (= check constraints)
const PRIORIDADES = ['Normal', 'Prioritaria', 'Estratégica'];
const ESTADOS = ['En producción', 'En tránsito', 'En aduana', 'En conteo', 'En liquidación', 'Terminada', 'Cancelada'];
const CERRADOS = ['Terminada', 'Cancelada'];
const TIPOS_CARGA = ['LCL', 'FCL20', 'FCL40', 'Air', 'Express'];
const COND_PAGO_SUG = ['100', '100 BL', 'Credito', '30/70 Despacho', '30/70 BL', '50/50', 'Factoring'];
const EMBARCADOR_SUG = ['Magnum', 'Pasarex', 'Licarga', 'Ultrabox', 'MSC', 'Loft', 'Deplog', 'Amazon', 'Aliexpress', 'Otro'];

// Los 30 campos de la lista SharePoint "Seguimiento Importaciones 2026", en su orden
const FIELDS = [
  { k: 'proveedor_id', sp: 'Proveedor', label: 'Proveedor', t: 'proveedor', req: true, sec: 'po' },
  { k: 'prioridad', sp: 'Prioridad', label: 'Prioridad', t: 'select', opts: PRIORIDADES, req: true, sec: 'po' },
  { k: 'numero_po', sp: '#PO', label: '# PO', t: 'text', req: true, sec: 'po', ph: 'Ej: 1745-1' },
  { k: 'responsable_id', sp: 'Responsable', label: 'Responsable', t: 'responsable', sec: 'po' },
  { k: 'fecha_envio_oc', sp: 'Fecha_Envio_OC', label: 'Fecha envío OC', t: 'date', sec: 'po' },
  { k: 'eta_segun_oc', sp: 'ETA_Segun_OC', label: 'ETA según OC', t: 'date', sec: 'po' },
  { k: 'eta_estimada_fpk', sp: 'ETA_Estimada_FPK', label: 'ETA Firplak (calculada)', t: 'date', sec: 'po', calc: true },
  { k: 'estado_eta', sp: 'Estado_ETA', label: 'Estado', t: 'select', opts: ESTADOS, req: true, sec: 'po' },
  { k: 'condicion_pago', sp: 'Condicion_Pago', label: 'Condición de pago', t: 'text', list: COND_PAGO_SUG, sec: 'pago' },
  { k: 'valor_po', sp: 'Valor_PO', label: 'Valor PO (USD)', t: 'number', step: '0.01', sec: 'pago' },
  { k: 'factura_radicada', sp: 'Factura_Radicada', label: 'Factura radicada', t: 'bool', sec: 'pago' },
  { k: 'factura_radicada_fecha', sp: 'Factura_Radicada_Fecha', label: 'Factura radicada · fecha', t: 'date', sec: 'pago' },
  { k: 'pagos', sp: 'Pagos', label: 'Registro de pagos', t: 'pagos', sec: 'pago' },
  { k: 'embarcador', sp: 'Embarcador', label: 'Embarcador', t: 'text', list: EMBARCADOR_SUG, sec: 'carga' },
  { k: 'tipo_carga', sp: 'Tipo_Carga', label: 'Tipo de carga', t: 'select', opts: TIPOS_CARGA, blank: true, sec: 'carga' },
  { k: 'cant_bultos', sp: 'Can_Bultos', label: 'Cantidad de bultos', t: 'text', sec: 'carga', ph: 'Ej: 48 bultos, 3 pallets' },
  { k: 'peso_kg', sp: 'Peso_KG', label: 'Peso (kg)', t: 'number', step: '0.01', sec: 'carga' },
  { k: 'volumen_m3', sp: 'Volumen_M3', label: 'Volumen (m³)', t: 'number', step: '0.001', sec: 'carga' },
  { k: 'fecha_bodega_origen', sp: 'Fecha_Bodega_Orig', label: 'Fecha bodega origen', t: 'date', sec: 'hitos', hito: 'Bodega origen' },
  { k: 'fecha_estimada_salida', sp: 'Fecha_Estimada_Salida', label: 'Fecha estimada de salida', t: 'date', sec: 'hitos' },
  { k: 'fecha_embarque', sp: 'Fecha_Embarque', label: 'Fecha embarque', t: 'date', sec: 'hitos', hito: 'Embarque' },
  { k: 'eta_puerto', sp: 'ETA_Puerto', label: 'ETA puerto (naviera / Magnum)', t: 'date', sec: 'hitos' },
  { k: 'fecha_llegada_puerto', sp: 'Fecha_Llegada_Puerto', label: 'Fecha llegada a puerto', t: 'date', sec: 'hitos', hito: 'Llegada a puerto' },
  { k: 'fecha_vaciado', sp: 'Fecha_Vaciado', label: 'Fecha de vaciado / desconsolidación', t: 'date', sec: 'hitos', hito: 'Vaciado / desconsolidación' },
  { k: 'fecha_pago_impuestos', sp: 'Fecha_Pago_Impuestos', label: 'Fecha pago de impuestos', t: 'date', sec: 'hitos', hito: 'Pago de impuestos' },
  { k: 'fecha_levante', sp: 'Fecha_Levante', label: 'Fecha levante', t: 'date', sec: 'hitos', hito: 'Levante' },
  { k: 'fecha_salida_puerto', sp: 'Fecha_Salida_Puerto', label: 'Fecha salida de puerto', t: 'date', sec: 'hitos', hito: 'Salida de puerto' },
  { k: 'fecha_llegada_firplak', sp: 'Fecha_Llegada_Firplak', label: 'Fecha llegada a Firplak', t: 'date', sec: 'hitos', hito: 'Llegada a Firplak' },
  { k: 'fecha_entrega_conteo', sp: 'Fecha_Entrega_Conteo', label: 'Fecha entrega conteo', t: 'date', sec: 'hitos', hito: 'Entrega conteo' },
  { k: 'fecha_liquidacion', sp: 'Fecha_Liquidacion', label: 'Fecha liquidación', t: 'date', sec: 'hitos', hito: 'Liquidación' },
  { k: 'fecha_traslado', sp: 'Fecha_Traslado', label: 'Fecha traslado', t: 'date', sec: 'hitos', hito: 'Traslado' },
  { k: 'consolidada_con', sp: 'Consolidada_Con', label: 'Consolidada con', t: 'text', sec: 'otros', ph: 'Otras PO del mismo embarque' },
  { k: 'leadtime_real_dias', sp: 'Leadtime_Real', label: 'Tiempo total (días)', t: 'computed', sec: 'otros' },
  { k: 'observaciones', sp: 'Observaciones', label: 'Observaciones', t: 'textarea', sec: 'otros' },
  { k: 'materiales', sp: 'Materiales OC', label: 'Materiales de la OC', t: 'materiales', sec: 'mat' },
];
const HITOS = FIELDS.filter(f => f.hito);
// Fechas que guardan su fuente en <campo>_fuente (manual, correo:<id>, aduanimex:<archivo>…) y quedan en importaciones_historial
const CON_FUENTE = [...HITOS.map(h => h.k), 'factura_radicada_fecha', 'eta_puerto', 'fecha_estimada_salida'];
const fuenteTxt = f => !f ? '' : f === 'manual' ? 'Registro manual' : f.startsWith('correo:') ? 'Correo' : f.startsWith('aduanimex:') ? 'Reporte Aduanimex' : f.startsWith('appcontabilidad:') ? 'App de contabilidad (radicado ' + f.slice(16) + ')' : f === 'regla_liquidacion' ? 'Regla: igual a la liquidación' : f === 'regla_llegada+1habil' ? 'Regla: día hábil siguiente a la llegada' : f;


// ------------------------------------------------------------------ ficha nueva (paso 4: rediseño visual; no agrega ni quita datos)
const FLD = k => FIELDS.find(f => f.k === k);
function fldHtml(k, r, label) {
  const f = FLD(k);
  return `<div class="fld"><div class="k">${esc(label || f.label)}</div><div class="v">${fieldDisplay(f, r)}</div></div>`;
}
function fldVacio(k, r) {
  const v = r[k];
  if (k === 'materiales') return !matList(r).length;
  if (k === 'factura_radicada') return false;                       // «No» es un dato
  if (k === 'leadtime_real_dias') return v == null;
  return v === null || v === undefined || String(v).trim() === '';
}
// Grupo de campos: los que tienen dato se muestran; los vacíos se agrupan al final en «Sin datos».
function grupoCampos(keys, r, cols) {
  const con = keys.filter(k => !fldVacio(k, r)), sin = keys.filter(k => fldVacio(k, r));
  return (con.length ? `<div class="d-grid ${cols || ''}">${con.map(k => fldHtml(k, r)).join('')}</div>` : '<p class="text-sm text-slate-600">Sin datos registrados.</p>')
    + (sin.length ? `<details class="d-sin"><summary>Sin datos (${sin.length})</summary><div class="text-xs text-slate-600 mt-1">${sin.map(k => esc(FLD(k).label)).join(' · ')}</div></details>` : '');
}
// Solo se marca «Parcial» cuando el número lo dice («1864-1 PARCIAL»). Un número como 1930-1934 no indica si es parcial o consolidada, así que no se marca.
function tipoPo(r) {
  const orig = originalesDe(r);
  if (orig.length) return { tipo: 'consolidada', txt: `Consolidada de ${orig.length} POs: ${orig.map(o => o.numero_po).join(', ')}` };
  if (esConsolidada(r)) return { tipo: 'original', txt: String(r.consolidada_con) };
  if (/parcial/i.test(String(r.numero_po))) return { tipo: 'parcial', txt: 'Parcial' };
  return null;
}
function chipsAlertasHtml(r) {
  const out = [], a = r._pago || pagoAlertas(r);
  if (a.consolidada) a.porPo.forEach(x => x.items.filter(i => i.nivel !== 'info').forEach(i => out.push(`<span class="d-chip ${i.nivel === 'roja' ? 'roja' : 'aviso'}">${i.nivel === 'roja' ? '⚠' : '•'} PO ${esc(x.po)}: ${esc(i.txt.replace(/\.$/, ''))}</span>`)));
  else a.items.filter(i => i.nivel !== 'info').forEach(i => out.push(`<span class="d-chip ${i.nivel === 'roja' ? 'roja' : 'aviso'}">${i.nivel === 'roja' ? '⚠' : '•'} ${esc(i.txt.replace(/\.$/, ''))}</span>`));
  const fa = r._factura !== undefined ? r._factura : facturaAlerta(r);
  if (fa) out.push(`<span class="d-chip ${fa.nivel === 'alerta' ? 'factura' : 'gris'}" title="${esc(fa.txt)}">▤ ${fa.nivel === 'alerta' ? 'Factura aún no radicada' : 'Revisar casilla de factura'}</span>`);
  const e = r._eta || etaCalcDe(r);
  if (e.retraso) out.unshift(retrasoChip(r));
  if (r._venc) out.push('<span class="d-chip roja">ETA vencida</span>');
  return { html: out.join(''), n: out.length };
}
const D_OPEN = {};   // recuerda qué secciones abrió/cerró el usuario en esta visita a la ficha
function seccionHtml(id, titulo, cuerpo, abierta, badge) {
  return `<details class="d-sec" data-sec="${id}"${abierta ? ' open' : ''}><summary><span class="d-sec-t">${esc(titulo)}</span>${badge || ''}</summary><div class="d-sec-b" id="dsec_${id}">${cuerpo}</div></details>`;
}
function renderFichaNueva(r) {
  // ---- fechas grandes
  const emb = r.fecha_embarque ? fdate(r.fecha_embarque) : null;
  const etaE = r._eta || etaCalcDe(r), etaHtml = etaE.fecha ? etaDetalleHtml(r) : (etaE.sinRegla ? '<span class="sin">sin fecha</span><div class="text-xs text-slate-600 font-normal">Sin regla / falta dato: ' + esc(etaE.motivo) + '</div>' : null);
  $('dFechasClave').innerHTML = `
    <div class="d-fecha"><div class="d-fecha-k">Fecha de embarque</div><div class="d-fecha-v ${emb ? '' : 'sin'}">${emb || 'sin fecha'}</div>
      <div class="d-fecha-sub">Salida estimada: <b>${r.fecha_estimada_salida ? fdate(r.fecha_estimada_salida) : 'sin fecha'}</b> · ETA puerto: <b>${r.eta_puerto ? fdate(r.eta_puerto) : 'sin fecha'}</b>${r.eta_puerto_fuente ? ` <span class="text-slate-500">(${esc(fuenteTxt(r.eta_puerto_fuente))})</span>` : ''}${r.fecha_llegada_puerto ? ` · Llegó a puerto: <b>${fdate(r.fecha_llegada_puerto)}</b>` : ''}</div></div>
    <div class="d-fecha"><div class="d-fecha-k">Fecha estimada de llegada (ETA Firplak)</div><div class="d-fecha-v eta ${etaHtml ? '' : 'sin'}">${etaHtml || 'sin fecha'}</div>
      <div class="d-fecha-sub">ETA según OC: <b>${r.eta_segun_oc ? fdate(r.eta_segun_oc) : 'sin fecha'}</b></div></div>`;
  // ---- resumen corto
  const val = k => fldVacio(k, r) ? '<span class="text-slate-500 font-normal">sin dato</span>' : fieldDisplay(FLD(k), r);
  $('dResumen').innerHTML = [['tipo_carga', 'Tipo de carga'], ['valor_po', 'Valor PO'], ['condicion_pago', 'Condición de pago'], ['responsable_id', 'Responsable']]
    .map(([k, l]) => `<div class="d-res-i"><span class="d-res-k">${l}</span><span class="d-res-v">${val(k)}</span></div>`).join('');
  const tp = tipoPo(r); $('dTipoPo').innerHTML = tp ? `<span class="d-chip tipo" title="${esc(tp.txt)}">${esc(tp.tipo === 'consolidada' ? 'Consolidada' : tp.tipo === 'parcial' ? 'Parcial' : tp.txt)}</span>` : '';
  const ch = chipsAlertasHtml(r);
  $('dAlertas').innerHTML = ch.html || '<span class="text-xs text-slate-500">Sin alertas</span>';

  // ---- secciones
  const a = r._pago || pagoAlertas(r), fa = r._factura !== undefined ? r._factura : facturaAlerta(r);
  const hayAlertas = !!(a.top || fa || etaE.retraso);
  const nAlert = a.items.filter(i => i.nivel !== 'info').length + (fa ? 1 : 0) + (etaE.retraso ? 1 : 0);
  const badgeAl = hayAlertas ? `<span class="d-chip ${a.top === 'roja' || etaE.retraso ? 'roja' : fa && fa.nivel === 'alerta' && !a.top ? 'factura' : a.top === 'aviso' ? 'aviso' : 'gris'}">${nAlert} alerta${nAlert > 1 ? 's' : ''}</span>` : '';
  const mats = matList(r);
  const pagoHtml = `<div id="slot_pagos"></div>`;
  const secs = [
    seccionHtml('alertas', 'Alertas', `<div id="slot_alertas"></div>`, D_OPEN.alertas ?? hayAlertas, badgeAl),
    seccionHtml('materiales', 'Materiales', mats.length ? matTable(r) : '<p class="text-sm text-slate-600">Sin materiales registrados.</p>', D_OPEN.materiales ?? false, mats.length ? `<span class="d-count">${mats.length} línea${mats.length > 1 ? 's' : ''}</span>` : ''),
    seccionHtml('pagos', 'Pagos y alertas de pago', pagoHtml, D_OPEN.pagos ?? false, `<span class="d-count">${pagosReg(r).length} pago${pagosReg(r).length !== 1 ? 's' : ''}</span>`),
    seccionHtml('factura', 'Factura', (originalesDe(r).length ? facturaOrigEditorHtml(originalesDe(r), 'ficha') : grupoCampos(['factura_radicada', 'factura_radicada_fecha'], r)) + `<div id="slot_factura"></div>`, D_OPEN.factura ?? false),
    seccionHtml('logistica', 'Logística / aduana', (originalesDe(r).length ? fechasOrigEditorHtml(originalesDe(r), 'ficha', r) : '') + `<div class="flex items-start justify-between mb-3 gap-3"><div><div class="text-sm font-bold text-slate-900">Línea de tiempo de la importación (11 hitos)</div><div class="text-xs text-slate-500">Desde bodega en origen hasta traslado. Entre hitos se muestran los días transcurridos.</div></div><div id="slot_lead" class="text-right"></div></div><div id="slot_stepper"></div><div id="slot_stepperWarn"></div>
        <div class="mt-4">${grupoCampos(['fecha_envio_oc', 'fecha_bodega_origen', 'fecha_estimada_salida', 'fecha_embarque', 'eta_puerto', 'fecha_llegada_puerto', 'fecha_vaciado', 'fecha_pago_impuestos', 'fecha_levante', 'fecha_salida_puerto', 'fecha_llegada_firplak', 'fecha_entrega_conteo', 'fecha_liquidacion', 'fecha_traslado', 'embarcador', 'cant_bultos', 'eta_segun_oc', 'eta_estimada_fpk', 'leadtime_real_dias', 'consolidada_con', 'prioridad', 'estado_eta', 'proveedor_id', 'numero_po'], r)}</div>`, D_OPEN.logistica ?? false),
    seccionHtml('peso', 'Peso / volumen', grupoCampos(['peso_kg', 'volumen_m3'], r), D_OPEN.peso ?? false),
    seccionHtml('obs', 'Observaciones', grupoCampos(['observaciones'], r), D_OPEN.obs ?? false),
    seccionHtml('historial', 'Historial', '<div id="slot_hist"></div>', D_OPEN.historial ?? false),
  ];
  $('dSecciones').innerHTML = secs.join('');
  // mover los bloques ya dibujados (línea de tiempo, pagos, historial) a sus secciones
  const mv = (from, to) => { const e = $(from), t = $(to); if (e && t) t.appendChild(e); };
  mv('stepper', 'slot_stepper'); mv('stepperWarn', 'slot_stepperWarn'); mv('dLeadBadge', 'slot_lead'); mv('historial', 'slot_hist');
  // pagos: se separa en alertas / pagos / factura sin cambiar su contenido
  const pg = $('pagos');
  $('slot_pagos').appendChild(pg);
  repartirPagos(r);
  if (etaE.retraso) { const al = $('slot_alertas'); if (al.querySelector('p.text-sm') && /Sin alertas/.test(al.textContent)) al.innerHTML = ''; al.insertAdjacentHTML('afterbegin', `<div class="p-2.5 rounded-lg border text-sm bg-rose-50 border-rose-300 text-rose-900 mb-1.5"><b>⚓ ${etaE.retrasoTxt}:</b> ${etaE.retraso} día${etaE.retraso > 1 ? 's' : ''}. La carga llegó a puerto el ${fdate(filaEta(r).fecha_llegada_puerto)} y la ETA calculada era ${fdate(etaE.calculada)}. ${esc(etaE.retrasoExp)} = <b>${fdate(etaE.fecha)}</b>.</div>`); }
  document.querySelectorAll('#dSecciones details.d-sec').forEach(d => d.addEventListener('toggle', () => { D_OPEN[d.dataset.sec] = d.open; }));
}
// Reparte el panel de pagos ya dibujado: los avisos van a «Alertas», la tarjeta de factura a «Factura», y la condición y el registro quedan en «Pagos». No cambia ningún contenido.
function repartirPagos(r) {
  const pg = $('pagos'), al = $('slot_alertas'), fa = $('slot_factura');
  if (!pg || !al) return;
  [...pg.children].forEach(c => {
    const t = c.textContent.trim();
    if (c.classList.contains('space-y-1.5') || [...c.children].some(x => x.classList.contains('space-y-1.5')) || (c.classList.contains('text-xs') && /^Vencimiento del saldo/.test(t))) al.appendChild(c);
    else if (c.classList.contains('space-y-2')) {   // consolidada: una línea por PO original
      [...c.querySelectorAll('.pago-po-linea')].forEach(l => {
        const hijos = [...l.children], avisos = hijos.slice(1);
        if (avisos.length) { const w = document.createElement('div'); w.className = 'pago-po-linea'; w.appendChild(hijos[0].cloneNode(true)); avisos.forEach(h => w.appendChild(h)); al.appendChild(w); }
      });
      c.remove();
    } else if (c.classList.contains('pago-po-linea')) {
      const hijos = [...c.children], avisos = hijos.filter(h => h !== hijos[0] && ((h.querySelector('.border') && /Alerta:|Aviso:|Info:/.test(h.textContent)) || /^Vencimiento del saldo/.test(h.textContent.trim()) || /^Sin alertas/.test(h.textContent.trim())));
      if (avisos.length) { const w = document.createElement('div'); w.className = 'pago-po-linea'; w.appendChild(hijos[0].cloneNode(true)); avisos.forEach(h => w.appendChild(h)); al.appendChild(w); }
      c.remove();
    } else if (/^▤/.test(t)) al.appendChild(c);
    else if (/^Factura radicada:/.test(t) && fa) fa.appendChild(c);
  });
  if (!al.children.length) al.innerHTML = '<p class="text-sm text-slate-600">Sin alertas.</p>';
}

// ------------------------------------------------------------------ pagos: registro y alertas (paso 4)
// Cada PO tiene un registro de pagos (columna `pagos`, lista de { fecha, concepto, valor, unidad, nota, fuente, po }).
// Las columnas anticipo1_fecha_pago / anticipo2_* siguen en la base pero la app ya no las muestra ni las escribe.
const CONCEPTOS_PAGO = ['Anticipo 1', 'Anticipo 2 / Saldo', 'Pago 100%', 'Otro'];
const UNIDADES_PAGO = ['USD', '%'];
const COND_CIEN_TXT = ['100', '100 anticipado', '100 bl'];
// Mientras la columna `pagos` no exista en la base, se usa la misma regla de la migración (supabase/migrations/20261211_pagos_registro.sql) en memoria.
function pagosLegacy(r) {
  const out = [], cien = COND_CIEN_TXT.includes(String(r.condicion_pago || '').trim().toLowerCase());
  if (r.anticipo1_fecha_pago) out.push({ fecha: r.anticipo1_fecha_pago, concepto: cien ? 'Pago 100%' : 'Anticipo 1', nota: 'Migrado de anticipo1_fecha_pago', ...(r.anticipo1_fecha_pago_fuente ? { fuente: r.anticipo1_fecha_pago_fuente } : {}) });
  if (r.anticipo2_fecha_pago) out.push({ fecha: r.anticipo2_fecha_pago, concepto: 'Anticipo 2 / Saldo', nota: 'Migrado de anticipo2_fecha_pago' + (r.anticipo2_momento ? ` (momento: ${r.anticipo2_momento})` : ''), ...(r.anticipo2_fecha_pago_fuente ? { fuente: r.anticipo2_fecha_pago_fuente } : {}) });
  return out;
}
const pagosNorm = l => (l || []).map(p => JSON.stringify([p.fecha ?? null, p.concepto ?? null, p.valor === null || p.valor === undefined || p.valor === '' ? null : Number(p.valor), p.valor === null || p.valor === undefined || p.valor === '' ? null : (p.unidad || 'USD'), p.nota || null, p.po || null, p.fuente || null]));
const pagosReg = r => Array.isArray(r?.pagos) ? r.pagos : pagosLegacy(r);
const pagoValTxt = p => (p.valor === null || p.valor === undefined || p.valor === '') ? '' : (p.unidad === '%' ? fnum(p.valor, 2) + ' %' : fusd(p.valor));

// Condición de pago → qué se paga y cuándo. Los % salen del texto («30/70 BL», «50/50», «30/70BL»). Lo que no se reconoce no genera alerta.
function parseCondicion(txt) {
  const t = String(txt || '').trim().toLowerCase();
  if (!t) return null;
  if (/^100(\s+anticipado)?$/.test(t)) return { tipo: 'cien', desc: '100 % anticipado (para fabricar o para despachar)' };
  if (/^100\s*bl$/.test(t)) return { tipo: 'cien_bl', bl: true, desc: '100 % a los 20 días del BL' };
  const m = t.match(/^(\d{1,3})\s*\/\s*(\d{1,3})\s*(.*)$/);
  if (m) { const p1 = Number(m[1]), p2 = Number(m[2]), bl = /bl/.test(m[3]); return { tipo: 'split', bl, p1, p2, desc: bl ? `${p1} % anticipado y ${p2} % a los 20 días del BL` : `${p1} % anticipado y ${p2} % para despachar` }; }
  return null;
}
const BL_DIAS = 20;   // saldo a los 20 días del BL; BL = fecha_embarque (el tracker no tiene columna de BL)
// Alertas de pago. nivel: 'roja' | 'aviso' | 'info'. Sin alerta si la PO está Terminada/Cancelada o la condición es crédito, factoring, tarjeta o vacía.
function pagoAlertas(r) {
  const orig = originalesDe(r);
  if (orig.length) return pagoAlertasConsolidada(r, orig);
  const parc = parcialDePo(r);
  if (parc) return pagoAlertasParcial(r, parc);
  return pagoAlertasBase(r, pagosReg(r), estadoPor(r));
}
// Parcial creado con «Dividir en parcial»: la nota queda en observaciones como «Parcial de <base>» al inicio de una línea.
// Acepta «Parcial de PO 1922» y notas después del número («Parcial de 1898 - viene con UPS», «Parcial de 1913, por desabastecimiento»).
// Solo cuenta al inicio de línea, para no confundir textos como «nacionalización parcial de la tubería».
function parcialDePo(r) {
  const m = String(r?.observaciones || '').match(/(?:^|\n)[ \t]*parcial de\s+(?:la\s+)?(?:po\s+)?([^\n;|,]+)/i);
  if (!m) return null;
  const n = m[1].split(/\s[-–]\s/)[0].replace(/[\s.]+$/, '').trim();
  return n || null;
}
// Busca la PO original de un parcial: por número exacto o, si se dividió una PO «N» y quedó renombrada «N-1» (convención de «Dividir en parcial»), por «N-1».
// Si hay varias candidatas «N-1» que no son parciales, no se adivina: devuelve null.
function buscarOriginalDeParcial(r, num) {
  if (typeof S === 'undefined' || !S.todas) return null;
  const k = String(num).trim().toLowerCase(), otras = S.todas.filter(o => o.id !== r.id);
  const exact = otras.find(o => String(o.numero_po).trim().toLowerCase() === k);
  if (exact) return exact;
  if (!/^\d+$/.test(k)) return null;
  const ren = otras.filter(o => String(o.numero_po).trim().toLowerCase() === k + '-1' && !parcialDePo(o));
  return ren.length === 1 ? ren[0] : null;
}
// Pagos que cuentan para la PO original: los suyos, los de su consolidada que llevan su PO y los del propio parcial.
function pagosDeOriginalParaParcial(r, orig) {
  const k = String(orig.numero_po).trim().toLowerCase(), out = [...pagosReg(orig)];
  let cons = null;
  if (esConsolidada(orig) && typeof S !== 'undefined' && S.todas) {
    const n = String(orig.consolidada_con).trim().slice(CONS_PREF.length).split(' | ')[0].trim().toLowerCase();
    cons = S.todas.find(c => c.id !== orig.id && String(c.numero_po).trim().toLowerCase() === n) || null;
    if (cons) out.push(...pagosReg(cons).filter(p => String(p.po || '').trim().toLowerCase() === k));
  }
  out.push(...pagosReg(r));
  return { pagos: out, cons };
}
// Regla de Catalina: «los parciales nunca generan alertas de pago propias salvo que la original no tenga pagos registrados y la condición de pago lo requiera».
function pagoAlertasParcial(r, num) {
  const res = { items: [], top: null, cond: null, venc: null, parcial: true, parcialDe: num };
  if (CERRADOS.includes(estadoPor(r))) return res;
  const info = txt => { res.items.push({ nivel: 'info', txt }); return res; };
  const orig = buscarOriginalDeParcial(r, num);
  if (!orig) return info('Parcial de PO ' + num + ' (no se encontró la PO original en el tracker); no genera alertas de pago propias.');
  const nom = String(orig.numero_po).trim();
  if (CERRADOS.includes(estadoPor(orig))) return info('Parcial de PO ' + nom + ': la PO original está ' + estadoPor(orig).toLowerCase() + '; sin alertas de pago.');
  const { pagos, cons } = pagosDeOriginalParaParcial(r, orig);
  if (pagos.length) return info('Parcial de PO ' + nom + (cons ? ', consolidada en ' + String(cons.numero_po).trim() : '') + ': pagos controlados en la PO original.');
  const cond = orig.condicion_pago || r.condicion_pago;
  if (!parseCondicion(cond)) return res;
  // La original no tiene ningún pago registrado y su condición exige pago: se muestra la alerta de la original.
  const emb = r.fecha_embarque || orig.fecha_embarque || null;
  const base = pagoAlertasBase({ ...r, condicion_pago: cond, fecha_embarque: emb }, [], estadoPor(r));
  return { ...res, ...base, items: base.items.map(i => ({ ...i, txt: 'PO original ' + nom + ': ' + i.txt })), parcial: true, parcialDe: num };
}
// Proveedores de una PO consolidada (multi-proveedor): agrupa las POs originales por proveedor.
// Varios proveedores: «CUSTOM MOLDED PRODUCTS (1950, 1953) + RISING DRAGON INTERNATIONAL INC (1957)». Un solo proveedor: solo su nombre.
const ordenPo = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true });
function gruposProveedor(orig) {
  const m = new Map();
  [...orig].sort((a, b) => ordenPo(a.numero_po, b.numero_po)).forEach(o => {
    const k = o.proveedor_id || String(o.proveedor || '').trim().toUpperCase();
    if (!m.has(k)) m.set(k, { id: o.proveedor_id || null, nombre: String(o.proveedor || '—').trim(), pos: [] });
    m.get(k).pos.push(String(o.numero_po).trim());
  });
  return [...m.values()];
}
function textoProveedores(grupos) {
  if (!grupos.length) return '';
  if (grupos.length === 1) return grupos[0].nombre;
  return grupos.map(g => `${g.nombre} (${g.pos.join(', ')})`).join(' + ');
}
// Texto de proveedores de una fila: el agrupado si es consolidada con originales vinculadas y más de un proveedor; si no, su proveedor.
function proveedorTxt(r) {
  const orig = originalesDe(r);
  if (!orig.length) return r.proveedor || '';
  const g = gruposProveedor(orig);
  return g.length > 1 ? textoProveedores(g) : (r.proveedor || g[0]?.nombre || '');
}
// Ids de proveedor de una fila, incluidos los de sus POs originales si es consolidada (para el filtro de proveedor).
function proveedorIdsDe(r) {
  const ids = new Set([r.proveedor_id].filter(Boolean));
  originalesDe(r).forEach(o => { if (o.proveedor_id) ids.add(o.proveedor_id); });
  return ids;
}
// Originales de una PO consolidada: las que quedaron marcadas «Consolidada en <número de esta PO>» (no se borran, solo se ocultan).
function originalesDe(r) {
  const n = String(r?.numero_po || '').trim().toLowerCase(); if (!n || typeof S === 'undefined' || !S.todas) return [];
  return S.todas.filter(o => o.id !== r.id && esConsolidada(o) && String(o.consolidada_con).trim().slice(CONS_PREF.length).split(' | ')[0].trim().toLowerCase() === n);
}
// Consolidada: las alertas de pago se calculan por cada PO original, con la condición de pago de esa original y solo los pagos del registro que llevan su PO.
function pagoAlertasConsolidada(r, orig) {
  const est = estadoPor(r), reg = pagosReg(r), porPo = [];
  const nums = new Set(orig.map(o => String(o.numero_po).trim()));
  orig.forEach(o => {
    const regO = reg.filter(p => String(p.po || '').trim() === String(o.numero_po).trim());
    const a = pagoAlertasBase({ ...r, condicion_pago: o.condicion_pago }, regO, est);
    porPo.push({ po: String(o.numero_po).trim(), condicion_pago: o.condicion_pago, pagos: regO.length, ...a });
  });
  const sueltos = reg.filter(p => !nums.has(String(p.po || '').trim()));
  const items = porPo.flatMap(x => x.items.map(i => ({ ...i, po: x.po })));
  const rank = { roja: 3, aviso: 2, info: 1 };
  const tops = porPo.map(x => x.top).filter(Boolean).sort((a, b) => rank[b] - rank[a]);
  return { items, top: tops[0] || null, cond: null, venc: null, porPo, sueltos, consolidada: true };
}
function pagoAlertasBase(r, reg, est) {
  const res = { items: [], top: null, cond: null, venc: null };
  if (CERRADOS.includes(est)) return res;
  const c = parseCondicion(r.condicion_pago); if (!c) return res;
  res.cond = c;
  const tiene = con => reg.some(p => p.concepto === con);
  const emb = !!r.fecha_embarque || est !== 'En producción';
  const add = (nivel, txt) => res.items.push({ nivel, txt });
  const saldoBL = (con, pct) => {
    if (!r.fecha_embarque) { add('info', `El saldo (${pct} %) vence ${BL_DIAS} días después del BL; aún no hay fecha de embarque (BL).`); return; }
    const venc = sumarDias(r.fecha_embarque, BL_DIAS); res.venc = venc;
    if (tiene(con)) return;
    const d = ddiff(venc, todayBog());
    if (d < 0) add('roja', `Saldo ${pct} % vencido el ${fdate(venc)} (hace ${-d} d) y sin pago registrado.`);
    else if (d <= 5) add('aviso', `Saldo ${pct} % vence el ${fdate(venc)} (${d === 0 ? 'hoy' : 'en ' + d + ' d'}).`);
    else add('info', `Saldo ${pct} % vence el ${fdate(venc)} (en ${d} d), ${BL_DIAS} días después del BL (${fdate(r.fecha_embarque)}).`);
  };
  if (c.tipo === 'cien') {
    if (!tiene('Pago 100%')) emb ? add('roja', 'Falta el pago del 100 % (la PO ya tiene embarque o va en tránsito).') : add('aviso', 'Pendiente pago 100 % (antes de despachar).');
  } else if (c.tipo === 'cien_bl') {
    saldoBL('Pago 100%', 100);
  } else if (c.tipo === 'split') {
    // Un «Pago 100%» registrado cubre toda la PO aunque la condición sea 30/70, 50/50, etc.
    if (tiene('Pago 100%')) return res;
    if (!tiene('Anticipo 1')) add('roja', `Falta anticipo ${c.p1} %.`);
    if (c.bl) saldoBL('Anticipo 2 / Saldo', c.p2);
    else if (!tiene('Anticipo 2 / Saldo')) emb ? add('roja', `Falta saldo ${c.p2} % para despachar.`) : add('aviso', `Saldo ${c.p2} % pendiente (se paga para despachar).`);
  }
  const rank = { roja: 3, aviso: 2, info: 1 };
  res.items.sort((a, b) => rank[b.nivel] - rank[a.nivel]);
  res.top = res.items.length && res.items[0].nivel !== 'info' ? res.items[0].nivel : null;
  return res;
}
const PAGO_CHIP = { roja: 'bg-rose-50 text-rose-800 border-rose-300', aviso: 'bg-amber-50 text-amber-800 border-amber-300' };
function pagoChip(r) {
  const a = r._pago || pagoAlertas(r), it = a.items.find(x => x.nivel === a.top); if (!it) return '';
  if (a.consolidada) { const n = a.porPo.filter(x => x.top).length; return `<span class="px-1.5 py-0.5 rounded border text-xs font-semibold ${PAGO_CHIP[a.top]}" title="${esc(a.items.filter(x => x.nivel !== 'info').map(x => 'PO ' + x.po + ': ' + x.txt).join(' · '))}">${a.top === 'roja' ? '⚠' : '•'} Pago: ${n} PO${n > 1 ? 's' : ''} con alerta</span>`; }
  return `<span class="px-1.5 py-0.5 rounded border text-xs font-semibold ${PAGO_CHIP[a.top]}" title="${esc(it.txt)}">${a.top === 'roja' ? '⚠' : '•'} ${esc(it.txt.replace(/\.$/, '').replace(/ \(.*\)$/, ''))}</span>`;
}

// Factura radicada: sigue aparte (la llena la app de contabilidad); no es parte de los anticipos.
function facturaDe(r) {
  return { fecha: r.factura_radicada_fecha, fuente: r.factura_radicada_fecha_fuente,
    estado: (r.factura_radicada || r.factura_radicada_fecha) ? 'hecho' : (r.fecha_llegada_firplak ? 'revisar' : 'pendiente'),
    nota: r.factura_radicada && !r.factura_radicada_fecha ? 'Radicada (sin fecha registrada)' : r.factura_radicada_fecha && !r.factura_radicada ? 'Radicada según contabilidad; la casilla «Factura radicada» sigue en No' : '' };
}
// Alerta de factura: la PO ya está embarcada (fecha de embarque o en tránsito o después), no está Terminada/Cancelada y «Factura radicada» dice No.
// Vacío/null: no se alerta (no hay ninguno hoy; la columna es verdadero/falso). No + fecha de radicación puesta por contabilidad: no se alerta y se muestra como «revisar la casilla».
function facturaAlerta(r) {
  const orig = originalesDe(r);
  if (orig.length) return facturaAlertaConsolidada(r, orig);
  const est = estadoPor(r);
  if (CERRADOS.includes(est)) return null;
  const emb = !!r.fecha_embarque || est !== 'En producción';
  if (!emb) return null;
  if (r.factura_radicada !== false) return null;
  if (r.factura_radicada_fecha) return { nivel: 'revisar', txt: `«Factura radicada» dice No, pero contabilidad registró la fecha ${fdate(r.factura_radicada_fecha)}: revisa la casilla.` };
  return { nivel: 'alerta', txt: 'Factura aún no radicada' };
}
// Consolidada: la factura radicada se evalúa por cada PO original (cada una conserva su casilla y su fecha).
// Embarcada = según la consolidada (viaja junta); Terminada/Cancelada: sin alerta.
function facturaAlertaConsolidada(r, orig) {
  const est = estadoPor(r);
  if (CERRADOS.includes(est)) return null;
  const emb = !!r.fecha_embarque || est !== 'En producción';
  if (!emb) return null;
  const faltan = [], revisar = [];
  orig.forEach(o => {
    if (o.factura_radicada !== false) return;
    (o.factura_radicada_fecha ? revisar : faltan).push(String(o.numero_po).trim());
  });
  if (faltan.length) {
    const lista = faltan.map(p => 'PO ' + p).join(', ');
    return { nivel: 'alerta', txt: `Factura aún no radicada: ${lista}${revisar.length ? `. Revisar la casilla de ${revisar.map(p => 'PO ' + p).join(', ')}` : ''}.`, faltan, revisar };
  }
  if (revisar.length) return { nivel: 'revisar', txt: `${revisar.map(p => 'PO ' + p).join(', ')}: «Factura radicada» dice No, pero contabilidad registró la fecha de radicación: revisa la casilla.`, faltan, revisar };
  return null;
}
const facturaRadicadaDe = o => !!(o.factura_radicada || o.factura_radicada_fecha);
// Estado de la factura de una consolidada según sus originales (para la marca «F» de la lista).
function facturaDeConsolidada(r, orig) {
  const n = orig.filter(facturaRadicadaDe).length;
  return { fecha: null, fuente: null, estado: n === orig.length ? 'hecho' : n ? 'revisar' : (r.fecha_llegada_firplak ? 'revisar' : 'pendiente'),
    nota: `${n} de ${orig.length} POs originales con factura radicada` };
}
const FACT_CHIP = 'fact-chip';
const PAGO_TXT = { hecho: 'Hecho', pendiente: 'Pendiente', revisar: 'Revisar', na: 'No aplica' };
const PAGO_CLS = { hecho: 'bg-emerald-50 text-emerald-800 border-emerald-200', pendiente: 'bg-slate-50 text-slate-700 border-slate-200',
  revisar: 'bg-amber-50 text-amber-800 border-amber-200', na: 'bg-white text-slate-600 border-slate-200' };
function pagosMini(r) {
  const origF = originalesDe(r);
  const f = origF.length ? facturaDeConsolidada(r, origF) : facturaDe(r), fa = r._factura !== undefined ? r._factura : facturaAlerta(r);
  const chipF = fa ? `<span class="px-1.5 py-0.5 rounded border text-xs font-semibold ${fa.nivel === 'alerta' ? FACT_CHIP : 'fact-revisar'}" title="${esc(fa.txt)}">${fa.nivel === 'alerta' ? '▤ Factura aún no radicada' : '▤ Revisar casilla de factura'}</span>` : '';
  return `<div class="mt-1 flex flex-wrap gap-1">${pagoChip(r)}${chipF}<span class="px-1.5 py-0.5 rounded border text-xs font-semibold ${PAGO_CLS[f.estado]}" title="Factura radicada: ${PAGO_TXT[f.estado]}${f.fecha ? ' · ' + fdate(f.fecha) : ''}${origF.length ? ' · ' + esc(f.nota) : ''}">F ${f.estado === 'hecho' ? '✓' : f.estado === 'revisar' ? '!' : '·'}</span></div>`;
}
function pagosTablaHtml(lista) {
  if (!lista.length) return '<p class="text-sm text-slate-600">Sin pagos registrados.</p>';
  const ord = [...lista].sort((a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')));
  return `<table class="ktbl"><thead><tr><th>Fecha</th><th>Concepto</th><th class="n">Valor</th><th>PO</th><th>Nota</th></tr></thead><tbody>${ord.map(p =>
    `<tr><td class="whitespace-nowrap">${p.fecha ? fdate(p.fecha) : '—'}</td><td>${esc(p.concepto || '—')}</td><td class="n">${esc(pagoValTxt(p) || '—')}</td><td>${esc(p.po || '')}</td><td>${esc(p.nota || '')}${p.fuente && p.fuente !== 'manual' ? ` <span class="text-xs text-slate-500">(${esc(fuenteTxt(p.fuente))})</span>` : ''}</td></tr>`).join('')}</tbody></table>`;
}
const AL_CLS = { roja: 'bg-rose-50 border-rose-300 text-rose-900', aviso: 'bg-amber-50 border-amber-300 text-amber-900', info: 'bg-slate-50 border-slate-200 text-slate-700' };
const AL_ICO = { roja: '⚠ Alerta', aviso: '• Aviso', info: 'Info' };
const alItemsHtml = items => `<div class="space-y-1.5">${items.map(x => `<div class="p-2.5 rounded-lg border text-sm ${AL_CLS[x.nivel]}"><b>${AL_ICO[x.nivel]}:</b> ${esc(x.txt)}</div>`).join('')}</div>`;
function condTxt(cond) { const c = parseCondicion(cond); return `${esc(cond || '—')}${c ? ` — ${esc(c.desc)}` : ''}`; }
function renderPagos(r) {
  const a = r._pago || pagoAlertas(r), origF = originalesDe(r), f = origF.length ? facturaDeConsolidada(r, origF) : facturaDe(r), fa = r._factura !== undefined ? r._factura : facturaAlerta(r);
  let cab;
  if (a.consolidada) {
    cab = `<div class="text-sm text-slate-700 mb-2"><b>PO consolidada:</b> las alertas de pago se calculan por cada PO original, con la condición de pago de cada una y los pagos del registro que llevan su número.</div>
      <div class="space-y-2 mb-3">${a.porPo.map(x => `<div class="pago-po-linea">
        <div class="text-sm font-semibold text-slate-800">PO ${esc(x.po)} · <span class="font-normal">Condición: ${condTxt(x.condicion_pago)}</span>${x.pagos ? ` <span class="font-normal text-xs text-slate-500">· ${x.pagos} pago${x.pagos > 1 ? 's' : ''} registrado${x.pagos > 1 ? 's' : ''}</span>` : ' <span class="font-normal text-xs text-slate-500">· sin pagos registrados</span>'}</div>
        ${x.items.length ? `<div class="mt-1">${alItemsHtml(x.items)}</div>` : `<div class="text-xs text-slate-600 mt-0.5">${CERRADOS.includes(r._estado) ? 'Sin alertas (PO terminada o cancelada).' : parseCondicion(x.condicion_pago) ? 'Sin alertas de pago.' : 'Sin alertas de pago para esta condición.'}</div>`}
        ${x.cond && x.cond.bl && x.venc ? `<div class="text-xs text-slate-600 mt-1">Vencimiento del saldo: <b>${fdate(x.venc)}</b> (fecha de embarque ${fdate(r.fecha_embarque)} + ${BL_DIAS} d).</div>` : ''}
      </div>`).join('')}</div>
      ${a.sueltos.length ? `<div class="text-xs text-amber-800 mb-2">${a.sueltos.length} pago(s) del registro no llevan el número de una PO original y no se cuentan en ninguna línea.</div>` : ''}`;
  } else {
    cab = `<div class="text-sm text-slate-700 mb-2"><b>Condición de pago:</b> ${condTxt(r.condicion_pago)}${!a.cond && !a.parcial && !CERRADOS.includes(r._estado) ? ' — sin alertas de pago para esta condición' : ''}</div>
    ${a.items.length ? `<div class="mb-3">${alItemsHtml(a.items)}</div>` : ''}
    ${a.cond && a.cond.bl && a.venc ? `<div class="text-xs text-slate-600 mb-2">Vencimiento del saldo: <b>${fdate(a.venc)}</b> (fecha de embarque ${fdate(r.fecha_embarque)} + ${BL_DIAS} d; el tracker toma el embarque como fecha del BL).</div>` : ''}`;
  }
  const faHtml = fa ? `<div class="mt-2 p-2.5 rounded-lg border text-sm ${fa.nivel === 'alerta' ? 'fact-alerta' : 'bg-slate-50 border-slate-200 text-slate-700'}"><b>${fa.nivel === 'alerta' ? '▤ Alerta:' : '▤ Revisar:'}</b> ${esc(fa.txt)}</div>` : '';
  const tarjetaFact = origF.length
    ? `<div class="mt-3 p-3 rounded-xl border ${PAGO_CLS[f.estado]} text-sm"><b>Factura radicada:</b> ${esc(f.nota)}<div class="fact-orig-lista mt-1">${origF.map(o => `<div class="text-xs">PO ${esc(o.numero_po)} · ${esc(o.proveedor || '')}: <b>${facturaRadicadaDe(o) ? 'Sí' : 'No'}</b>${o.factura_radicada_fecha ? ' · ' + fdate(o.factura_radicada_fecha) : ''}${o.factura_radicada_fecha && !o.factura_radicada ? ' <span class="text-slate-600">(según contabilidad; la casilla sigue en No)</span>' : ''}</div>`).join('')}</div></div>`
    : `<div class="mt-3 p-3 rounded-xl border ${PAGO_CLS[f.estado]} text-sm"><b>Factura radicada:</b> ${PAGO_TXT[f.estado]}${f.fecha ? ' · ' + fdate(f.fecha) : ''}${f.nota ? `<div class="text-xs text-slate-600">${esc(f.nota)}</div>` : ''}${f.estado === 'revisar' ? '<div class="text-xs text-amber-800">La mercancía ya llegó y la factura no figura radicada.</div>' : ''}${f.fuente ? `<div class="text-xs text-slate-600">Fuente: ${esc(fuenteTxt(f.fuente))}</div>` : ''}</div>`;
  $('pagos').innerHTML = cab + pagosTablaHtml(pagosReg(r)) + tarjetaFact + faHtml;
}
const LEGACY_LABELS = { anticipo1_fecha_pago: 'Anticipo 1 · fecha de pago (campo anterior)', anticipo2_momento: 'Anticipo 2 · momento (campo anterior)', anticipo2_fecha_pago: 'Anticipo 2 · fecha de pago (campo anterior)' };
const CAMPO_NOMBRE = k => (FIELDS.find(f => f.k === k) || { label: LEGACY_LABELS[k] || k }).label;
async function renderHistorial(r) {
  const box = $('historial'); box.innerHTML = '<p class="text-sm text-slate-600" role="status">Cargando historial…</p>';
  let h = [];
  try { h = await api('importaciones_historial?select=campo,valor_anterior,valor_nuevo,fuente,registrado_por,registrado_at&importacion_id=eq.' + encodeURIComponent(r.id) + '&order=registrado_at.desc&limit=50'); }
  catch (e) { if (S.current && S.current.id === r.id) box.innerHTML = '<p class="text-sm text-slate-600">No pude leer el historial: ' + esc(friendlyError(e)) + '</p>'; return; }
  if (!S.current || S.current.id !== r.id) return;
  const fv = v => v == null ? '—' : /^\d{4}-\d{2}-\d{2}$/.test(v) ? fdate(v) : v === 'true' ? 'Sí' : v === 'false' ? 'No' : esc(v);
  box.innerHTML = (h || []).length ? `<div class="overflow-x-auto"><table class="ktbl"><thead><tr><th>Cuándo</th><th>Hito o pago</th><th>Antes</th><th>Ahora</th><th>Fuente</th><th>Quién</th></tr></thead><tbody>${h.map(x => `<tr>
      <td class="whitespace-nowrap">${esc(new Date(x.registrado_at).toLocaleString('es-CO', { timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</td>
      <td>${esc(CAMPO_NOMBRE(x.campo))}</td><td>${fv(x.valor_anterior)}</td><td class="font-semibold">${fv(x.valor_nuevo)}</td><td>${esc(fuenteTxt(x.fuente))}</td><td>${esc(x.registrado_por || '—')}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="text-sm text-slate-600">Todavía no hay cambios registrados. El historial empezó el 10/11/2026: desde entonces queda cada fecha que se registra o corrige, con su fuente.</p>';
}

// ------------------------------------------------------------------ estado calculado y alertas por tramo (parte A)
// Días máximos esperando el siguiente hito, según el último hito registrado.
// P90 histórico de las PO que ya cerraron cada tramo (cálculo del 10/11/2026), aprobado por Catalina.
const UMBRALES_ESTANCAMIENTO = {
  diasPorTramo: {
    envio_oc: 70,               // Envío OC → Bodega origen (producción del proveedor). Mediana 29 d, P90 71 d.
    fecha_bodega_origen: 18,    // Bodega origen → Embarque. Mediana 8 d, P90 18 d.
    fecha_embarque: { maritimo: 45, aereo: 5 }, // Embarque → Llegada a puerto. LCL/FCL P90 44 d; Air/Express P90 2 d.
    fecha_llegada_puerto: 19,   // Llegada a puerto → Pago de impuestos. Mediana 7 d, P90 19 d.
    fecha_pago_impuestos: 2,    // Pago de impuestos → Levante. P90 1 d (muestra de 14 PO).
    fecha_levante: 5,           // Levante → Salida de puerto. P90 4 d (muestra de 13 PO).
    fecha_salida_puerto: 3,     // Salida de puerto → Llegada a Firplak. P90 3 d.
    fecha_llegada_firplak: 10,  // Llegada a Firplak → Entrega conteo. Sin historia aún: se usa el P90 de llegada → liquidación (10 d).
    fecha_entrega_conteo: 10,   // Entrega conteo → Liquidación. Sin historia aún (campo nuevo del 10/11/2026); revisar con datos.
    fecha_liquidacion: 2,       // Liquidación → Traslado. Casi siempre el mismo día; máximo 4 d.
    fecha_traslado: null,       // Último hito: no alerta.
  },
  // Pasado este límite sin hitos nuevos y sin ediciones, lo más probable es que la PO ya avanzó
  // y el tracker no se actualizó: se muestra aparte, en gris, como "Sin actualizar".
  diasSinActualizar: 60,
};
const AEREO = ['Air', 'Express'];
function ultimoHito(r) { let u = null; HITOS.forEach((h, i) => { if (r[h.k]) u = { i, h, fecha: r[h.k] }; }); return u; }
// El estado sale de las fechas. El valor manual (estado_eta) solo se usa como respaldo:
// Cancelada y Terminada sin traslado registrado. La entrega de conteo separa En conteo de En liquidación.
function estadoPor(r) {
  const m = r.estado_eta, u = ultimoHito(r), k = u ? u.h.k : null;
  if (m === 'Cancelada') return 'Cancelada';
  if (k === 'fecha_traslado' || m === 'Terminada') return 'Terminada';
  switch (k) {
    case null: case 'fecha_bodega_origen': return 'En producción';
    case 'fecha_embarque': case 'fecha_salida_puerto': return 'En tránsito';
    case 'fecha_llegada_puerto': case 'fecha_vaciado': case 'fecha_pago_impuestos': case 'fecha_levante': return 'En aduana';
    case 'fecha_llegada_firplak': return 'En conteo';
    case 'fecha_entrega_conteo': return 'En liquidación';
    case 'fecha_liquidacion': return 'En liquidación';
  }
  return m || 'En producción';
}
// ------------------------------------------------------------------ ETA Firplak dinámica (Catalina, 14/12/2026)
// La ETA Firplak (eta_estimada_fpk) SIEMPRE se calcula; no hay ETA manual. Días calendario.
// a) Grupos por puerto: base = llegada a puerto real, si no ETA puerto (naviera/Magnum).
//    Sin ninguna de las dos pero con embarque (real o estimado): regla del paso 2 desde el embarque («estimada por embarque»).
// b) Grupos por salida de origen: base = embarque real, si no fecha estimada de salida.
// c) Otra combinación o sin fecha base: sin regla; se deja la ETA guardada.
// d) Retraso: hay llegada a puerto real, no hay llegada a Firplak y hoy ya pasó la ETA calculada (regla de Catalina, 14/12/2026):
//    con salida de puerto → ETA = hoy + 1 («Retraso en llegada a Firplak»); sin levante → hoy + 5; con levante y sin salida → el mayor entre levante + 5 y hoy + 1 («Retraso en puerto»).
//    Retraso N = hoy − ETA calculada originalmente.
// e) Con llegada a Firplak manda la fecha real.
const ETA_PUERTO = { china: { LCL: 12, FCL: 10 }, usa: { LCL: 10, Air: 8 }, alemania: { LCL: 10 } };
const ETA_PUERTO_EMB = { china: { LCL: 50, FCL: 50 }, usa: { LCL: 15, Air: 10 }, alemania: { LCL: 30 } };   // respaldo: regla del paso 2 desde el embarque
const ETA_SALIDA = { china: { Express: 6, Air: 12 }, usa: { Express: 3 }, canada: { Express: 5 }, taiwan: { Express: 6 } };
const TIPO_TXT = { LCL: 'LCL', FCL: 'FCL', Air: 'Aéreo', Express: 'Express' };
const PAIS_TXT = { china: 'China', usa: 'USA', alemania: 'Alemania', canada: 'Canadá', taiwan: 'Taiwán' };
const normTipo = t => { const s = String(t || '').trim(); return /^FCL/i.test(s) ? 'FCL' : /^(air|a[eé]reo)$/i.test(s) ? 'Air' : /^express$/i.test(s) ? 'Express' : /^LCL$/i.test(s) ? 'LCL' : s || null; };
const normPais = p => String(p || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const sumarDias = (iso, n) => new Date((dnum(iso) + n) * 86400000).toISOString().slice(0, 10);   // días calendario
const paisDe = (provId, r) => (S.proveedores || []).find(p => p.id === provId)?.pais || r?.pais || null;
// País efectivo: Canadá cuando la carga es Air sale por Miami, así que cuenta como USA (consolidar y calcular la ETA Firplak).
// Canadá solo aplica a CG AIR cuando la carga es Express. Express, LCL o sin tipo de carga sigue siendo Canadá.
const paisEfectivo = (pais, tipo) => normPais(pais) === 'canada' && normTipo(tipo) === 'Air' ? 'USA' : pais;
// o: fila con las fechas (fecha_llegada_firplak, fecha_llegada_puerto, eta_puerto, fecha_embarque, fecha_estimada_salida, tipo_carga, eta_estimada_fpk)
// → { fecha, base, baseFecha, dias, regla, grupo, txt, retraso, sinRegla, motivo }
function etaDinamica(o, pais, hoy) {
  hoy = hoy || todayBog();
  const paisEf = paisEfectivo(pais, o.tipo_carga), k = normPais(paisEf), t = normTipo(o.tipo_carga), combo = `${PAIS_TXT[k] || paisEf || '¿país?'} ${TIPO_TXT[t] || t || '¿tipo de carga?'}`;
  if (o.fecha_llegada_firplak) return { fecha: o.fecha_llegada_firplak, base: 'Llegada real a Firplak', baseFecha: o.fecha_llegada_firplak, dias: 0, regla: 'real', grupo: 'real', txt: `Llegada real a Firplak ${fdate(o.fecha_llegada_firplak)}` };
  const sinRegla = motivo => ({ fecha: o.eta_estimada_fpk || null, sinRegla: true, regla: 'sin regla / falta dato', motivo, txt: `Sin regla / falta dato: ${motivo}${o.eta_estimada_fpk ? ' Se deja la ETA guardada.' : ''}` });
  if (!k) return sinRegla('el proveedor no tiene país registrado.');
  if (!t) return sinRegla('falta el tipo de carga.');
  let res = null;
  if (ETA_PUERTO[k] && ETA_PUERTO[k][t] !== undefined) {
    const d = ETA_PUERTO[k][t];
    if (o.fecha_llegada_puerto) res = { base: 'Llegada a puerto (real)', baseFecha: o.fecha_llegada_puerto, dias: d, grupo: 'puerto' };
    else if (o.eta_puerto) res = { base: 'ETA puerto', baseFecha: o.eta_puerto, dias: d, grupo: 'puerto' };
    else {
      const de = ETA_PUERTO_EMB[k] && ETA_PUERTO_EMB[k][t], be = o.fecha_embarque || o.fecha_estimada_salida;
      if (de !== undefined && be) res = { base: o.fecha_embarque ? 'Embarque (real)' : 'Salida estimada', baseFecha: be, dias: de, grupo: 'embarque', porEmbarque: true };
      else return sinRegla(`${combo} se calcula desde la llegada a puerto o la ETA puerto, y no hay ninguna${de !== undefined ? ' (ni embarque)' : ''}.`);
    }
  } else if (ETA_SALIDA[k] && ETA_SALIDA[k][t] !== undefined) {
    const d = ETA_SALIDA[k][t];
    if (o.fecha_embarque) res = { base: 'Embarque (real)', baseFecha: o.fecha_embarque, dias: d, grupo: 'salida' };
    else if (o.fecha_estimada_salida) res = { base: 'Salida estimada', baseFecha: o.fecha_estimada_salida, dias: d, grupo: 'salida' };
    else return sinRegla(`${combo} se calcula desde el embarque o la salida estimada, y no hay ninguna.`);
  } else return sinRegla(`no hay regla para ${combo}.`);
  res.fecha = sumarDias(res.baseFecha, res.dias);
  res.regla = `${combo} +${res.dias} d${res.porEmbarque ? ' (estimada por embarque)' : ''}`;
  res.txt = `${res.base} ${fdate(res.baseFecha)} + ${res.dias} días (${combo}${res.porEmbarque ? ', estimada por embarque' : ''})`;
  if (o.fecha_llegada_puerto && res.fecha < hoy) {
    // Vencida y sin llegada a Firplak (regla vigente desde 14/12/2026, Catalina): la ETA pasa a depender del último hito logístico.
    const n = ddiff(hoy, res.fecha);
    let eta, caso, exp;
    if (o.fecha_salida_puerto) { eta = sumarDias(hoy, 1); caso = 'salio'; exp = `Ya salió de puerto el ${fdate(o.fecha_salida_puerto)} y aún no llega: ETA = hoy + 1 día (mañana)`; }
    else if (!o.fecha_levante) { eta = sumarDias(hoy, 5); caso = 'sin_levante'; exp = 'Sin levante: ETA = hoy + 5 días (levante→salida 4 + salida→Firplak 1)'; }
    else { const l5 = sumarDias(o.fecha_levante, 5), m1 = sumarDias(hoy, 1); eta = l5 > m1 ? l5 : m1; caso = 'con_levante'; exp = `Con levante el ${fdate(o.fecha_levante)}, sin salida de puerto: ETA = el mayor entre levante + 5 días (${fdate(l5)}) y mañana (${fdate(m1)})`; }
    res.calculada = res.fecha; res.fecha = eta; res.retraso = n; res.retrasoCaso = caso; res.retrasoExp = exp;
    res.retrasoTxt = caso === 'salio' ? 'Retraso en llegada a Firplak' : 'Retraso en puerto';
    res.txt += ` = ${fdate(res.calculada)}; ya pasó (${n} d). ${exp}.`;
  }
  return res;
}
// Consolidadas: las originales marcadas «Consolidada en N» usan las fechas de la fila consolidada N.
function filaEta(r) {
  if (typeof esConsolidada === 'function' && esConsolidada(r) && S.todas) {
    const n = String(r.consolidada_con).trim().slice(CONS_PREF.length).split(' | ')[0].trim().toLowerCase();
    const c = S.todas.find(x => String(x.numero_po || '').trim().toLowerCase() === n);
    if (c) return { ...r, ...Object.fromEntries(['fecha_llegada_firplak', 'fecha_llegada_puerto', 'fecha_levante', 'fecha_salida_puerto', 'eta_puerto', 'fecha_embarque', 'fecha_estimada_salida', 'tipo_carga'].map(k => [k, c[k]])), _etaDe: c.numero_po };
  }
  return r;
}
const etaCalcDe = r => { const f = filaEta(r), e = etaDinamica(f, r.pais); if (f._etaDe) e.de = f._etaDe; return e; };
// Compatibilidad: la consolidación y el formulario piden la ETA con etaCalculada(o, pais).
function etaCalculada(o, pais) { const e = etaDinamica(o, pais); return e.sinRegla ? { fecha: null, motivo: e.motivo, sinRegla: true } : e; }
const etaRef = r => (r._eta ? r._eta.fecha : etaCalcDe(r).fecha) || r.eta_segun_oc || null;
const vencidaPor = r => !CERRADOS.includes(estadoPor(r)) && !r.fecha_llegada_firplak && !!etaRef(r) && etaRef(r) < todayBog();
function evaluarEstancamiento(r) {
  if (CERRADOS.includes(estadoPor(r))) return { nivel: 'cerrada' };
  const u = ultimoHito(r), sig = u ? HITOS[u.i + 1] : HITOS[0];
  if (u && u.h.k === 'fecha_vaciado') {
    // El vaciado es informativo: la alerta sigue contando desde el hito anterior (normalmente llegada a puerto → pago de impuestos, 19 días).
    const previo = evaluarEstancamiento({ ...r, fecha_vaciado: null });
    return { ...previo, sig, u };
  }
  const desde = u ? u.fecha : r.fecha_envio_oc;
  if (!desde) return { nivel: 'sin_fecha', sig, u };
  const dias = ddiff(todayBog(), desde);
  let umbral = UMBRALES_ESTANCAMIENTO.diasPorTramo[u ? u.h.k : 'envio_oc'];
  if (umbral && typeof umbral === 'object') umbral = AEREO.includes(r.tipo_carga) ? umbral.aereo : umbral.maritimo;
  const base = { dias, umbral, sig, u };
  if (umbral == null || dias <= umbral) return { ...base, nivel: 'ok' };
  const lim = UMBRALES_ESTANCAMIENTO.diasSinActualizar;
  const edit = r.updated_at ? ddiff(todayBog(), String(r.updated_at).slice(0, 10)) : dias;
  if (dias >= lim && edit >= lim) return { ...base, nivel: 'sin_actualizar' };
  return { ...base, nivel: 'atrasada' };
}
// Número para ordenar: el primer número de la PO (1829 en "1829-1853 PARCIAL 2"); el resto desempata.
const poNum = r => { const m = String(r.numero_po || '').match(/\d+/); return m ? Number(m[0]) : 0; };
const WRITABLE = FIELDS.filter(f => f.t !== 'computed').map(f => f.k);
const SECTIONS = [
  ['po', 'Datos de la PO', 'file-text'], ['pago', 'Pago', 'wallet'], ['carga', 'Carga', 'boxes'],
  ['hitos', 'Hitos del flujo (en orden)', 'milestone'], ['otros', 'Otros', 'message-square'], ['mat', 'Materiales de la OC', 'package'],
];

// ------------------------------------------------------------------ estado
const S = { rows: [], todas: [], sel: new Set(), cons: null, proveedores: [], provFallback: false, responsables: [], current: null, editing: null, tab: 'list' };

// ------------------------------------------------------------------ utilidades
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayBog = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
const dnum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
const ddiff = (a, b) => (a && b) ? Math.round(dnum(a) - dnum(b)) : null;  // a - b en días
const fdate = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—';
const fusd = v => (v === null || v === undefined || v === '') ? '—' : 'USD ' + Number(v).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Fechas en pantalla y en los campos: dd/mm/aaaa. En la base: aaaa-mm-dd.
const parseFecha = t => { const m = String(t || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!m) return undefined; const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; const d = new Date(iso + 'T00:00:00Z'); return isNaN(d) || d.toISOString().slice(0, 10) !== iso ? undefined : iso; };
const fnum = (v, d = 2) => (v === null || v === undefined || v === '') ? '—' : Number(v).toLocaleString('es-CO', { maximumFractionDigits: d });
const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : null;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fmes = ym => `${MESES[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
// ------------------------------------------------------------------ materiales (jsonb: [{codigo, descripcion, cantidad, unidad}])
const matList = r => Array.isArray(r?.materiales) ? r.materiales : [];
const matText = r => matList(r).map(m => `${m.codigo || ''} ${m.descripcion || ''}`).join(' ');
function matSummary(r) {
  const m = matList(r); if (!m.length) return '';
  const first = m[0].descripcion || m[0].codigo || '';
  return `<div class="mat-sum" title="${esc(m.map(x => `${x.codigo || ''} · ${x.descripcion || ''} · ${x.cantidad ?? ''} ${x.unidad || ''}`).join('\n'))}">📦 ${esc(first)}${m.length > 1 ? ` <b>+${m.length - 1}</b>` : ''}</div>`;
}
function matTable(r) {
  const m = matList(r);
  if (!m.length) return '<span class="text-slate-600">— Sin materiales registrados</span>';
  return `<table class="mat-tbl"><thead><tr><th>Código SAP</th><th>Descripción</th><th class="num">Cantidad</th></tr></thead><tbody>${
    m.map(x => `<tr><td class="mono">${esc(x.codigo || '—')}</td><td>${esc(x.descripcion || '')}</td><td class="num">${fnum(x.cantidad, 3)}${x.unidad ? ' ' + esc(x.unidad) : ''}</td></tr>`).join('')}</tbody></table>`;
}
function matRowHtml(x = {}) {
  return `<div class="mat-row"><input class="inp mono" data-m="codigo" placeholder="Código SAP" value="${esc(x.codigo || '')}">
    <input class="inp" data-m="descripcion" placeholder="Descripción" value="${esc(x.descripcion || '')}">
    <input class="inp" type="number" min="0" step="any" data-m="cantidad" placeholder="Cant." value="${x.cantidad ?? ''}">
    <input class="inp" data-m="unidad" placeholder="UN" value="${esc(x.unidad || '')}">
    <button type="button" class="mat-del" title="Quitar línea">✕</button></div>`;
}
function matSetEditor(list) {
  const box = $('in_materiales'); if (!box) return;
  box.querySelector('.mat-rows').innerHTML = (list || []).map(matRowHtml).join('');
  if (typeof NAC_ED !== 'undefined' && NAC_ED.padre && S.editing === NAC_ED.padre) nacMatRefrescar();
}
function matReadEditor() {
  const rows = [...document.querySelectorAll('#in_materiales .mat-rows .mat-row')].map(el => {
    const g = k => el.querySelector(`[data-m="${k}"]`).value.trim();
    const c = g('cantidad');
    return { codigo: g('codigo') || null, descripcion: g('descripcion') || null, cantidad: c === '' ? null : Number(c), unidad: g('unidad') || null };
  }).filter(x => x.codigo || x.descripcion);
  return rows.length ? rows : null;
}

// ------------------------------------------------------------------ cargar materiales desde la OC de SAP (PDF)
// Solo precarga el formulario: el usuario revisa y guarda con el botón de siempre. Lee el PDF en el navegador (pdf.js);
// el archivo no se sube a ningún servidor. Toma código, descripción, cantidad, unidad y la FECHA DE ENTREGA (= «ETA según OC»).
const OC = { parser: null, pdfjs: null, res: null };
function ocLoaderHtml() {
  return `<div id="ocLoader" class="oc-box">
    <div class="oc-head"><div><div class="oc-title">Cargar desde la OC de SAP (PDF)</div>
      <div class="oc-help">Elige el PDF que envía Abastecimiento (el que lleva el nombre del proveedor y el número, por ejemplo «TAIZHOU NIXI IMPORT &amp; EXPORT CO., LTD 1954.pdf»). Si la PO reúne varias OC (1939-1943), elige todos los PDF a la vez. Solo se precarga el formulario; tú revisas y guardas.</div></div>
      <button type="button" class="oc-btn" id="btnOcPick">Elegir PDF…</button></div>
    <div id="ocDrop" class="oc-drop" tabindex="0" role="button" aria-label="Soltar aquí el PDF de la OC">…o suelta aquí el PDF</div>
    <input type="file" id="ocFile" accept="application/pdf,.pdf" multiple class="hidden">
    <div id="ocPreview" role="status" aria-live="polite"></div></div>`;
}
function ocInit() {
  const pick = $('btnOcPick'), file = $('ocFile'), drop = $('ocDrop'); if (!pick) return;
  pick.addEventListener('click', () => file.click());
  file.addEventListener('change', () => { if (file.files.length) ocLeer([...file.files]); file.value = ''; });
  drop.addEventListener('click', () => file.click());
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const fs = [...(e.dataTransfer?.files || [])].filter(f => /pdf$/i.test(f.name) || f.type === 'application/pdf'); if (fs.length) ocLeer(fs); });
  $('ocPreview').addEventListener('click', e => {
    if (e.target.closest('#btnOcApply')) ocAplicar();
    if (e.target.closest('#btnOcCancel')) { OC.res = null; $('ocPreview').innerHTML = ''; }
  });
  $('ocPreview').addEventListener('input', e => {
    const inp = e.target.closest('.oc-in'); if (!inp || !OC.res) return;
    OC.res.manual[inp.dataset.cod] = inp.value; const pos = inp.selectionStart;
    $('ocTabla').innerHTML = ocTablaHtml();
    const nuevo = [...document.querySelectorAll('#ocTabla .oc-in')].find(x => x.dataset.cod === inp.dataset.cod);
    if (nuevo) { nuevo.focus(); try { nuevo.setSelectionRange(pos, pos); } catch (_) {} }
    $('btnOcApply').disabled = !(ocLineasFinales().length || OC.res.etaAplicable || OC.res.prop);
  });
}
async function ocLeer(files) {
  const box = $('ocPreview'); box.innerHTML = '<p class="oc-msg">Leyendo el PDF…</p>';
  try {
    if (!OC.parser) {
      OC.parser = await import('/oc_parser.js');
      OC.pdfjs = await import('/vendor/pdfjs/pdf.min.js');
      OC.pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.js';
    }
    const ocs = [];
    for (const f of files) ocs.push(await OC.parser.leerOC(OC.pdfjs, await f.arrayBuffer(), f.name));
    OC.res = { ocs, lineas: OC.parser.unirOC(ocs) };
    ocMostrar();
  } catch (e) {
    box.innerHTML = `<p class="oc-msg oc-err">No pude leer el PDF: ${esc(e.message || e)}. Puedes escribir los materiales a mano como siempre.</p>`;
  }
}
const ocNum = v => v == null ? '' : Number(v).toLocaleString('es-CO', { maximumFractionDigits: 3 });
// Regla de Catalina: a cada orden se le carga lo que le corresponde = cantidad de la OC − lo enviado en sus parciales registrados.
// Si el parcial no tiene materiales registrados, su cantidad es DESCONOCIDA: no se adivina; la persona la escribe o la deja vacía (⚠).
function ocCalcular() {
  const { lineas, parc, manual } = OC.res, hayDesconocido = !!(parc && parc.sinMat.length);
  return lineas.map(l => {
    const det = [];
    (parc ? parc.conMat : []).forEach(p => {
      if (!p.ocs.some(o => (l._oc || []).includes(o))) return;   // el parcial es de otra OC que no tiene este ítem
      const q = p.mats.filter(m => m.codigo === l.codigo).reduce((t, m) => t + (Number(m.cantidad) || 0), 0);
      if (q) det.push({ po: p.r.numero_po, q });
    });
    const conocido = det.reduce((t, d) => t + d.q, 0);
    // Fila conjunta (varias OC juntas) que cuenta como parcial: su cantidad por ítem mezcla varias OC, así que NO se descuenta sola; la persona escribe cuánto es de esta OC.
    const conjDet = (parc ? parc.conj : []).filter(p => p.ocs.some(o => (l._oc || []).includes(o))).map(p => ({ po: p.r.numero_po, q: p.mats.filter(m => m.codigo === l.codigo).reduce((t, m) => t + (Number(m.cantidad) || 0), 0) })).filter(d => d.q > 0);
    const pend = hayDesconocido || conjDet.length > 0;   // la cantidad enviada de este ítem es desconocida: se escribe o queda con aviso
    const mv = manual[l.codigo], escrito = pend && mv != null && mv !== '' && isFinite(Number(mv)) && Number(mv) >= 0 ? Number(mv) : null;
    const enviado = Math.round((conocido + (escrito || 0)) * 1000) / 1000;
    const sinDato = pend && escrito == null;
    const cant = l.cantidad;
    const corresponde = cant == null ? null : Math.max(0, Math.round((cant - enviado) * 1000) / 1000);
    return { ...l, det, conjDet, pend, conocido, escrito, enviado, sinDato, corresponde, ajustada: enviado > 0 && cant != null, cero: cant != null && enviado > 0 && corresponde === 0, exceso: cant != null && enviado > cant };
  });
}
// Líneas que se precargan: cantidad que corresponde; las que quedan en 0 no se agregan.
const ocLineasFinales = () => !OC.res ? [] : ocCalcular().filter(l => !l.cero).map(l => ({ codigo: l.codigo, descripcion: l.descripcion, cantidad: l.corresponde, unidad: l.unidad }));
function ocTablaHtml() {
  const { lineas, parc } = OC.res; if (!lineas.length) return '';
  const calc = ocCalcular(), hayParc = !!(parc && (parc.conMat.length || parc.sinMat.length || parc.conj.length));
  const hoy = matReadEditor() || [], mapa = new Map();
  hoy.forEach(m => { const t = mapa.get(m.codigo); if (t) { t.cantidad = (Number(t.cantidad) || 0) + (Number(m.cantidad) || 0); t._n++; } else mapa.set(m.codigo, { ...m, _n: 1 }); });   // el formulario puede repetir un código (una línea por OC): se compara la suma
  const filas = calc.map(l => {
    const h = mapa.get(l.codigo); mapa.delete(l.codigo);
    const prop = l.corresponde;
    const est = !hoy.length ? '' : l.cero ? (h ? `Hoy: ${ocNum(h.cantidad)} (aquí debería quedar en 0)` : 'No se agrega') : !h ? 'Nueva' : Number(h.cantidad) !== prop ? `Hoy: ${ocNum(h.cantidad)}${h._n > 1 ? ` (${h._n} líneas)` : ''}` : (h._n > 1 ? `Igual (suma de ${h._n} líneas)` : 'Igual');
    const celdaEnv = !hayParc ? '' : `<td class="num">${
      l.det.length ? `${ocNum(l.conocido)} <span class="oc-src">${l.det.map(d => esc(d.po)).join(', ')}</span>` : (l.pend ? '' : '—')}${
      l.conjDet.length ? `<div class="oc-src">${l.conjDet.map(d => `${esc(d.po)} (varias OC juntas): ${ocNum(d.q)} en total`).join('; ')}</div>` : ''}${
      l.pend ? `<div><input type="number" min="0" step="any" class="oc-in" data-cod="${esc(l.codigo)}" value="${l.escrito == null ? '' : l.escrito}" placeholder="?" aria-label="Enviado en parciales sin materiales registrados, ${esc(l.codigo)}"> ${l.sinDato ? `<span class="oc-tag oc-tag-w" title="${l.conjDet.length ? 'La fila conjunta suma varias OC: no sé cuánto de este ítem es de esta OC' : 'El parcial no tiene materiales registrados: cantidad desconocida'}">⚠ ${l.conjDet.length ? 'por confirmar' : 'sin dato'}</span>` : ''}</div>` : ''}</td>`;
    const celdaCor = !hayParc ? `<td class="num">${ocNum(l.cantidad)}${l._repetida ? ' <span class="oc-tag" title="El código aparece varias veces (páginas u OC distintas): se sumó">suma</span>' : ''}</td>`
      : `<td class="num"><b>${ocNum(prop)}</b> ${l.cero ? '<span class="oc-tag oc-tag-w">no se agrega</span>' : l.ajustada ? '<span class="oc-tag oc-tag-a">ajustada</span>' : ''}${l.exceso ? ' <span class="oc-tag oc-tag-w" title="Lo enviado supera la cantidad de la OC">excede la OC</span>' : ''}</td>`;
    return `<tr class="${est.startsWith('Hoy') ? 'oc-diff' : ''}${l.cero ? ' oc-cero' : ''}"><td class="mono">${esc(l.codigo)}</td><td>${esc(l.descripcion)}</td>${hayParc ? `<td class="num">${ocNum(l.cantidad)}${l._repetida ? ' <span class="oc-tag" title="El código aparece varias veces (páginas u OC distintas): se sumó">suma</span>' : ''}</td>${celdaEnv}` : ''}${celdaCor}<td>${esc(l.unidad || '')}</td>${hoy.length ? `<td>${esc(est)}</td>` : ''}</tr>`;
  }).join('');
  const sobrantes = [...mapa.values()];
  const nAdj = calc.filter(l => l.ajustada && !l.cero).length, nCero = calc.filter(l => l.cero).length, nSin = calc.filter(l => l.sinDato).length;
  return `${hayParc ? `<p class="oc-msg">Se carga lo que corresponde a esta orden: <b>cantidad de la OC − enviado en parciales registrados</b>. ${nAdj} línea(s) con cantidad reducida${nCero ? `, ${nCero} en 0 (no se agrega${nCero > 1 ? 'n' : ''})` : ''}${nSin ? `; <b>⚠ ${nSin} sin dato</b> de parciales sin cantidad conocida (se cargan completas si no escribes nada)` : ''}.</p>` : ''}
    <table class="mat-tbl"><thead><tr><th>Código SAP</th><th>Descripción</th>${hayParc ? '<th class="num">Cantidad OC</th><th class="num">Enviado en parciales</th><th class="num">Cantidad que corresponde</th>' : '<th class="num">Cantidad</th>'}<th>Unidad</th>${hoy.length ? '<th>Frente al formulario</th>' : ''}</tr></thead><tbody>${filas}</tbody></table>
    ${sobrantes.length ? `<p class="oc-msg oc-warn">En el formulario hay ${sobrantes.length} línea(s) que no están en el PDF: ${sobrantes.map(m => esc(m.codigo)).join(', ')}.</p>` : ''}`;
}
function ocMostrar() {
  const { ocs, lineas } = OC.res, box = $('ocPreview');
  const poForm = ($('in_numero_po')?.value || '').trim();
  const esperadas = OC.parser.numerosDePO(poForm), halladas = ocs.map(o => o.po).filter(Boolean);
  const avisos = ocs.flatMap(o => o.avisos.map(a => (ocs.length > 1 ? `OC ${o.po || o.archivo}: ` : '') + a));
  if (poForm && esperadas.length) {
    const faltan = esperadas.filter(n => !halladas.includes(n)), sobran = halladas.filter(n => !esperadas.includes(n));
    if (sobran.length) avisos.unshift(`El PDF es de la OC ${sobran.join(', ')} y esta PO es «${poForm}». Verifica que sea el archivo correcto.`);
    if (faltan.length) avisos.push(`Para «${poForm}» faltan las OC ${faltan.join(', ')}: lo cargado es solo una parte de los materiales.`);
  } else if (!poForm) avisos.push(`Aún no hay # PO en el formulario (OC leída: ${halladas.join(', ') || '—'}).`);
  // aviso: la OC tiene un parcial / envío aparte registrado en el tracker (p. ej. «1864-1 PARCIAL»)
  const ocsCargadas = new Set(halladas);
  // OC de referencia: las del # PO del formulario; si el formulario aún no tiene # PO, las de los PDF leídos
  const parciales = ocParcialesRelacionados(esperadas.length ? esperadas : halladas, ocsCargadas);
  const porFila = [];
  parciales.forEach(p => { const g = porFila.find(x => x.r.id === p.r.id); if (g) { if (!g.ocs.includes(p.oc)) g.ocs.push(p.oc); g.dudosa = g.dudosa && p.dudosa; g.conj = g.conj || !!p.conj; } else porFila.push({ ocs: [p.oc], r: p.r, dudosa: p.dudosa, conj: !!p.conj }); });
  // Parciales que SE DESCUENTAN (no «dudosos»): con materiales registrados (cantidad conocida) o sin materiales (cantidad desconocida)
  const matsDe = r => (Array.isArray(r.materiales) ? r.materiales : []).filter(m => m && (m.codigo || m.descripcion));
  // Filas conjuntas (varias OC) que cuentan como parcial al editar «N-k»: solo importan si comparten algún código con la OC leída
  const codigosOC = new Set(lineas.map(l => l.codigo));
  for (let i = porFila.length - 1; i >= 0; i--) if (porFila[i].conj && !matsDe(porFila[i].r).some(m => m.codigo && codigosOC.has(m.codigo))) porFila.splice(i, 1);
  const descuentan = porFila.filter(p => !p.dudosa && !p.conj).map(p => ({ r: p.r, ocs: p.ocs, mats: matsDe(p.r) }));
  const conjuntas = porFila.filter(p => p.conj).map(p => ({ r: p.r, ocs: p.ocs, mats: matsDe(p.r) }));
  OC.res.parc = { conMat: descuentan.filter(p => p.mats.some(m => m.codigo)), sinMat: descuentan.filter(p => !p.mats.some(m => m.codigo)), conj: conjuntas };
  OC.res.manual = OC.res.manual || {};
  const parcialesHtml = porFila.map(({ ocs, r, dudosa, conj }) => {
    const oc = ocs.join(', ');
    const mats = matsDe(r);
    const det = [r.tipo_carga, estadoPor(r)].filter(Boolean).join(', ');
    const sinCod = mats.filter(m => !m.codigo);
    if (conj) {
      const comunes = mats.filter(m => m.codigo && codigosOC.has(m.codigo));
      return `<p class="oc-msg oc-warn">⚠ La OC ${esc(oc)} también va en la fila conjunta <b>${esc(r.numero_po)}</b>${det ? ` (${esc(det)})` : ''}, que cuenta como parcial. Pero esa fila junta varias OC y el tracker no dice cuánto de cada ítem es de la OC ${esc(oc)}, así que <b>no descuento nada por mi cuenta</b>. Ítems en común (cantidad total de las OC juntas): ${comunes.map(m => `${esc(m.codigo)} ${esc(m.descripcion || '')} × ${ocNum(m.cantidad)}${m.unidad ? ' ' + esc(m.unidad) : ''}`).join('; ')}. En la tabla, columna «Enviado en parciales», escribe cuánto de cada uno es de la OC ${esc(oc)}; si lo dejas vacío no se descuenta y la línea queda ⚠ por confirmar.</p>`;
    }
    const items = dudosa
      ? 'No es claro que sea un parcial de esta OC, así que <b>no se descuenta nada</b> por esta fila.'
      : mats.some(m => m.codigo)
        ? `Lo que salió en ese envío se descuenta de la OC: ${mats.filter(m => m.codigo).map(m => `${esc(m.codigo)} ${esc(m.descripcion || '')} × ${ocNum(m.cantidad)}${m.unidad ? ' ' + esc(m.unidad) : ''}`).join('; ')}.${sinCod.length ? ` Hay ${sinCod.length} línea(s) del parcial sin código SAP que no se pueden descontar.` : ''}`
        : '<b>Ese parcial no tiene materiales registrados en el tracker: no sé qué ítem ni cuánto llevó, y no lo adivino.</b> En la tabla, columna «Enviado en parciales», escribe lo que salió en ese envío si lo sabes; si lo dejas vacío no se descuenta nada y la línea queda ⚠ sin dato.';
    const fuera = !dudosa && mats.some(m => m.codigo) ? mats.filter(m => m.codigo && !lineas.some(l => l.codigo === m.codigo)) : [];
    return `<p class="oc-msg oc-warn">⚠ La${ocs.length > 1 ? 's' : ''} OC ${esc(oc)} tiene${ocs.length > 1 ? 'n' : ''} ${dudosa ? 'otra fila aérea o express' : 'un parcial o envío aparte'} registrado en el tracker: <b>${esc(r.numero_po)}</b>${det ? ` (${esc(det)})` : ''}. ${items}${fuera.length ? ` Ítems del parcial que no están en las OC leídas: ${fuera.map(m => esc(m.codigo)).join(', ')}.` : ''}</p>`;
  }).join('');
  const entregas = ocs.map(o => ({ po: o.po || o.archivo, f: o.entrega })).filter(x => x.f);
  const actual = parseFecha($('in_eta_segun_oc')?.value);
  const sorted = [...new Set(entregas.map(x => x.f))].sort(), prop = sorted[0] || null;
  let etaHtml = '', etaAplicable = false;
  if (!entregas.length) etaHtml = '<p class="oc-msg oc-warn">No encontré la fecha de entrega en el PDF; «ETA según OC» no se toca.</p>';
  else {
    const lista = entregas.map(x => `OC ${esc(x.po)}: ${fdate(x.f)}`).join(' · ');
    const varias = entregas.length > 1 ? ` (${lista}; se toma la más cercana)` : '';
    if (!actual) {
      etaAplicable = true;
      etaHtml = `<div class="oc-eta"><label class="oc-chk"><input type="checkbox" id="ocEtaChk" checked> Poner «ETA según OC» = <b>${fdate(prop)}</b></label>
        <span class="oc-note">Hoy está vacía. Fecha de entrega del encabezado de la OC${varias}. No toco «ETA estimada por Firplak» ni otras fechas.</span></div>`;
    } else if (actual === prop) {
      etaHtml = `<div class="oc-eta"><span class="oc-note">«ETA según OC» ya coincide con la fecha de entrega de la OC (${fdate(prop)})${varias}.</span></div>`;
    } else {
      etaHtml = `<div class="oc-eta"><span class="oc-note">ℹ Solo información: el formulario tiene «ETA según OC» = <b>${fdate(actual)}</b> y la OC dice <b>${fdate(prop)}</b>${varias}. No se propone cambiarla (puede haberse ajustado a mano). No toco «ETA estimada por Firplak» ni otras fechas.</span></div>`;
    }
  }
  OC.res.etaAplicable = etaAplicable;
  box.innerHTML = `<div class="oc-prev">
    <div class="oc-prev-h">OC leída${ocs.length > 1 ? 's' : ''}: ${ocs.map(o => `<b>${esc(o.po || '¿?')}</b> (${o.lineas.length} línea${o.lineas.length === 1 ? '' : 's'}, ${o.paginas} pág.)`).join(', ')}</div>
    ${avisos.map(a => `<p class="oc-msg oc-warn">⚠ ${esc(a)}</p>`).join('')}
    ${parcialesHtml}
    <div id="ocTabla">${ocTablaHtml()}</div>
    ${etaHtml}
    ${lineas.length && (matReadEditor() || []).length ? `<div class="oc-mode"><label><input type="radio" name="ocModo" value="reemplazar" checked> Reemplazar las ${(matReadEditor() || []).length} línea(s) actuales</label> <label><input type="radio" name="ocModo" value="agregar"> Agregar a las actuales</label></div>` : ''}
    <div class="oc-actions"><button type="button" class="oc-btn oc-primary" id="btnOcApply" ${ocLineasFinales().length || entregas.length ? '' : 'disabled'}>Precargar en el formulario</button>
      <button type="button" class="oc-btn" id="btnOcCancel">Descartar</button><span class="oc-note">Nada se guarda todavía: después de precargar, revisa y usa «${esc($('btnSaveLabel')?.textContent || 'Guardar')}».</span></div></div>`;
  OC.res.prop = prop;
}
// Parciales o envíos aparte registrados en el tracker para una OC.
// Se consideran parciales las filas cuyo # PO: es «N-k» con k de 1 o 2 dígitos (1864-1 PARCIAL, 1913-2 EXPRESS, 1898-1),
// o contiene PARCIAL / ENVÍO (1780-1795-1811 PARCIAL, 1866-1876 ENVIO 2), o es «N EXPRESS» / «N AIR» (1934 EXPRESS).
// Una fila conjunta de varias OC de 4 dígitos (1864-1870, 1930-1934) no se toma como parcial, salvo al editar un parcial «N-k» de una de sus OC
// (ver ocEditandoParcialDe): entonces cuenta como parcial de esa OC, pero su cantidad por ítem mezcla varias OC y la escribe la persona (no se adivina).
function ocEsParcial(nombre) {
  const s = String(nombre || '').trim();
  if (/parcial/i.test(s) || /\benv[ií]o\b/i.test(s)) return true;
  if (/^\d{4}-\d{1,2}(\s|$|\/)/.test(s)) return true;
  if (/^\d{4}\s*-?\s*(EXPRESS|AIR|A[EÉ]REA?|COURIER)\b/i.test(s)) return true;   // «1934 EXPRESS»
  if (/^\d{4}(-\d{4})+\s+(EXPRESS|AIR|A[EÉ]REA?)\s*$/i.test(s)) return true;      // «1859-1876 AIR», «1877-1894 AIR»
  return false;
}
// Fila aparte cuya carga es aérea o express: puede ser un envío separado de esa OC aunque el nombre no diga «parcial».
const ocCargaAerea = r => ['air', 'express'].includes(String(r.tipo_carga || '').trim().toLowerCase());
// OC de 4 dígitos que nombra el # PO: se ignoran números de 4 dígitos de un texto («ENVIO #3», «URGENTE #2»)
const ocNumerosDeFila = nombre => (OC.parser ? OC.parser.numerosDePO(String(nombre || '').replace(/#\s*\d+/g, ' ')) : []);
// Si el # PO del formulario es un parcial con sufijo «N-k» (1934-1, 1864-1 PARCIAL), devuelve su OC base «N»; si no, null.
function ocEditandoParcialDe() {
  const m = String($('in_numero_po')?.value || '').trim().match(/^(\d{4})-\d{1,2}(\s|$|\/)/);
  return m ? m[1] : null;
}
function ocParcialesRelacionados(ocs, ocsCargadas = new Set()) {
  const out = [], visto = new Set();
  for (const oc of ocs) for (const r of (S.rows || [])) {
    if (S.editing && r.id === S.editing.id) continue;
    const nums = ocNumerosDeFila(r.numero_po);
    if (!nums.includes(oc)) continue;
    // aparte por tipo de carga: solo si su # PO es la OC sola (o la OC + EXPRESS/AIR), no una fila conjunta de varias OC
    const solaAerea = ocCargaAerea(r) && nums.length === 1 && ocsCargadas.has(oc);
    if (!ocEsParcial(r.numero_po) && !solaAerea) {
      // Al editar un parcial «N-k», una fila conjunta que contiene la OC N también cuenta como parcial (de esa OC)
      if (nums.length > 1 && ocEditandoParcialDe() === oc) out.push({ oc, r, dudosa: false, conj: true });
      continue;
    }
    out.push({ oc, r, dudosa: !ocEsParcial(r.numero_po) });
  }
  return out.filter(({ oc, r }) => { const key = oc + '|' + r.id; if (visto.has(key)) return false; visto.add(key); return true; });
}
function ocAplicar() {
  const { prop, etaAplicable } = OC.res, resumen = [], calc = ocCalcular(), lineas = ocLineasFinales();
  if (calc.length) {
    const modo = document.querySelector('input[name="ocModo"]:checked')?.value || 'reemplazar';
    const base = modo === 'agregar' ? (matReadEditor() || []) : [];
    matSetEditor([...base, ...lineas.map(({ codigo, descripcion, cantidad, unidad }) => ({ codigo, descripcion, cantidad, unidad }))]);
    document.querySelectorAll('#in_materiales .mat-rows .mat-row').forEach((el, i) => el.classList.toggle('mat-row-oc', i >= base.length));
    const nAdj = calc.filter(l => l.ajustada && !l.cero).length, nCero = calc.filter(l => l.cero).length, nSin = calc.filter(l => l.sinDato).length;
    resumen.push(`${lineas.length} línea(s) de materiales${nAdj ? `, ${nAdj} con cantidad ajustada por parciales` : ''}${nCero ? `, ${nCero} omitida(s) por quedar en 0` : ''}${nSin ? `, ⚠ ${nSin} sin dato de parciales (cargadas completas)` : ''}`);
  }
  if (etaAplicable && $('ocEtaChk')?.checked && prop) { const el = $('in_eta_segun_oc'); el.value = fdate(prop); el.classList.add('oc-filled'); resumen.push('ETA según OC ' + fdate(prop)); }
  $('ocPreview').innerHTML = `<p class="oc-msg oc-ok">✔ Precargado: ${esc(resumen.join(' y ') || 'nada')}. Está marcado en el formulario; revísalo y guarda. <b>Aún no se ha guardado nada.</b></p>`;
  OC.res = null;
  $('in_materiales').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const icons = () => window.lucide && lucide.createIcons();

function toast(msg, ok = true) {
  const t = $('toast');
  t.className = `fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold ${ok ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`;
  t.textContent = msg; t.setAttribute('role', ok ? 'status' : 'alert');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add('hidden'), 4000);
}

// ------------------------------------------------------------------ inicio de sesión (Supabase Auth)
let SB = null;          // cliente supabase-js (solo para iniciar sesión; los datos van por /api)
let AUTH_REQUIRED = true;
let loaded = false;
function showLogin(msg) {
  $('loginMsg').textContent = msg || '';
  $('loginMsg').classList.toggle('hidden', !msg);
  $('loginOverlay').classList.remove('hidden');
  $('userBox').classList.add('hidden'); $('userBox').classList.remove('flex');
  setTimeout(() => $('loginEmail').focus(), 0);
}
function showApp(email) {
  $('loginOverlay').classList.add('hidden'); $('loginMsg').textContent = ''; $('loginMsg').classList.add('hidden');
  if (email) { $('userEmail').textContent = email; $('userBox').classList.remove('hidden'); $('userBox').classList.add('flex'); }
}
async function getToken() {
  if (!SB) return '';
  const { data } = await SB.auth.getSession();
  return (data && data.session && data.session.access_token) || '';
}
async function submitLogin(ev) {
  ev.preventDefault();
  const email = $('loginEmail').value.trim(), password = $('loginPwd').value;
  if (!email || !password || !SB) return;
  $('loginBtn').disabled = true; $('loginBtn').textContent = 'Entrando…';
  const { data, error } = await SB.auth.signInWithPassword({ email, password });
  $('loginBtn').disabled = false; $('loginBtn').textContent = 'Entrar';
  if (error) {
    const m = /invalid login/i.test(error.message) ? 'Correo o contraseña incorrectos.'
      : /not confirmed/i.test(error.message) ? 'El correo no está confirmado.' : 'No pude iniciar sesión: ' + error.message;
    return showLogin(m);
  }
  $('loginPwd').value = '';
  showApp(data.user && data.user.email);
  loadAll();
}
async function logout() {
  if (SB) await SB.auth.signOut({ scope: 'local' }).catch(() => {});
  S.rows = []; loaded = false;
  showLogin('');
}
async function initAuth() {
  let cfg;
  try {
    const r = await fetch('/api/config', { cache: 'no-store' });
    cfg = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(cfg.message || `Error ${r.status}`);
  } catch (e) {
    $('errorBannerText').textContent = 'No pude leer la configuración del servidor: ' + e.message;
    $('errorBanner').classList.remove('hidden');
    return;
  }
  AUTH_REQUIRED = cfg.authRequired !== false;
  S.testMode = cfg.testMode === true;   // copia de prueba: no guarda nada
  if (S.testMode) {
    const b = document.createElement('div'); b.className = 'test-banner'; b.textContent = 'COPIA DE PRUEBA · datos de ejemplo · guardar está deshabilitado (no se escribe nada en Supabase)';
    document.body.prepend(b);
    const sv = $('btnSaveForm'); sv.disabled = true; sv.classList.add('opacity-60', 'cursor-not-allowed'); sv.title = 'Deshabilitado en la copia de prueba';
  }
  if (!AUTH_REQUIRED) { loadAll(); return; }   // modo local sin inicio de sesión
  SB = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'comex-impo-auth' },
  });
  SB.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session) showLogin($('loginMsg').textContent);
  });
  const { data } = await SB.auth.getSession();
  if (data && data.session) { showApp(data.session.user.email); loadAll(); }
  else showLogin('');
}

async function api(path, opts = {}) {
  const headers = opts.body ? { 'Content-Type': 'application/json' } : {};
  const token = await getToken(); if (token) headers['Authorization'] = 'Bearer ' + token;
  const r = await fetch('/api/' + path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data = null; const txt = await r.text();
  try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
  if (r.status === 401 && data && data.code === 'AUTH') {
    if (SB) await SB.auth.signOut({ scope: 'local' }).catch(() => {});
    showLogin(data.message || 'Vuelve a iniciar sesión.');
    const e = new Error('Se requiere iniciar sesión.'); e.status = 401; e.auth = true; throw e;
  }
  if (r.status === 403 && data && data.code === 'FORBIDDEN') {
    if (SB) await SB.auth.signOut({ scope: 'local' }).catch(() => {});
    showLogin(data.message);
    const e = new Error(data.message); e.status = 403; e.auth = true; throw e;
  }
  if (!r.ok) { const e = new Error((data && data.message) || `Error ${r.status}`); e.status = r.status; e.data = data; throw e; }
  return data;
}

function friendlyError(e) {
  const d = e.data || {};
  if (e.auth) return e.message;
  if (d.code === 'NO_CONFIG') return d.message;
  if (d.code === '23505') return 'Ya existe una PO con ese número (#PO debe ser único).';
  if (d.code === '23514') return 'Algún valor no está permitido por la base (lista de opciones): ' + String(d.message || '').split('\n')[0].replace(/^ERROR:\s*/, '');
  if (d.code === '23503') return 'El proveedor o el responsable no existen en la base.';
  if (d.code === '42501' || e.status === 401 || e.status === 403)
    return 'La llave del servidor no tiene permiso para escribir en Supabase. Consulta el README.';
  if (d.code === 'PGRST204' || d.code === '42703') return 'Columna desconocida en la base: ' + (d.message || '');
  return e.message || 'Error desconocido';
}

// Badges con el mismo lenguaje visual de COMEX Track
const ESTADO_CLS = {
  'En producción': 'bg-amber-50 text-amber-700 border-amber-200', 'En tránsito': 'bg-blue-50 text-blue-700 border-blue-200',
  'En aduana': 'bg-violet-50 text-violet-700 border-violet-200', 'En conteo': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'En liquidación': 'bg-indigo-50 text-indigo-700 border-indigo-200', 'Terminada': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Cancelada': 'bg-slate-100 text-slate-500 border-slate-200',
};
const PRIO_CLS = { 'Normal': 'bg-slate-100 text-slate-600', 'Prioritaria': 'bg-orange-100 text-orange-700', 'Estratégica': 'bg-fuchsia-100 text-fuchsia-700' };
const badgeEstado = e => `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold ${ESTADO_CLS[e] || ''}"><span class="w-1.5 h-1.5 rounded-full bg-current"></span>${esc(e)}</span>`;
const badgePrio = p => `<span class="px-2 py-0.5 rounded-md text-xs font-bold ${PRIO_CLS[p] || PRIO_CLS.Normal}">${esc(p || 'Normal')}</span>`;
const badgeVencida = () => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-xs font-bold">⚠ Vencida</span>`;

// Días vs ETA: activas → hoy vs ETA estimada FPK (o ETA OC), igual que la marca "vencida" de la vista;
// llegadas → llegada Firplak vs ETA según OC (columna dias_vs_eta_oc de la vista)
function diasVsEta(r) {
  if (r.dias_vs_eta_oc !== null && r.dias_vs_eta_oc !== undefined) {
    const d = r.dias_vs_eta_oc;
    return d <= 0 ? `<span class="text-emerald-700 font-semibold" title="Llegada frente a la ETA según OC">${d === 0 ? 'En fecha' : d + ' d'} ✓</span>`
      : `<span class="text-rose-700 font-semibold" title="Llegada frente a la ETA según OC">+${d} d tarde</span>`;
  }
  if (CERRADOS.includes(estadoPor(r))) return '<span class="text-slate-500">—</span>';
  const ref = etaRef(r);
  if (!ref) return '<span class="text-slate-600">Sin ETA</span>';
  const d = ddiff(todayBog(), ref);
  return d > 0 ? `<span class="inline-flex px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">+${d} d vencida</span>`
    : `<span class="text-slate-600">faltan ${-d} d</span>`;
}


// ------------------------------------------------------------------ nacionalizaciones parciales (Fase 2, Catalina 23/12/2026)
// Una importación con un solo embarque puede nacionalizarse por lotes (p. ej. mercancía urgente separada por la aduana).
// Cada lote vive en public.importaciones_nacionalizaciones con sus 7 fechas. Las importaciones sin lotes activos se comportan igual que antes.
const NAC_FECHAS = ['fecha_pago_impuestos', 'fecha_levante', 'fecha_salida_puerto', 'fecha_llegada_firplak', 'fecha_entrega_conteo', 'fecha_liquidacion', 'fecha_traslado'];
const NAC_ESTADOS = ['en_proceso', 'terminada', 'cancelada'];
const NAC_ESTADO_TXT = { en_proceso: 'En proceso', terminada: 'Terminada', cancelada: 'Cancelada' };
const NAC_COLS_TXT = ['descripcion', 'motivo_separacion', 'referencia_aduana', 'observaciones'];
const nacLista = r => Array.isArray(r && r._nacionalizaciones) ? r._nacionalizaciones : [];
const nacActivos = lotes => (lotes || []).filter(l => l && l.estado !== 'cancelada').sort((a, b) => (a.orden || 0) - (b.orden || 0));
// Un lote está terminado si su estado es «terminada» o tiene liquidación o traslado.
const nacTerminado = l => !!l && (l.estado === 'terminada' || !!l.fecha_liquidacion || !!l.fecha_traslado);
// Avance de un lote = posición del último hito con fecha (los hitos previos a la separación vienen de la importación).
function nacAvance(r, l) {
  let idx = -1;
  HITOS.forEach((h, i) => { const v = NAC_FECHAS.includes(h.k) ? l[h.k] : r[h.k]; if (v) idx = i; });
  return idx;
}
// Lote activo más atrasado/pendiente: primero los no terminados; entre ellos, el de menor avance; empate → menor orden.
function nacMasAtrasado(r, act) {
  const pend = act.filter(l => !nacTerminado(l));
  const pool = pend.length ? pend : act;
  return [...pool].sort((a, b) => (nacTerminado(a) - nacTerminado(b)) || (nacAvance(r, a) - nacAvance(r, b)) || ((a.orden || 0) - (b.orden || 0)))[0] || null;
}
// «Fila» del lote para reutilizar estadoPor / evaluarEstancamiento: datos de la importación + las 7 fechas del lote.
function nacFilaLote(r, l) {
  const f = { ...r };
  NAC_FECHAS.forEach(k => { f[k] = l[k] || null; f[k + '_fuente'] = l[k + '_fuente'] || null; });
  if (nacTerminado(l)) f.estado_eta = 'Terminada';
  else if (f.estado_eta === 'Terminada') f.estado_eta = 'En tránsito';   // el estado manual «Terminada» de la importación no cierra un lote abierto
  return f;
}
// KPI de llegada: solo cuando todos los lotes activos llegaron; se toma la última llegada.
function nacLlegadaKpi(lotes) {
  const act = nacActivos(lotes);
  if (!act.length || !act.every(l => l.fecha_llegada_firplak)) return null;
  return act.map(l => l.fecha_llegada_firplak).sort().slice(-1)[0];
}
// Aplica el resultado de los lotes sobre la fila cargada (solo en memoria). Sin lotes activos no cambia nada.
function nacAplicar(r) {
  const act = nacActivos(nacLista(r));
  if (!act.length) { r._nac = null; return r; }
  const terminados = act.filter(nacTerminado).length;
  const todos = terminados === act.length;
  const atrasado = nacMasAtrasado(r, act);
  r._nac = { activos: act.length, terminados, todos, atrasado };
  if (r.estado_eta !== 'Cancelada') {
    if (todos) r._estado = 'Terminada';
    else { const f = nacFilaLote(r, atrasado); r._estado = estadoPor(f); r._est = evaluarEstancamiento(f); }
  }
  if (todos && r._estado === 'Terminada') r._est = { nivel: 'cerrada' };
  const lleg = nacLlegadaKpi(act);
  r._nacLlegada = lleg;
  if (lleg) {
    r.dias_vs_eta_oc = r.eta_segun_oc ? ddiff(lleg, r.eta_segun_oc) : null;
    r.llego_a_tiempo = r.eta_segun_oc ? lleg <= r.eta_segun_oc : null;
    r.leadtime_real_dias = r.fecha_envio_oc ? ddiff(lleg, r.fecha_envio_oc) : null;
  } else { r.dias_vs_eta_oc = null; r.llego_a_tiempo = null; r.leadtime_real_dias = null; }
  r._venc = !CERRADOS.includes(r._estado) && !lleg && !!etaRef(r) && etaRef(r) < todayBog();
  return r;
}
function nacChipTexto(r) { return r && r._nac ? 'Parcial ' + r._nac.terminados + '/' + r._nac.activos : ''; }
function nacResumenTooltip(r) {
  return nacLista(r).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)).map(l =>
    'Lote ' + l.orden + ': ' + (l.descripcion || '') + ' — ' + (l.estado === 'cancelada' ? 'Cancelada' : nacTerminado(l) ? 'Terminada' : NAC_ESTADO_TXT[l.estado] || l.estado)
    + (l.fecha_llegada_firplak ? ' · llegada Firplak ' + fdate(l.fecha_llegada_firplak) : '')).join('\n');
}
function nacChipHtml(r) {
  if (!r || !r._nac) return '';
  return '<span class="nac-chip" title="' + esc(nacResumenTooltip(r)) + '">' + esc(nacChipTexto(r)) + '</span>';
}
// Sincronización de la fila padre: para cada una de las 7 fechas, si todos los lotes activos la tienen → la mayor (y su fuente); si alguno no → null.
// Devuelve solo los campos que cambian respecto de la fila padre. Sin lotes activos devuelve {} (no toca la importación).
function nacSyncPadre(padre, lotes) {
  const act = nacActivos(lotes);
  const body = {};
  if (!act.length) return body;
  NAC_FECHAS.forEach(k => {
    let val = null, fu = null;
    if (act.every(l => l[k])) {
      const best = [...act].sort((a, b) => String(b[k]).localeCompare(String(a[k])))[0];
      val = best[k]; fu = best[k + '_fuente'] || null;
    }
    if ((padre[k] ?? null) !== val) body[k] = val;
    if ((padre[k + '_fuente'] ?? null) !== fu && ((padre[k] ?? null) !== val || (padre[k + '_fuente'] ?? null) !== fu)) body[k + '_fuente'] = fu;
  });
  return body;
}
// Primera separación: Lote 1 precarga las 7 fechas y fuentes actuales de la importación; Lote 2 arranca vacío, en proceso.
function nacPrecargaInicial(padre) {
  const base = () => { const l = { id: null, estado: 'en_proceso', descripcion: '', motivo_separacion: null, referencia_aduana: null, observaciones: null }; NAC_FECHAS.forEach(k => { l[k] = null; l[k + '_fuente'] = null; }); return l; };
  const l1 = { ...base(), orden: 1 };
  NAC_FECHAS.forEach(k => { l1[k] = padre[k] || null; l1[k + '_fuente'] = padre[k] ? (padre[k + '_fuente'] || null) : null; });
  return [l1, { ...base(), orden: 2 }];
}
// ---- ítems por lote: se agrupan por código SAP + unidad, sin modificar las líneas de la PO
const nacR = v => Math.round(Number(v) * 1000) / 1000;
const nacTxt = v => v == null ? null : (String(v).trim() || null);
const nacMatKey = m => JSON.stringify([nacTxt(m.codigo) || ('\u0000' + (nacTxt(m.descripcion) || '')), nacTxt(m.unidad) || '']);
const nacMatNombre = m => (nacTxt(m.codigo) || nacTxt(m.descripcion) || 'Ítem sin código') + (nacTxt(m.unidad) ? ' (' + nacTxt(m.unidad) + ')' : '');
const nacCantValida = v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v) > 0;
function nacMatNorm(list) {
  return (Array.isArray(list) ? list : []).filter(m => m && typeof m === 'object').map(m => ({
    codigo: nacTxt(m.codigo), descripcion: nacTxt(m.descripcion),
    cantidad: m.cantidad === null || m.cantidad === undefined || m.cantidad === '' ? null : Number(m.cantidad),
    unidad: nacTxt(m.unidad)
  }));
}
function nacAgruparMat(list) {
  const g = new Map();
  nacMatNorm(list).forEach(m => {
    const k = nacMatKey(m);
    if (!g.has(k)) g.set(k, { key: k, codigo: m.codigo, descripcion: m.descripcion, cantidad: 0, unidad: m.unidad });
    const x = g.get(k);
    if (!x.descripcion && m.descripcion) x.descripcion = m.descripcion;
    if (nacCantValida(m.cantidad)) x.cantidad = nacR(x.cantidad + m.cantidad);
  });
  return [...g.values()];
}
function nacAsignado(l, k) {
  return nacR(nacMatNorm(l && l.materiales).filter(m => nacMatKey(m) === k).reduce((t, m) => t + (nacCantValida(m.cantidad) ? m.cantidad : 0), 0));
}
function nacOtros(lotes, l, k) {
  return nacR(nacActivos(lotes).filter(x => x !== l).reduce((t, x) => t + nacAsignado(x, k), 0));
}
function nacDisponible(lotes, l, g) {
  return nacR(g.cantidad - nacOtros(lotes, l, g.key));
}
function nacValidarMat(lotes, padre) {
  const errs = [];
  const act = nacActivos(lotes);
  const usados = new Map();
  act.forEach(l => nacMatNorm(l.materiales).forEach(m => {
    const k = nacMatKey(m);
    if (!nacCantValida(m.cantidad)) errs.push('Lote ' + l.orden + ' · ' + nacMatNombre(m) + ': la cantidad debe ser mayor que 0.');
    if (!usados.has(k)) usados.set(k, { m, total: 0 });
    if (nacCantValida(m.cantidad)) usados.get(k).total = nacR(usados.get(k).total + m.cantidad);
  }));
  if (!padre || !('materiales' in padre)) return errs;
  const po = new Map(nacAgruparMat(padre.materiales).map(g => [g.key, g]));
  usados.forEach((u, k) => {
    const g = po.get(k), total = g ? g.cantidad : 0;
    if (u.total > total) {
      const uTxt = u.m.unidad ? ' ' + u.m.unidad : '';
      errs.push(nacMatNombre(u.m) + ': los lotes activos suman ' + fnum(u.total, 3) + uTxt + ' y la PO tiene ' + fnum(total, 3) + uTxt
        + '. Exceso: ' + fnum(nacR(u.total - total), 3) + uTxt + '.' + (g ? '' : ' Este ítem no está en los materiales de la PO con esa unidad.'));
    }
  });
  return errs;
}
function nacMatTabla(l) {
  const ms = nacMatNorm(l.materiales);
  if (!ms.length) return '<div class="nac-mat-vacio">Sin ítems registrados</div>';
  return '<div class="nac-mat-scroll"><table class="mat-tbl nac-mat-tbl"><thead><tr><th>Código SAP</th><th>Descripción</th><th class="num">Cantidad</th><th>Unidad</th></tr></thead><tbody>'
    + ms.map(m => '<tr><td class="mono">' + esc(m.codigo || '—') + '</td><td>' + esc(m.descripcion || '') + '</td><td class="num">' + fnum(m.cantidad, 3) + '</td><td>' + esc(m.unidad || '—') + '</td></tr>').join('')
    + '</tbody></table></div>';
}
function nacMatFicha(l) {
  return '<div class="nac-mat"><div class="nac-mat-h"><span class="nac-mat-t">Ítems de este lote</span></div>' + nacMatTabla(l) + '</div>';
}
function nacMatPOEditor() {
  return $('in_materiales') && S.editing && NAC_ED.padre === S.editing ? (matReadEditor() || []) : matList(NAC_ED.padre);
}
const nacCantUnidad = (q, u) => fnum(q, 3) + (u ? ' ' + esc(u) : '');
function nacMatEditor(l, i) {
  if (l.estado === 'cancelada') {
    return '<div class="nac-mat nac-mat-cancelado" data-nac-mat-box="' + i + '"><div class="nac-mat-h"><span class="nac-mat-t">Ítems de este lote</span><span class="nac-mat-vacio">Lote cancelado: no consume saldo</span></div>' + nacMatTabla(l) + '</div>';
  }
  const grupos = nacAgruparMat(nacMatPOEditor());
  const sel = nacMatNorm(l.materiales);
  // Conserva visibles los ítems que ya no están en la PO para que el usuario pueda quitarlos.
  sel.forEach(m => { if (!grupos.some(g => g.key === nacMatKey(m))) grupos.push({ key: nacMatKey(m), codigo: m.codigo, descripcion: m.descripcion, cantidad: 0, unidad: m.unidad, fuera: true }); });
  const haySaldo = grupos.some(g => !g.fuera && nacDisponible(NAC_ED.lotes, l, g) > 0);
  let h = '<div class="nac-mat" data-nac-mat-box="' + i + '"><div class="nac-mat-h"><span class="nac-mat-t">Ítems de este lote</span>'
    + (grupos.length ? '<button type="button" class="nac-mat-resto" data-nac-resto="' + i + '"' + (haySaldo ? '' : ' disabled') + '>Cargar saldo restante</button>' : '') + '</div>';
  if (!grupos.length) return h + '<div class="nac-mat-vacio">Esta PO aún no tiene materiales cargados</div></div>';
  h += '<div class="nac-mat-scroll"><table class="mat-tbl nac-mat-tbl"><thead><tr><th>Incluir</th><th>Código SAP</th><th>Descripción</th><th class="num">Total PO</th><th class="num">Saldo disponible</th><th class="num">Cantidad en este lote</th></tr></thead><tbody>';
  grupos.forEach(g => {
    const elegido = sel.some(m => nacMatKey(m) === g.key);
    const item = sel.find(m => nacMatKey(m) === g.key);
    const disp = nacDisponible(NAC_ED.lotes, l, g);
    const cant = elegido ? nacAsignado(l, g.key) : 0;
    const exceso = elegido && cant > disp;
    const attrs = ' data-nac-i="' + i + '" data-nac-mk="' + esc(g.key) + '"';
    h += '<tr class="' + (elegido ? 'nac-mat-sel ' : '') + (exceso ? 'nac-mat-exceso' : '') + '" data-nac-row="' + esc(g.key) + '">'
      + '<td><input type="checkbox"' + attrs + ' data-nac-mat="sel" aria-label="Incluir ' + esc(nacMatNombre(g)) + '"' + (elegido ? ' checked' : '') + (!elegido && disp <= 0 ? ' disabled' : '') + '></td>'
      + '<td class="mono">' + esc(g.codigo || '—') + '</td><td>' + esc(g.descripcion || '') + (g.fuera ? ' <span class="nac-mat-alerta">(no está en la PO)</span>' : '') + '</td>'
      + '<td class="num">' + nacCantUnidad(g.cantidad, g.unidad) + '</td>'
      + '<td class="num" data-nac-disp>' + nacCantUnidad(disp, g.unidad) + '</td>'
      + '<td class="num"><input class="inp nac-mat-q" type="number" min="0" step="any"' + attrs + ' data-nac-mat="q" aria-label="Cantidad de ' + esc(nacMatNombre(g)) + '" value="' + (elegido && item.cantidad != null ? esc(item.cantidad) : '') + '"' + (elegido ? '' : ' disabled') + '></td></tr>';
  });
  return h + '</tbody></table></div><div class="nac-mat-vacio">Saldo disponible: total de la PO menos lo asignado a los demás lotes activos.</div></div>';
}
function nacMatRefrescar() {
  const box = $('nacEditor'); if (!box || !NAC_ED.padre) return;
  box.querySelectorAll('[data-nac-mat-box]').forEach(el => {
    const i = Number(el.dataset.nacMatBox), l = NAC_ED.lotes[i];
    if (l) el.outerHTML = nacMatEditor(l, i);
  });
}
// Actualiza saldos sin reemplazar el input en el que se está escribiendo.
function nacMatActualizarSaldos() {
  const box = $('nacEditor'); if (!box) return;
  const po = new Map(nacAgruparMat(nacMatPOEditor()).map(g => [g.key, g]));
  box.querySelectorAll('[data-nac-mat-box]').forEach(el => {
    const l = NAC_ED.lotes[Number(el.dataset.nacMatBox)]; if (!l || l.estado === 'cancelada') return;
    let haySaldo = false;
    el.querySelectorAll('[data-nac-row]').forEach(tr => {
      const k = tr.dataset.nacRow, g = po.get(k) || { key: k, cantidad: 0, unidad: (nacMatNorm(l.materiales).find(m => nacMatKey(m) === k) || {}).unidad };
      const disp = nacDisponible(NAC_ED.lotes, l, g);
      const elegido = nacMatNorm(l.materiales).some(m => nacMatKey(m) === k);
      const cell = tr.querySelector('[data-nac-disp]'); if (cell) cell.innerHTML = nacCantUnidad(disp, g.unidad);
      const cb = tr.querySelector('[data-nac-mat="sel"]'); if (cb) cb.disabled = !elegido && disp <= 0;
      tr.classList.toggle('nac-mat-exceso', elegido && nacAsignado(l, k) > disp);
      if (po.has(k) && disp > 0) haySaldo = true;
    });
    const b = el.querySelector('[data-nac-resto]'); if (b) b.disabled = !haySaldo;
  });
}
const nacItemDe = (g, cantidad) => ({ codigo: g.codigo, descripcion: g.descripcion, cantidad, unidad: g.unidad });

function nacValidar(lotes, padre) {
  const errs = [], warns = [];
  (lotes || []).forEach(l => {
    const n = 'Lote ' + l.orden;
    if (l.estado !== 'cancelada' && !String(l.descripcion || '').trim()) errs.push(n + ': la descripción es obligatoria.');   // un lote cancelado no exige descripción
    if (!NAC_ESTADOS.includes(l.estado)) errs.push(n + ': estado no válido.');
    NAC_FECHAS.forEach(k => { if (l.estado !== 'cancelada' && String(l[k] || '').startsWith('invalida:')) errs.push(n + ' · ' + FLD(k).label + ': escribe la fecha como dd/mm/aaaa.'); });   // en un lote cancelado una fecha mal escrita no bloquea: se descarta al guardar
    if (l.estado !== 'cancelada' && l.fecha_llegada_firplak && padre && padre.fecha_envio_oc && l.fecha_llegada_firplak < padre.fecha_envio_oc)
      errs.push(n + ': la llegada a Firplak no puede ser anterior al envío de la OC (el leadtime quedaría negativo).');
  });
  errs.push(...nacValidarMat(lotes, padre));
  return { errs, warns };
}

// ---- ficha: sección «Nacionalizaciones parciales»
function nacLotePill(l) {
  const t = l.estado === 'cancelada' ? 'Cancelada' : nacTerminado(l) ? 'Terminada' : 'En proceso';
  return '<span class="nac-pill nac-' + (l.estado === 'cancelada' ? 'cancelada' : nacTerminado(l) ? 'terminada' : 'proceso') + '">' + t + '</span>';
}
function nacFichaHtml(r) {
  const lotes = nacLista(r).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
  const cards = lotes.map(l => '<div class="nac-lote' + (l.estado === 'cancelada' ? ' nac-lote-cancelado' : '') + '">'
    + '<div class="nac-lote-h"><span class="nac-lote-t">Lote ' + esc(l.orden) + ' · ' + esc(l.descripcion || '') + '</span>' + nacLotePill(l) + '</div>'
    + '<div class="nac-lote-m">' + (l.motivo_separacion ? 'Motivo: <b>' + esc(l.motivo_separacion) + '</b>' : 'Motivo: —')
    + ' · Ref. aduana / DIM: ' + (l.referencia_aduana ? '<b>' + esc(l.referencia_aduana) + '</b>' : '—') + '</div>'
    + '<div class="nac-fechas">' + NAC_FECHAS.map(k => '<div class="nac-f"><div class="nac-f-k">' + esc(FLD(k).label) + '</div><div class="nac-f-v' + (l[k] ? '' : ' sin') + '">' + (l[k] ? fdate(l[k]) : 'sin fecha') + '</div>'
      + (l[k] && l[k + '_fuente'] ? '<div class="nac-f-s">' + esc(fuenteTxt(l[k + '_fuente'])) + '</div>' : '') + '</div>').join('') + '</div>'
    + nacMatFicha(l)
    + (l.observaciones ? '<div class="nac-obs">' + esc(l.observaciones) + '</div>' : '')
    + '</div>').join('');
  const nota = lotes.length
    ? '<p class="nac-nota">El estado, las alertas y los KPI de llegada siguen al lote más atrasado; la importación solo queda «Terminada» cuando todos los lotes activos terminan. Los KPI de llegada usan la última llegada a Firplak cuando todos los lotes activos llegaron.</p>'
    : '<p class="nac-nota">Esta importación no tiene nacionalizaciones parciales. Si la aduana separa mercancía de este embarque, agrega los lotes para registrar sus fechas por separado.</p>';
  return nota + cards + '<div class="nac-acciones"><button type="button" class="nac-btn" data-nac-agregar>+ Agregar nacionalización parcial</button></div>';
}
function nacMontarFicha(r) {
  const lotes = nacLista(r);
  const badge = r._nac ? '<span class="d-count">' + esc(nacChipTexto(r)) + '</span>' : '';
  const html = seccionHtml('nacionalizaciones', 'Nacionalizaciones parciales', nacFichaHtml(r), D_OPEN.nacionalizaciones ?? lotes.length > 0, badge);
  const cont = $('dSecciones');
  const log = cont.querySelector('details[data-sec="logistica"]');
  if (log) log.insertAdjacentHTML('afterend', html); else cont.insertAdjacentHTML('beforeend', html);
  const b = cont.querySelector('[data-nac-agregar]');
  if (b) b.addEventListener('click', () => { if (!S.current) return; openForm(S.current); nacAgregar(); const ed = $('nacEditor'); if (ed) ed.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  cont.querySelectorAll('details.d-sec[data-sec="nacionalizaciones"]').forEach(d => d.addEventListener('toggle', () => { D_OPEN.nacionalizaciones = d.open; }));
}

// ---- edición: editor compacto de lotes
const NAC_ED = { activo: false, lotes: [], padre: null };
function nacEditorMontar() {
  let box = $('nacEditor');
  if (!box) {
    box = document.createElement('div'); box.id = 'nacEditor'; box.className = 'nac-editor';
    $('poForm').insertAdjacentElement('afterend', box);
    box.addEventListener('click', nacEditorClick);
    box.addEventListener('input', nacEditorInput);
    box.addEventListener('change', nacEditorInput);
  }
  NAC_ED.activo = false; NAC_ED.lotes = []; NAC_ED.padre = S.editing || null;
  if (!S.editing) { box.innerHTML = ''; box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  NAC_ED.lotes = nacLista(S.editing).map(l => ({ ...l, materiales: nacMatNorm(l.materiales) }));
  const pm = $('in_materiales');
  if (pm && !pm._nacMat) {
    pm._nacMat = true;
    pm.addEventListener('input', nacMatRefrescar);
    pm.addEventListener('change', nacMatRefrescar);
  }
  NAC_ED.activo = NAC_ED.lotes.length > 0;
  nacEditorRender();
}
function nacAgregar() {
  if (!NAC_ED.padre) { toast('Guarda primero la PO para agregar nacionalizaciones parciales.', false); return; }
  if (!NAC_ED.lotes.length) { NAC_ED.lotes = nacPrecargaInicial(NAC_ED.padre); NAC_ED.activo = true; }
  else {
    const max = Math.max(...NAC_ED.lotes.map(l => l.orden || 0));
    const l = { id: null, orden: max + 1, estado: 'en_proceso', descripcion: '', motivo_separacion: null, referencia_aduana: null, observaciones: null };
    NAC_FECHAS.forEach(k => { l[k] = null; l[k + '_fuente'] = null; });
    NAC_ED.lotes.push(l); NAC_ED.activo = true;
  }
  nacEditorRender();
}
function nacEditorRender() {
  const box = $('nacEditor'); if (!box) return;
  if (!NAC_ED.padre) { box.innerHTML = ''; return; }
  if (!NAC_ED.lotes.length) {
    box.innerHTML = '<div class="sec-title">Nacionalizaciones parciales</div><p class="nac-nota">Sin nacionalizaciones parciales. Si la aduana separa mercancía de este embarque, agrega los lotes.</p>'
      + '<button type="button" class="nac-btn" data-nac-add>+ Agregar nacionalización parcial</button>';
    return;
  }
  const campo = (l, i, k, label, tipo) => {
    const v = l[k];
    if (tipo === 'estado') return '<div><label class="lbl">' + label + '</label><select class="inp" data-nac-i="' + i + '" data-nac-k="estado">' + NAC_ESTADOS.map(e => '<option value="' + e + '"' + (l.estado === e ? ' selected' : '') + '>' + NAC_ESTADO_TXT[e] + '</option>').join('') + '</select></div>';
    if (tipo === 'date') return '<div><label class="lbl">' + esc(label) + '</label><input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off" data-fecha class="inp" data-nac-i="' + i + '" data-nac-k="' + k + '" value="' + (v ? fdate(v) : '') + '">'
      + (v && l[k + '_fuente'] ? '<div class="nac-f-s">' + esc(fuenteTxt(l[k + '_fuente'])) + '</div>' : '') + '</div>';
    if (tipo === 'textarea') return '<div class="nac-wide"><label class="lbl">' + label + '</label><textarea rows="2" class="inp" data-nac-i="' + i + '" data-nac-k="' + k + '">' + esc(v || '') + '</textarea></div>';
    return '<div><label class="lbl">' + label + (k === 'descripcion' && l.estado !== 'cancelada' ? ' <span class="text-rose-500">*</span>' : '') + '</label><input type="text" class="inp" data-nac-i="' + i + '" data-nac-k="' + k + '" value="' + esc(v || '') + '"></div>';
  };
  box.innerHTML = '<div class="sec-title">Nacionalizaciones parciales</div>'
    + '<p class="nac-nota">Lote 1 se precarga con las fechas actuales de la importación. Al guardar, cada una de las 7 fechas de la importación queda con la mayor fecha de los lotes activos solo si todos la tienen; si algún lote activo aún no la tiene, queda vacía en la importación. Los lotes no se borran: se cancelan.</p>'
    + NAC_ED.lotes.map((l, i) => '<div class="nac-lote' + (l.estado === 'cancelada' ? ' nac-lote-cancelado' : '') + '" data-nac-lote="' + i + '">'
      + '<div class="nac-lote-h"><span class="nac-lote-t">Lote ' + esc(l.orden) + (l.id ? '' : ' (nuevo)') + '</span>' + nacLotePill(l)
      + (!l.id ? '<button type="button" class="nac-quitar" data-nac-quitar="' + i + '" title="Descarta este lote nuevo, que aún no se ha guardado">Quitar lote</button>'
        : l.estado !== 'cancelada' ? '<button type="button" class="nac-cancel" data-nac-cancel="' + i + '">Cancelar lote</button>' : '') + '</div>'
      + '<div class="nac-grid">' + campo(l, i, 'descripcion', 'Descripción') + campo(l, i, 'motivo_separacion', 'Motivo de la separación') + campo(l, i, 'referencia_aduana', 'Referencia aduana / DIM') + campo(l, i, 'estado', 'Estado', 'estado')
      + NAC_FECHAS.map(k => campo(l, i, k, FLD(k).label, 'date')).join('') + campo(l, i, 'observaciones', 'Observaciones', 'textarea') + '</div>' + nacMatEditor(l, i) + '</div>').join('')
    + '<button type="button" class="nac-btn" data-nac-add>+ Agregar nacionalización parcial</button>';
}
// Lotes nuevos (!id): reasigna su «orden» después del mayor «orden» de los lotes ya guardados, en el orden en que aparecen, sin colisiones.
function nacRenumerarNuevos() {
  let next = Math.max(0, ...NAC_ED.lotes.filter(l => l.id).map(l => Number(l.orden) || 0));
  NAC_ED.lotes.forEach(l => { if (!l.id) l.orden = ++next; });
}
// Quita del editor un lote nuevo aún no guardado (no existe en BD, así que no requiere DELETE). Los lotes guardados solo se cancelan.
function nacQuitarNuevo(i) {
  const l = NAC_ED.lotes[i];
  if (!l || l.id) return;
  nacEditorLeer();
  NAC_ED.lotes.splice(i, 1);
  nacRenumerarNuevos();
  // Sin lotes en el editor: si la importación no tenía lotes guardados vuelve al estado inicial; si los tenía, se deja activo para no perder otros cambios.
  if (!NAC_ED.lotes.length) NAC_ED.activo = nacLista(NAC_ED.padre).length > 0;
  nacEditorRender();
}
function nacEditorClick(e) {
  const t = e.target;
  const resto = t.closest('[data-nac-resto]');
  if (resto) {
    const l = NAC_ED.lotes[Number(resto.dataset.nacResto)];
    if (!l || l.estado === 'cancelada') return;
    nacEditorLeer();
    const grupos = nacAgruparMat(nacMatPOEditor());
    const fuera = nacMatNorm(l.materiales).filter(m => !grupos.some(g => g.key === nacMatKey(m)));
    const nuevos = [];
    grupos.forEach(g => { const d = nacDisponible(NAC_ED.lotes, l, g); if (d > 0) nuevos.push(nacItemDe(g, d)); });
    l.materiales = [...nuevos, ...fuera];
    NAC_ED.activo = true;
    nacMatRefrescar();
    return;
  }
  if (t.closest('[data-nac-add]')) { nacAgregar(); return; }
  const q = t.closest('[data-nac-quitar]');
  if (q) { nacQuitarNuevo(Number(q.dataset.nacQuitar)); return; }
  const c = t.closest('[data-nac-cancel]');
  if (c) {
    const l = NAC_ED.lotes[Number(c.dataset.nacCancel)];
    if (l && confirm('¿Cancelar el Lote ' + l.orden + (l.descripcion ? ' (' + l.descripcion + ')' : '') + '? Queda registrado como «Cancelada» y deja de contar en el estado, las alertas y los KPI.')) { l.estado = 'cancelada'; NAC_ED.activo = true; nacEditorRender(); }
  }
}
function nacEditorInput(e) {
  const el = e.target;
  if (el.dataset && el.dataset.nacMat) {
    const l = NAC_ED.lotes[Number(el.dataset.nacI)];
    if (!l || l.estado === 'cancelada') return;
    const k = el.dataset.nacMk;
    const ms = nacMatNorm(l.materiales);
    if (el.dataset.nacMat === 'sel') {
      if (e.type !== 'change') return;
      if (el.checked) {
        const g = nacAgruparMat(nacMatPOEditor()).find(x => x.key === k);
        if (g && !ms.some(m => nacMatKey(m) === k)) {
          const d = nacDisponible(NAC_ED.lotes, l, g);
          ms.push(nacItemDe(g, d > 0 ? d : null));
        }
      } else {
        for (let j = ms.length - 1; j >= 0; j--) if (nacMatKey(ms[j]) === k) ms.splice(j, 1);
      }
      l.materiales = ms; NAC_ED.activo = true;
      const i = Number(el.dataset.nacI);
      nacMatRefrescar();
      const nuevo = [...$('nacEditor').querySelectorAll('[data-nac-mat="sel"]')].find(x => Number(x.dataset.nacI) === i && x.dataset.nacMk === k);
      if (nuevo) nuevo.focus({ preventScroll: true });
      return;
    }
    const idx = ms.findIndex(m => nacMatKey(m) === k);
    if (idx >= 0) {
      const raw = el.value.trim();
      const restantes = ms.filter((m, j) => j === idx || nacMatKey(m) !== k);
      restantes.find(m => nacMatKey(m) === k).cantidad = raw === '' ? null : Number(raw);
      l.materiales = restantes; NAC_ED.activo = true;
      nacMatActualizarSaldos();
    }
    return;
  }
  if (!el.dataset || el.dataset.nacI === undefined) return;
  const l = NAC_ED.lotes[Number(el.dataset.nacI)], k = el.dataset.nacK; if (!l) return;
  NAC_ED.activo = true;
  if (NAC_FECHAS.includes(k)) {
    if (e.type !== 'change' && e.type !== 'input') return;
    if (e.type === 'input') return;   // se interpreta al salir del campo / cambiar
    const raw = (el.value || '').trim();
    const v = raw === '' ? null : (parseFecha(raw) ?? 'invalida:' + raw);
    if ((l[k] ?? null) !== v) { l[k] = v; l[k + '_fuente'] = v && !String(v).startsWith('invalida:') ? 'manual' : (v ? l[k + '_fuente'] : null); }
    return;
  }
  if (k === 'estado' && el.value === 'cancelada' && l.estado !== 'cancelada' && l.id) {
    if (!confirm('¿Cancelar el Lote ' + l.orden + '? Queda registrado como «Cancelada» y deja de contar en el estado, las alertas y los KPI.')) { el.value = l.estado; return; }
  }
  l[k] = k === 'estado' ? el.value : ((el.value || '').trim() || (k === 'descripcion' ? '' : null));
  if (k === 'estado') nacEditorRender();
}
// Normaliza fechas escritas que no dispararon change (por si acaso) antes de validar.
function nacEditorLeer() {
  const box = $('nacEditor'); if (!box) return NAC_ED.lotes;
  box.querySelectorAll('[data-nac-k]').forEach(el => {
    const l = NAC_ED.lotes[Number(el.dataset.nacI)], k = el.dataset.nacK; if (!l) return;
    if (NAC_FECHAS.includes(k)) {
      const raw = (el.value || '').trim();
      const v = raw === '' ? null : (parseFecha(raw) ?? 'invalida:' + raw);
      const prev = l[k] ?? null;
      if (prev !== v && !(typeof prev === 'string' && prev.startsWith('invalida:') && typeof v === 'string' && v.startsWith('invalida:'))) {
        l[k] = v; l[k + '_fuente'] = v && !String(v).startsWith('invalida:') ? 'manual' : (v ? l[k + '_fuente'] : null);
      }
    }
  });
  box.querySelectorAll('[data-nac-mat="q"]').forEach(el => {
    const l = NAC_ED.lotes[Number(el.dataset.nacI)];
    if (!l || l.estado === 'cancelada' || el.disabled) return;
    const ms = nacMatNorm(l.materiales), k = el.dataset.nacMk;
    const matches = ms.filter(m => nacMatKey(m) === k);
    if (matches.length === 1) {
      const raw = el.value.trim();
      matches[0].cantidad = raw === '' ? null : Number(raw);
      l.materiales = ms;
    }
  });
  return NAC_ED.lotes;
}
function nacPayloadLote(l, importacionId) {
  const b = { importacion_id: importacionId, orden: l.orden, descripcion: String(l.descripcion || '').trim(), motivo_separacion: l.motivo_separacion || null, referencia_aduana: l.referencia_aduana || null, estado: l.estado, observaciones: l.observaciones || null, materiales: nacMatNorm(l.materiales) };
  NAC_FECHAS.forEach(k => { const v = l[k] && !String(l[k]).startsWith('invalida:') ? l[k] : null; b[k] = v; b[k + '_fuente'] = v ? (l[k + '_fuente'] || null) : null; });
  return b;
}
// Lote nuevo (aún no guardado) en estado «Cancelada»: nunca existió en BD, así que no se inserta (ni vacío ni con datos escritos).
const nacNuevoCancelado = l => !l.id && l.estado === 'cancelada';
async function nacGuardarLotes(importacionId) {
  const orig = nacLista(NAC_ED.padre);
  // Primero los lotes que liberan cantidades (cancelaciones o reducciones), luego los que las consumen.
  const prioridad = l => {
    const o = l.id ? orig.find(x => x.id === l.id) : null;
    if (!o) return 2;
    if (l.estado === 'cancelada' && o.estado !== 'cancelada') return 0;
    const antes = o.estado === 'cancelada' ? [] : nacAgruparMat(o.materiales);
    const ahora = l.estado === 'cancelada' ? [] : nacAgruparMat(l.materiales);
    const reduce = antes.some(g => (ahora.find(x => x.key === g.key)?.cantidad || 0) < g.cantidad);
    const aumenta = ahora.some(g => g.cantidad > (antes.find(x => x.key === g.key)?.cantidad || 0));
    return reduce && !aumenta ? 0 : aumenta ? 2 : 1;
  };
  const ordenGuardado = NAC_ED.lotes.map((l, i) => ({ l, i, p: prioridad(l) })).sort((a, b) => a.p - b.p || a.i - b.i).map(x => x.l);
  for (const l of ordenGuardado) {
    if (nacNuevoCancelado(l)) continue;
    const o = l.id ? orig.find(x => x.id === l.id) : null;
    // Lote guardado cancelado con una fecha mal escrita: se conserva la fecha que ya tenía en BD (no se borra ni se envía un valor inválido).
    if (o && l.estado === 'cancelada') NAC_FECHAS.forEach(k => { if (String(l[k] || '').startsWith('invalida:')) { l[k] = o[k] || null; l[k + '_fuente'] = o[k] ? (o[k + '_fuente'] || null) : null; } });
    const b = nacPayloadLote(l, importacionId);
    if (!l.id) { await api('importaciones_nacionalizaciones', { method: 'POST', body: b }); continue; }
    const patch = {};
    Object.keys(b).forEach(k => {
      if (k === 'importacion_id') return;
      if (k === 'materiales') {
        if (!o || JSON.stringify(nacMatNorm(o.materiales)) !== JSON.stringify(b.materiales)) patch[k] = b[k];
      } else if (!o || (o[k] ?? null) !== (b[k] ?? null)) patch[k] = b[k];
    });
    if (Object.keys(patch).length) {
      const upd = await api('importaciones_nacionalizaciones?id=eq.' + encodeURIComponent(l.id), { method: 'PATCH', body: patch });
      if (Array.isArray(upd) && !upd.length) throw Object.assign(new Error('No se actualizó el Lote ' + l.orden + ' (¿permisos?).'), { status: 403 });
    }
  }
}
async function nacSincronizarPadre(importacionId, padre) {
  const rows = await api('importaciones_nacionalizaciones?select=*&importacion_id=eq.' + encodeURIComponent(importacionId) + '&order=orden.asc');
  const body = nacSyncPadre(padre, rows || []);
  if (!Object.keys(body).length) return;
  body.updated_at = new Date().toISOString();
  await api('importaciones?id=eq.' + encodeURIComponent(importacionId), { method: 'PATCH', body });
}

// ------------------------------------------------------------------ carga de datos
async function loadAll() {
  $('errorBanner').classList.add('hidden');
  const rb = $('btnReload'); rb.disabled = true; rb.setAttribute('aria-busy', 'true'); rb.classList.add('is-loading');
  try {
    const [rows, resp, nacs] = await Promise.all([
      api('v_importaciones_metricas?select=*&order=numero_po.asc'),
      api('responsables?select=id,nombre,activo&order=nombre.asc'),
      api('importaciones_nacionalizaciones?select=*&order=importacion_id.asc,orden.asc').catch(() => []),   // si no se puede leer, las importaciones se muestran como antes
    ]);
    const nacPorImp = new Map();
    (Array.isArray(nacs) ? nacs : []).forEach(l => { if (!nacPorImp.has(l.importacion_id)) nacPorImp.set(l.importacion_id, []); nacPorImp.get(l.importacion_id).push(l); });
    // Las originales ya consolidadas (consolidada_con = «Consolidada en N») no se borran: salen de la lista activa y de las cifras. S.todas las conserva.
    S.todas = (rows || []).map(r => ({ ...r, _estado: estadoPor(r), _venc: vencidaPor(r), _est: evaluarEstancamiento(r), _cons: esConsolidada(r) || esDesconsolidada(r) }));
    S.todas.forEach(r => { r._eta = etaCalcDe(r); });
    S.todas.forEach(r => { r._nacionalizaciones = (nacPorImp.get(r.id) || []).sort((a, b) => (a.orden || 0) - (b.orden || 0)); nacAplicar(r); });
    S.todas.forEach(r => { if (!r._nac) r._venc = vencidaPor(r); r._pago = pagoAlertas(r); r._factura = facturaAlerta(r); });
    S.rows = S.todas.filter(r => !r._cons);
    S.sel = new Set([...S.sel].filter(id => S.rows.some(r => r.id === id)));
    S.responsables = (resp || []).filter(r => r.activo !== false);
    let prov = [];
    try { prov = await api('proveedores_impo?select=id,nombre,pais,responsable_id,respaldo_id,frecuencia,activo&order=nombre.asc'); } catch { prov = []; }
    prov = (prov || []).filter(p => p.activo !== false);
    if (prov.length) { S.proveedores = prov; S.provFallback = false; }
    else { S.proveedores = deriveProveedores(S.rows); S.provFallback = true; }
    $('lastLoad').textContent = 'Actualizado ' + new Date().toLocaleTimeString('es-CO', { timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit' }) + ' (hora Bogotá)';
    fillFilters(); renderStats(); renderList(); renderKpi();
    if (S.current) { const c = S.todas.find(r => r.id === S.current.id); if (c) { S.current = c; renderDetail(); } }
  } catch (e) {
    if (e.auth) return;
    $('errorBannerText').textContent = 'No pude leer los datos: ' + friendlyError(e);
    $('errorBanner').classList.remove('hidden');
  } finally { rb.disabled = false; rb.removeAttribute('aria-busy'); rb.classList.remove('is-loading'); }
  icons();
}

// Si la llave no puede leer proveedores_impo (RLS/permisos), se arma la lista desde la vista.
// Responsable sugerido = el de la PO más reciente de ese proveedor.
function deriveProveedores(rows) {
  const m = new Map();
  [...rows].sort((a, b) => (a.fecha_envio_oc || '').localeCompare(b.fecha_envio_oc || '')).forEach(r => {
    m.set(r.proveedor_id, { id: r.proveedor_id, nombre: r.proveedor, pais: r.pais, responsable_id: r.responsable_id });
  });
  return [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

function fillSelect(el, items, firstLabel, keep = true) {
  const prev = el.value;
  el.innerHTML = (firstLabel !== null ? `<option value="">${esc(firstLabel)}</option>` : '') +
    items.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
  if (keep && [...el.options].some(o => o.value === prev)) el.value = prev;
}
function fillFilters() {
  fillSelect($('fResponsable'), S.responsables.map(r => [r.id, r.nombre]), 'Todos los Responsables');
  fillSelect($('fProveedor'), S.proveedores.map(p => [p.id, p.nombre]), 'Todos los Proveedores');
  fillSelect($('fPrioridad'), PRIORIDADES.map(p => [p, p]), 'Todas las Prioridades');
  fillSelect($('fEstado'), ESTADOS.map(p => [p, p]), 'Todos los estados');
}

function renderStats() {
  const act = S.rows.filter(r => !CERRADOS.includes(r._estado));
  $('statTotal').textContent = S.rows.length;
  $('statActivas').textContent = act.length;
  $('statTerminadas').textContent = S.rows.filter(r => r._estado === 'Terminada').length;
  $('statVencidas').textContent = S.rows.filter(r => r._venc).length;
  $('statAtrasadas').textContent = S.rows.filter(r => r._est.nivel === 'atrasada').length;
}

// ------------------------------------------------------------------ lista
function badgeEstanc(ev) {
  if (ev.nivel === 'atrasada') return `<span class="inline-flex items-center px-2 py-0.5 rounded-md border bg-amber-50 text-amber-800 border-amber-200 text-xs font-bold whitespace-nowrap" title="Atrasada: supera el límite de ${ev.umbral} días para este tramo">${ev.dias} d · límite ${ev.umbral}</span>`;
  if (ev.nivel === 'sin_actualizar') return `<span class="inline-flex items-center px-2 py-0.5 rounded-md border bg-slate-100 text-slate-600 border-slate-200 text-xs font-semibold whitespace-nowrap" title="Sin hitos ni ediciones hace ${ev.dias} días: probablemente ya avanzó. Actualiza las fechas.">Sin actualizar · ${ev.dias} d</span>`;
  if (ev.nivel === 'ok') return `<span class="text-slate-600 text-xs whitespace-nowrap">${ev.dias} d${ev.umbral != null ? ' de ' + ev.umbral : ''}</span>`;
  return '';
}
function hitoActualHtml(r) {
  const ev = r._est;
  if (ev.nivel === 'cerrada') return '<span class="text-slate-500">—</span>';
  const u = ev.u;
  return `<div class="text-slate-800 font-medium whitespace-nowrap">${u ? esc(u.h.hito) : 'Sin hitos'}</div>
    <div class="text-xs text-slate-600 whitespace-nowrap">${u ? fdate(u.fecha) : (r.fecha_envio_oc ? 'OC ' + fdate(r.fecha_envio_oc) : '')}${ev.sig ? ' → ' + esc(ev.sig.hito) : ''}</div>
    <div class="mt-0.5">${badgeEstanc(ev)}</div>`;
}
const NIVEL_ORDEN = { atrasada: 0, sin_actualizar: 2, ok: 3, sin_fecha: 3, cerrada: 4 };
function sortRows(rows, modo) {
  const ref = r => etaRef(r) || '9999';
  const num = (a, b) => (poNum(b) - poNum(a)) || String(b.numero_po).localeCompare(String(a.numero_po), 'es', { numeric: true });
  if (modo === 'eta') return rows.sort((a, b) => ref(a).localeCompare(ref(b)) || num(a, b));
  if (modo === 'reciente') return rows.sort(num);
  // Atención: vencidas, luego atrasadas (más días sobre el límite primero), luego sin actualizar, luego por ETA
  const exceso = r => r._est.umbral != null && r._est.dias != null ? r._est.dias - r._est.umbral : 0;
  return rows.sort((a, b) => (b._venc - a._venc) || (NIVEL_ORDEN[a._est.nivel] - NIVEL_ORDEN[b._est.nivel]) || (exceso(b) - exceso(a)) || ref(a).localeCompare(ref(b)) || num(a, b));
}
function clearFilters() {
  ['fSearch', 'fResponsable', 'fProveedor', 'fPrioridad', 'fEstado'].forEach(id => { $(id).value = ''; });
  ['fTodas', 'fSoloVencidas', 'fSoloAtrasadas'].forEach(id => { $(id).checked = false; });
  renderList();
}
function renderList() {
  const q = $('fSearch').value.trim().toLowerCase();
  const fr = $('fResponsable').value, fp = $('fProveedor').value, fpr = $('fPrioridad').value, fe = $('fEstado').value;
  const todas = $('fTodas').checked || CERRADOS.includes(fe), soloV = $('fSoloVencidas').checked, soloA = $('fSoloAtrasadas').checked;
  const rows = ($('fOcultas') && $('fOcultas').checked ? S.todas : S.rows).filter(r =>
    (todas || !CERRADOS.includes(r._estado)) && (!fr || r.responsable_id === fr) && (!fp || proveedorIdsDe(r).has(fp)) &&
    (!fpr || r.prioridad === fpr) && (!fe || r._estado === fe) && (!soloV || r._venc) && (!soloA || r._est.nivel === 'atrasada') &&
    (!q || [r.numero_po, r.proveedor, proveedorTxt(r), ...originalesDe(r).flatMap(o => [o.proveedor, o.numero_po]), r.embarcador, r.observaciones, r.consolidada_con, matText(r)].some(x => (x || '').toLowerCase().includes(q))));
  sortRows(rows, $('fOrden').value);
  $('listCount').textContent = `${rows.length} PO mostradas`;
  setTimeout(consBarUpdate, 0);
  $('listBody').innerHTML = rows.length ? rows.map(r => `
    <tr class="row-link hover:bg-slate-50 cursor-pointer ${r._venc ? 'row-vencida' : ''} ${S.sel.has(r.id) ? 'cons-sel' : ''} ${r._cons ? 'cons-oculta' : ''}" data-id="${esc(r.id)}" tabindex="0" aria-label="Abrir PO ${esc(r.numero_po)}">
      <td class="px-2 py-2.5 cons-cell">${CERRADOS.includes(r._estado) || r._cons ? '' : `<input type="checkbox" data-sel="${esc(r.id)}" class="rounded" ${S.sel.has(r.id) ? 'checked' : ''} aria-label="Seleccionar la PO ${esc(r.numero_po)} para consolidar">`}</td>
      <td class="px-3 py-2.5 font-bold text-slate-900 min-w-[110px] max-w-[160px] break-words">${r._venc ? '<span class="text-rose-600 text-xs" title="Vencida">⚠</span> ' : ''}${esc(r.numero_po)}<div class="mt-1 font-normal">${badgePrio(r.prioridad)}</div>${r._cons ? `<div class="text-xs font-semibold text-indigo-700">${esc(r.consolidada_con)}</div>` : ''}${r._nac ? '<div class="mt-1 font-normal">' + nacChipHtml(r) + '</div>' : ''}</td>
      <td class="px-3 py-2.5 min-w-[180px] max-w-[260px]"><div class="font-medium text-slate-800 text-xs sm:text-sm">${esc(proveedorTxt(r))}</div><div class="text-xs text-slate-500">${esc(r.pais || '')}</div>${matSummary(r)}</td>
      <td class="px-3 py-2.5 text-slate-700">${esc(r.responsable || '—')}</td>
      <td class="px-3 py-2.5 whitespace-nowrap">${badgeEstado(r._estado)}${CERRADOS.includes(r._estado) ? '' : (retrasoChip(r) ? '<div class="mt-1">' + retrasoChip(r) + '</div>' : '') + pagosMini(r)}</td>
      <td class="px-3 py-2.5 text-xs">${hitoActualHtml(r)}</td>
      <td class="px-3 py-2.5 whitespace-nowrap text-slate-700"><div title="ETA estimada FPK">${etaListaHtml(r)}</div><div class="text-xs text-slate-600" title="ETA según OC">OC ${fdate(r.eta_segun_oc)}</div></td>
      <td class="px-3 py-2.5 text-slate-600"><div>${esc(r.embarcador || '—')}</div>${r.tipo_carga ? `<span class="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-semibold text-slate-600">${esc(r.tipo_carga)}</span>` : ''}</td>
      <td class="px-3 py-2.5 whitespace-nowrap text-xs">${diasVsEta(r)}</td>
    </tr>`).join('')
    : `<tr><td colspan="9" class="px-4 py-10 text-center text-slate-600">No hay PO con esos filtros. <button type="button" class="ml-2 text-blue-700 font-semibold underline" data-clear>Limpiar filtros</button></td></tr>`;
}

// ------------------------------------------------------------------ detalle
function openDetail(id) {
  S.current = S.todas.find(r => r.id === id) || null;
  renderDetail(); showTab('detail');
}
const ETA_BASE_CORTA = { 'Llegada a puerto (real)': 'puerto', 'ETA puerto': 'ETA puerto', 'Embarque (real)': 'embarque', 'Salida estimada': 'salida est.', 'Llegada real a Firplak': 'real' };
function etaListaHtml(r) {
  const e = r._eta || etaCalcDe(r);
  if (!e.fecha) return '—';
  const tag = e.sinRegla ? 'guardada' : (ETA_BASE_CORTA[e.base] || '') + (e.porEmbarque ? ' (emb.)' : '');
  return `<span title="${esc(e.txt)}">${fdate(e.fecha)}</span> <span class="text-xs ${e.sinRegla ? 'text-amber-700' : 'text-slate-500'}">${esc(tag)}</span>`;
}
function retrasoChip(r) { const e = r._eta || etaCalcDe(r); return e.retraso ? `<span class="d-chip roja" title="${esc(e.txt)}">⚓ ${e.retrasoTxt}: ${e.retraso} d</span>` : ''; }
function etaDetalleHtml(r) {
  const e = r._eta || etaCalcDe(r);
  const sub = t => `<div class="text-xs text-slate-600 font-normal">${t}</div>`;
  if (e.sinRegla) return (e.fecha ? fdate(e.fecha) + ' <span class="text-xs text-amber-700 font-normal">(guardada)</span>' : '—') + sub('Sin regla / falta dato: ' + esc(e.motivo));
  return fdate(e.fecha) + sub('Calculada desde: ' + esc(e.txt) + (e.de ? ` · fechas de la consolidada ${esc(e.de)}` : ''));
}
function fieldDisplay(f, r) {
  const v = r[f.k];
  switch (f.t) {
    case 'proveedor': return esc(proveedorTxt(r));
    case 'responsable': return esc(r.responsable || '—');
    case 'date': return f.k === 'eta_estimada_fpk' ? etaDetalleHtml(r) : fdate(v);
    case 'number': return f.k === 'valor_po' ? fusd(v) : fnum(v, 3);
    case 'bool': return v ? '<span class="text-emerald-700">✓ Sí</span>' : '<span class="text-slate-500">No</span>';
    case 'computed': return v == null ? '<span class="text-slate-600">— (falta llegada a Firplak)</span>' : `${v} días <span class="text-xs text-slate-600 font-normal">(calculado: llegada a Firplak − envío OC)</span>`;
    case 'materiales': return matTable(r);
    case 'pagos': return pagosTablaHtml(pagosReg(r));
    case 'select': return f.k === 'estado_eta' ? badgeEstado(v) : f.k === 'prioridad' ? badgePrio(v) : esc(v || '—');
    default: return v ? esc(v) : '—';
  }
}
function renderDetail() {
  const r = S.current;
  $('detailEmpty').classList.toggle('hidden', !!r); $('detailContent').classList.toggle('hidden', !r);
  if (!r) return;
  $('dPo').textContent = r.numero_po; $('dProveedor').textContent = proveedorTxt(r); $('dPais').textContent = r.pais || '—';
  $('dEstado').innerHTML = badgeEstado(r._estado) + (r.estado_eta && r.estado_eta !== r._estado ? ` <span class="text-xs text-slate-600" title="El estado se calcula con las fechas; el valor manual queda como respaldo">(manual: ${esc(r.estado_eta)})</span>` : '');
  $('dPrioridad').innerHTML = badgePrio(r.prioridad);
  $('dVencida').innerHTML = (r._venc ? badgeVencida() : '') + ' ' + badgeEstanc(r._est);
  const lt = r.leadtime_real_dias;
  $('dLeadBadge').innerHTML = `
    <div class="text-xs uppercase tracking-wider text-slate-600 font-bold">Tiempo total</div>
    <div class="text-xl font-extrabold text-slate-900">${lt == null ? '—' : lt + ' d'}</div>
    <div class="text-xs ${r.llego_a_tiempo === true ? 'text-emerald-700' : r.llego_a_tiempo === false ? 'text-rose-700' : 'text-slate-600'} font-semibold">
      ${r.llego_a_tiempo === true ? `A tiempo frente a ETA OC (${r.dias_vs_eta_oc} d)` : r.llego_a_tiempo === false ? `Tarde frente a ETA OC (+${r.dias_vs_eta_oc} d)` : 'Sin llegada a Firplak'}</div>`;
  ['stepper', 'stepperWarn', 'dLeadBadge', 'pagos', 'historial'].forEach(id => { const e = $(id), alm = $('dAlmacen'); if (e && alm && e.parentElement !== alm) alm.appendChild(e); });
  if (S.fichaPo !== r.id) { Object.keys(D_OPEN).forEach(k => delete D_OPEN[k]); S.fichaPo = r.id; }
  renderStepper(r); renderPagos(r); renderHistorial(r);
  renderFichaNueva(r);
  nacMontarFicha(r);
  desconsBoton(r);
  $('dMeta').textContent = `Creada: ${r.created_at ? new Date(r.created_at).toLocaleString('es-CO', { timeZone: 'America/Bogota' }) : '—'} · Última edición: ${r.updated_at ? new Date(r.updated_at).toLocaleString('es-CO', { timeZone: 'America/Bogota' }) : '—'} (hora Bogotá)`;
  icons();
}
// Tiempos del vaciado: una sola fecha por importación. En nacionalizaciones parciales, vaciado → pago se mide por cada lote activo.
function tiemposVaciado(r, lotes) {
  const v = r.fecha_vaciado || null;
  const valid = x => !!x && !String(x).startsWith('invalida:');
  const activos = nacActivos(lotes);
  const item = (lote, pago) => {
    const p = valid(pago) ? pago : null;
    return { lote, pago: p, dias: valid(v) && p ? ddiff(p, v) : null };
  };
  const pagos = activos.length ? activos.map(l => item(l.orden, l.fecha_pago_impuestos)) : [item(null, r.fecha_pago_impuestos)];
  return { llegada: valid(v) && valid(r.fecha_llegada_puerto) ? ddiff(v, r.fecha_llegada_puerto) : null, pagos, porLotes: activos.length > 0 };
}
function avisosVaciadoLotes(obj, lotes) {
  const w = [], v = obj && obj.fecha_vaciado;
  if (!v || String(v).startsWith('invalida:')) return w;
  nacActivos(lotes).forEach(l => {
    const p = l.fecha_pago_impuestos;
    if (p && !String(p).startsWith('invalida:') && p < v)
      w.push('«Pago de impuestos» del lote ' + l.orden + ' (' + fdate(p) + ') es anterior a «Vaciado / desconsolidación» (' + fdate(v) + ').');
  });
  return w;
}
function orderWarnings(obj) {
  const w = []; let prev = null;
  HITOS.forEach(h => {
    const v = obj[h.k]; if (!v) return;
    if (prev && v < prev.v) w.push(`«${h.hito}» (${fdate(v)}) es anterior a «${prev.h.hito}» (${fdate(prev.v)}).`);
    if (!prev || v >= prev.v) prev = { h, v };
  });
  return w;
}
function renderStepper(r) {
  const filled = HITOS.map(h => !!r[h.k]);
  const last = filled.lastIndexOf(true);
  const closed = CERRADOS.includes(estadoPor(r));
  const nextIdx = closed ? -1 : filled.indexOf(false, Math.max(0, last));
  let prevDate = r.fecha_envio_oc;
  const cards = HITOS.map((h, i) => {
    const v = r[h.k], done = !!v, isNext = i === nextIdx, isLast = i === last && !closed;
    const gap = done && prevDate ? ddiff(v, prevDate) : null;
    if (done) prevDate = v;
    const cls = isLast ? 'bg-blue-50/70 border-blue-400 ring-2 ring-blue-300 ring-offset-1'
      : done ? 'bg-emerald-50/50 border-emerald-300' : isNext ? 'bg-white border-dashed border-blue-300 shadow-sm' : 'bg-slate-50/60 border-slate-200 opacity-60';
    const tag = isLast ? 'Último' : done ? 'Hecho' : isNext ? 'Siguiente' : 'Pendiente';
    const tagCls = isLast ? 'text-blue-700 font-bold' : done ? 'text-emerald-700' : isNext ? 'text-blue-600' : 'text-slate-600';
    return `<div class="p-3 rounded-xl border flex flex-col justify-between ${cls}">
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${done ? (isLast ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white') : isNext ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-500'}">${done && !isLast ? '✓' : i + 1}</span>
          <span class="text-xs font-semibold ${tagCls}">${tag}</span>
        </div>
        <h4 class="text-xs font-bold text-slate-800 leading-snug">${esc(h.hito)}</h4>
      </div>
      <div class="mt-3 pt-2 border-t border-slate-200/60 text-xs">
        ${done ? `<div class="text-slate-700 font-medium">${fdate(v)}</div>${r[h.k + '_fuente'] && r[h.k + '_fuente'] !== 'manual' ? `<div class="text-xs text-slate-600">${esc(fuenteTxt(r[h.k + '_fuente']))}</div>` : ''}<div class="text-xs ${gap < 0 ? 'text-rose-600 font-bold' : 'text-slate-500'}">${gap === null ? '' : (i === 0 ? 'desde OC: ' : '') + (gap >= 0 ? '+' : '') + gap + ' d'}</div>`
        : `<span class="text-slate-600 italic">${isNext ? 'Por registrar' : 'En espera'}</span>`}
      </div></div>`;
  }).join('');
  let tiempos = '';
  if (r.fecha_vaciado) {
    const t = tiemposVaciado(r, nacLista(r));
    const ds = d => d === null ? '<span class="text-slate-500">sin dato</span>' : '<b class="' + (d < 0 ? 'text-rose-600' : 'text-slate-800') + '">' + d + ' d</b>';
    const pagos = t.pagos.map(p => (p.lote !== null ? 'Lote ' + esc(p.lote) + ': ' : '') + ds(p.dias) + (p.lote !== null && p.pago ? ' (' + fdate(p.pago) + ')' : '')).join(' · ');
    tiempos = '<div id="tiemposVaciado" class="mt-3 p-3 rounded-xl border text-xs text-slate-600" style="display:flex;flex-wrap:wrap;gap:8px 24px;border-color:#e2e8f0;background:#f8fafc"><div>Llegada a puerto → vaciado: ' + ds(t.llegada) + '</div><div>Vaciado → pago de impuestos: ' + pagos + '</div></div>';
  }
  $('stepper').innerHTML = `<div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 stepper-10 gap-3">${cards}</div>`;
  $('stepper').insertAdjacentHTML('beforeend', tiempos);
  const w = [...orderWarnings(r), ...avisosVaciadoLotes(r, nacLista(r))];
  $('stepperWarn').classList.toggle('hidden', !w.length);
  $('stepperWarn').innerHTML = w.length ? '<strong>Fechas fuera de orden:</strong> ' + w.map(esc).join(' ') : '';
}

// Factura radicada por PO original (PO consolidada): una línea por original con su casilla Sí/No y su fecha; se guarda en cada fila original.
function facturaOrigEditorHtml(orig, donde) {
  return `<div class="fact-orig" data-fact-donde="${donde}">
    <div class="text-xs text-slate-600 mb-1.5">PO consolidada: cada PO original conserva su propia casilla y fecha de factura radicada. Los cambios se guardan en cada PO original.</div>
    <table class="mat-tbl fact-orig-tbl"><thead><tr><th>PO original</th><th>Proveedor</th><th>Factura radicada</th><th>Fecha de radicación</th></tr></thead><tbody>${orig.map(o => `<tr data-fact-orig="${esc(o.id)}">
      <td class="mono">${esc(o.numero_po)}</td><td class="text-xs">${esc(o.proveedor || '—')}</td>
      <td><select class="inp" data-fo="rad" aria-label="Factura radicada de la PO ${esc(o.numero_po)}"><option value="false"${o.factura_radicada ? '' : ' selected'}>No</option><option value="true"${o.factura_radicada ? ' selected' : ''}>Sí</option></select></td>
      <td><input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off" data-fecha class="inp" data-fo="fecha" aria-label="Fecha de factura radicada de la PO ${esc(o.numero_po)}" value="${o.factura_radicada_fecha ? fdate(o.factura_radicada_fecha) : ''}">${o.factura_radicada_fecha_fuente ? `<div class="text-xs text-slate-500 mt-0.5">${esc(fuenteTxt(o.factura_radicada_fecha_fuente))}</div>` : ''}</td>
    </tr>`).join('')}</tbody></table>
    ${donde === 'ficha' ? `<div class="flex items-center gap-3 mt-2 flex-wrap"><button type="button" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold" data-fact-guardar>Guardar facturas de las POs originales</button><span class="text-xs text-slate-600" data-fact-msg role="status"></span></div>` : ''}
  </div>`;
}
// Lee el editor y arma los cambios por PO original (solo lo que cambió). No escribe nada.
function facturaOrigLeer(box) {
  const cambios = [], errs = [];
  if (!box) return { cambios, errs };
  [...box.querySelectorAll('tr[data-fact-orig]')].forEach(tr => {
    const o = S.todas.find(x => x.id === tr.dataset.factOrig); if (!o) return;
    const rad = tr.querySelector('[data-fo="rad"]').value === 'true', ft = tr.querySelector('[data-fo="fecha"]').value.trim();
    const body = {};
    if (rad !== (o.factura_radicada === true)) body.factura_radicada = rad;
    let fecha = null;
    if (ft) { fecha = parseFecha(ft); if (!fecha) { errs.push(`PO ${o.numero_po}: escribe la fecha de factura radicada como dd/mm/aaaa.`); tr.querySelector('[data-fo="fecha"]').classList.add('err'); return; } }
    tr.querySelector('[data-fo="fecha"]').classList.remove('err');
    if ((fecha || null) !== (o.factura_radicada_fecha || null)) { body.factura_radicada_fecha = fecha; body.factura_radicada_fecha_fuente = fecha ? 'manual' : null; }
    if (Object.keys(body).length) { body.updated_at = new Date().toISOString(); cambios.push({ id: o.id, numero_po: o.numero_po, body }); }
  });
  return { cambios, errs };
}
async function facturaOrigGuardarFicha(btn) {
  const box = btn.closest('.fact-orig'), msg = box.querySelector('[data-fact-msg]');
  if (S.testMode) { toast('Copia de prueba: guardar está deshabilitado. Nada se guardó.', false); return; }
  const { cambios, errs } = facturaOrigLeer(box);
  if (errs.length) { msg.textContent = errs.join(' '); return; }
  if (!cambios.length) { msg.textContent = 'No hay cambios en las facturas de las POs originales.'; return; }
  btn.disabled = true;
  try {
    for (const c of cambios) {
      const upd = await api('importaciones?id=eq.' + encodeURIComponent(c.id), { method: 'PATCH', body: c.body });
      if (Array.isArray(upd) && !upd.length) throw new Error(`No se actualizó la PO ${c.numero_po} (¿permisos?).`);
    }
    toast(`Factura radicada actualizada en ${cambios.map(c => 'PO ' + c.numero_po).join(', ')}.`);
    await loadAll();
  } catch (e) { msg.textContent = 'No se pudo guardar: ' + friendlyError(e); }
  finally { btn.disabled = false; }
}

// Fecha envío OC y fecha bodega origen por PO original (PO consolidada): una línea por original; se guarda en cada fila original.
function fechasOrigEditorHtml(orig, donde, ref) {
  const lista = [...orig].sort((a, b) => ordenPo(a.numero_po, b.numero_po));
  return `<div class="fact-orig fechas-orig" data-fechas-donde="${donde}">
    <div class="text-xs text-slate-600 mb-1.5">PO consolidada: cada PO original conserva su propia fecha de envío OC y de bodega en origen. Los cambios se guardan en cada PO original.</div>
    <table class="mat-tbl fact-orig-tbl"><thead><tr><th>PO original</th><th>Proveedor</th><th>Fecha envío OC</th><th>Fecha bodega origen</th></tr></thead><tbody>${lista.map(o => `<tr data-fechas-orig="${esc(o.id)}">
      <td class="mono">${esc(o.numero_po)}</td><td class="text-xs">${esc(o.proveedor || '—')}</td>
      <td><input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off" data-fecha class="inp" data-fe="envio" aria-label="Fecha envío OC de la PO ${esc(o.numero_po)}" value="${o.fecha_envio_oc ? fdate(o.fecha_envio_oc) : ''}"></td>
      <td><input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off" data-fecha class="inp" data-fe="bodega" aria-label="Fecha bodega origen de la PO ${esc(o.numero_po)}" value="${o.fecha_bodega_origen ? fdate(o.fecha_bodega_origen) : ''}">${o.fecha_bodega_origen_fuente ? `<div class="text-xs text-slate-500 mt-0.5">${esc(fuenteTxt(o.fecha_bodega_origen_fuente))}</div>` : ''}</td>
    </tr>`).join('')}</tbody></table>
    ${ref ? `<div class="text-xs text-slate-600 mt-1.5 fechas-ref">Referencia guardada en la consolidada: envío OC <b>${ref.fecha_envio_oc ? fdate(ref.fecha_envio_oc) : 'sin fecha'}</b> · bodega origen <b>${ref.fecha_bodega_origen ? fdate(ref.fecha_bodega_origen) : 'sin fecha'}</b>. Se usa para el tiempo total (llegada a Firplak − envío OC) y los avisos; al guardar las fechas de las originales se recalcula: envío OC = la más temprana; bodega origen = la más tardía si todas llegaron.</div>` : ''}
    ${donde === 'ficha' ? `<div class="flex items-center gap-3 mt-2 flex-wrap"><button type="button" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold" data-fechas-guardar>Guardar fechas de las POs originales</button><span class="text-xs text-slate-600" data-fechas-msg role="status"></span></div>` : ''}
  </div>`;
}
// Lee el editor de fechas y arma los cambios por PO original (solo lo que cambió). No escribe nada.
function fechasOrigLeer(box) {
  const cambios = [], errs = [], nuevos = new Map();
  if (!box) return { cambios, errs, nuevos };
  [...box.querySelectorAll('tr[data-fechas-orig]')].forEach(tr => {
    const o = S.todas.find(x => x.id === tr.dataset.fechasOrig); if (!o) return;
    const body = {}, nuevo = { fecha_envio_oc: o.fecha_envio_oc || null, fecha_bodega_origen: o.fecha_bodega_origen || null };
    [['envio', 'fecha_envio_oc', 'Fecha envío OC'], ['bodega', 'fecha_bodega_origen', 'Fecha bodega origen']].forEach(([d, k, lab]) => {
      const el = tr.querySelector(`[data-fe="${d}"]`), t = el.value.trim();
      let v = null;
      if (t) { v = parseFecha(t); if (!v) { errs.push(`PO ${o.numero_po}: escribe la ${lab.toLowerCase()} como dd/mm/aaaa.`); el.classList.add('err'); return; } }
      el.classList.remove('err');
      nuevo[k] = v;
      if ((v || null) !== (o[k] || null)) { body[k] = v; if (k === 'fecha_bodega_origen') body.fecha_bodega_origen_fuente = v ? 'manual' : null; }
    });
    nuevos.set(o.id, nuevo);
    if (Object.keys(body).length) { body.updated_at = new Date().toISOString(); cambios.push({ id: o.id, numero_po: o.numero_po, body }); }
  });
  return { cambios, errs, nuevos };
}
// Recalcula la referencia de la consolidada con las fechas (nuevas) de sus originales. Devuelve solo lo que cambia.
function fechasRefCambios(cons, orig, nuevos) {
  const lista = orig.map(o => ({ ...o, ...(nuevos && nuevos.get(o.id) ? nuevos.get(o.id) : {}) }));
  const ref = fechasRefConsolidada(lista), body = {};
  if ((ref.fecha_envio_oc || null) !== (cons.fecha_envio_oc || null)) body.fecha_envio_oc = ref.fecha_envio_oc;
  if ((ref.fecha_bodega_origen || null) !== (cons.fecha_bodega_origen || null)) { body.fecha_bodega_origen = ref.fecha_bodega_origen; body.fecha_bodega_origen_fuente = ref.fecha_bodega_origen ? 'manual' : null; }
  return body;
}
async function fechasOrigGuardarFicha(btn) {
  const box = btn.closest('.fechas-orig'), msg = box.querySelector('[data-fechas-msg]'), cons = S.current;
  if (S.testMode) { toast('Copia de prueba: guardar está deshabilitado. Nada se guardó.', false); return; }
  const { cambios, errs, nuevos } = fechasOrigLeer(box);
  if (errs.length) { msg.textContent = errs.join(' '); return; }
  if (!cambios.length) { msg.textContent = 'No hay cambios en las fechas de las POs originales.'; return; }
  btn.disabled = true;
  try {
    for (const c of cambios) {
      const upd = await api('importaciones?id=eq.' + encodeURIComponent(c.id), { method: 'PATCH', body: c.body });
      if (Array.isArray(upd) && !upd.length) throw new Error(`No se actualizó la PO ${c.numero_po} (¿permisos?).`);
    }
    const rb = cons ? fechasRefCambios(cons, originalesDe(cons), nuevos) : {};
    if (cons && Object.keys(rb).length) {
      rb.updated_at = new Date().toISOString();
      const upd = await api('importaciones?id=eq.' + encodeURIComponent(cons.id), { method: 'PATCH', body: rb });
      if (Array.isArray(upd) && !upd.length) throw new Error(`No se actualizó la referencia de la PO ${cons.numero_po} (¿permisos?).`);
    }
    toast(`Fechas actualizadas en ${cambios.map(c => 'PO ' + c.numero_po).join(', ')}.`);
    await loadAll();
  } catch (e) { msg.textContent = 'No se pudo guardar: ' + friendlyError(e); }
  finally { btn.disabled = false; }
}

// ------------------------------------------------------------------ formulario
function inputHtml(f) {
  const id = 'in_' + f.k, base = 'class="inp" id="' + id + '" name="' + f.k + '"';
  const req = f.req ? ' <span class="text-rose-500">*</span>' : '';
  let ctl;
  switch (f.t) {
    case 'proveedor': ctl = `<select ${base}><option value="">— Escoge el proveedor —</option>${S.proveedores.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)}${p.pais ? ' · ' + esc(p.pais) : ''}</option>`).join('')}</select>`; break;
    case 'responsable': ctl = `<select ${base}><option value="">— Sin asignar —</option>${S.responsables.map(r => `<option value="${esc(r.id)}">${esc(r.nombre)}</option>`).join('')}</select><div id="respHint" class="text-xs text-slate-600 mt-1"></div>`; break;
    case 'select': ctl = `<select ${base}>${f.blank ? '<option value="">—</option>' : ''}${f.opts.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`; break;
    case 'bool': ctl = `<select ${base}><option value="false">No</option><option value="true">Sí</option></select>`; break;
    case 'date': ctl = f.calc ? `<input type="text" readonly tabindex="-1" class="inp eta-ro" id="${id}" name="${f.k}" aria-describedby="etaCalcHint">` : `<input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off" data-fecha ${base}>`; break;
    case 'number': ctl = `<input type="number" min="0" step="${f.step}" ${base}>`; break;
    case 'textarea': ctl = `<textarea rows="3" ${base}></textarea>`; break;
    case 'materiales': ctl = `${ocLoaderHtml()}<div id="${id}" class="mat-editor"><div class="mat-row mat-head"><span>Código SAP</span><span>Descripción</span><span>Cantidad</span><span>Unidad</span><span></span></div><div class="mat-rows"></div><button type="button" class="mat-add" id="btnMatAdd">+ Agregar línea</button></div>`; break;
    case 'pagos': { const conPo = pagosPosForm().length > 0; ctl = `<div id="${id}" class="pagos-editor${conPo ? ' pagos-con-po' : ''}"><div class="pago-row pago-head">${conPo ? '<span>PO</span>' : ''}<span>Fecha de pago</span><span>Concepto</span><span>Valor o %</span><span>Unidad</span><span>Nota (opcional)</span><span></span></div><div class="pago-rows"></div><button type="button" class="mat-add" id="btnPagoAdd">+ Agregar pago</button>${conPo ? '<div class="pago-po-hint">PO consolidada: escoge en cada pago la PO original a la que corresponde. Sin PO, el pago no cuenta para quitar la alerta de esa PO.</div>' : ''}</div>`; break; }
    case 'computed': ctl = `<div class="inp bg-slate-100 text-slate-500" id="${id}">Se calcula solo: llegada a Firplak − envío OC</div>`; break;
    default: ctl = `<input type="text" ${base} ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.list ? `list="dl_${f.k}"` : ''}>${f.list ? `<datalist id="dl_${f.k}">${f.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}`;
  }
  const wide = (f.t === 'textarea' || f.t === 'materiales' || f.t === 'pagos') ? 'md:col-span-2 lg:col-span-4' : f.t === 'proveedor' ? 'md:col-span-2' : '';
  if (f.k === 'eta_estimada_fpk') ctl += '<div id="etaCalcHint" class="eta-hint" aria-live="polite"></div>';
  return `<div class="${wide}"><label class="lbl" for="${id}">${esc(f.label)}${req}</label>${ctl}</div>`;
}
function buildForm() {
  $('poForm').innerHTML = SECTIONS.map(([s, title, ic]) => `
    <div><div class="sec-title"><i data-lucide="${ic}" class="w-3.5 h-3.5"></i>${esc(title)}</div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">${FIELDS.filter(f => f.sec === s).map(inputHtml).join('')}</div></div>`).join('');
  $('in_proveedor_id').addEventListener('change', onProveedorChange);
  $('btnPagoAdd').addEventListener('click', () => $('in_pagos').querySelector('.pago-rows').insertAdjacentHTML('beforeend', pagoRowHtml({})));
  $('in_pagos').addEventListener('click', e => { if (e.target.closest('.pago-del')) e.target.closest('.pago-row').remove(); });
  $('btnMatAdd').addEventListener('click', () => $('in_materiales').querySelector('.mat-rows').insertAdjacentHTML('beforeend', matRowHtml()));
  $('in_materiales').addEventListener('click', e => { if (e.target.closest('.mat-del')) { e.target.closest('.mat-row').remove(); nacMatRefrescar(); } });
  ocInit();
  const note = $('provFallbackNote');
  note.classList.toggle('hidden', !S.provFallback);
  note.textContent = S.provFallback ? 'Aviso: la llave actual no puede leer la tabla de proveedores (proveedores_impo). La lista de proveedores se arma desde las PO cargadas y el responsable sugerido es el de la PO más reciente de cada proveedor; revísalo antes de guardar.' : '';
  icons();
}
function onProveedorChange() {
  const p = S.proveedores.find(x => x.id === $('in_proveedor_id').value);
  if (!S.editing && p) {
    $('in_responsable_id').value = p.responsable_id || '';
    const n = S.responsables.find(r => r.id === p.responsable_id);
    $('respHint').textContent = n ? `Asignado por reparto: ${n.nombre}${S.provFallback ? ' (estimado)' : ''}. Puedes cambiarlo.` : '';
  }
}
// ETA Firplak en el formulario: siempre la calculada (no se escribe a mano). Se recalcula con cada cambio de fechas, tipo de carga o proveedor.
function etaSync() {
  const el = $('in_eta_estimada_fpk'), hint = $('etaCalcHint'); if (!el || !hint) return;
  const g = k => { const x = $('in_' + k); return x ? (parseFecha(x.value) || null) : null; };
  const o = { fecha_llegada_firplak: g('fecha_llegada_firplak'), fecha_llegada_puerto: g('fecha_llegada_puerto'), fecha_salida_puerto: g('fecha_salida_puerto'), fecha_levante: g('fecha_levante'), eta_puerto: g('eta_puerto'), fecha_embarque: g('fecha_embarque'),
    fecha_estimada_salida: g('fecha_estimada_salida'), tipo_carga: $('in_tipo_carga').value, eta_estimada_fpk: S.editing ? S.editing.eta_estimada_fpk : null };
  const prov = $('in_proveedor_id').value, pais = prov ? paisDe(prov, S.editing) : null;
  const e = etaDinamica(o, pais);
  const v = e.fecha ? fdate(e.fecha) : '';
  if (el.value !== v) el.value = v;
  el.classList.toggle('eta-auto', !!v && !e.sinRegla);
  const h = (e.sinRegla ? `<b>Sin regla / falta dato</b>: ${esc(e.motivo)}${e.fecha ? ' Se deja la ETA guardada.' : ''}` : `<b>Calculada</b>: ${esc(e.txt)}`) + (e.retraso ? ` <span class="eta-nota">${e.retrasoTxt}: ${e.retraso} d.</span>` : '');
  if (hint.innerHTML !== h) hint.innerHTML = h;
}
// Pagos de una PO consolidada: POs originales que se pueden escoger en cada línea (vacío si la PO que se edita no es consolidada).
function pagosPosForm() { return S.editing ? originalesDe(S.editing).map(o => String(o.numero_po).trim()) : []; }
function pagoRowHtml(p) {
  const pos = pagosPosForm(), cur = String(p.po || '').trim();
  // Si el pago trae una PO que no es de las originales, se muestra igual para que se pueda corregir.
  const lista = cur && !pos.includes(cur) ? [...pos, cur] : pos;
  const poSel = pos.length ? `<select class="inp" data-p="po" aria-label="PO del pago"><option value="">— Escoge la PO —</option>${lista.map(o => `<option value="${esc(o)}"${o === cur ? ' selected' : ''}>${esc(o)}${pos.includes(o) ? '' : ' (no es de esta consolidada)'}</option>`).join('')}</select>` : '';
  const opt = (arr, v, blank) => (blank ? '<option value="">—</option>' : '') + arr.map(o => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('');
  return `<div class="pago-row" data-po="${esc(p.po || '')}" data-fuente="${esc(p.fuente || '')}">${poSel}
    <input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off" data-fecha class="inp" data-p="fecha" aria-label="Fecha de pago" value="${p.fecha ? fdate(p.fecha) : ''}">
    <select class="inp" data-p="concepto" aria-label="Concepto">${opt(CONCEPTOS_PAGO, p.concepto, true)}</select>
    <input type="number" min="0" step="any" class="inp" data-p="valor" aria-label="Valor o porcentaje" value="${p.valor === null || p.valor === undefined ? '' : esc(p.valor)}">
    <select class="inp" data-p="unidad" aria-label="Unidad">${opt(UNIDADES_PAGO, p.unidad || (p.valor != null ? 'USD' : ''), true)}</select>
    <input type="text" class="inp" data-p="nota" aria-label="Nota" placeholder="${p.po ? 'PO ' + esc(p.po) : 'Opcional'}" value="${esc(p.nota || '')}">
    <button type="button" class="mat-del pago-del" aria-label="Quitar este pago" title="Quitar este pago">✕</button>${!pos.length && p.po ? `<span class="pago-po">PO ${esc(p.po)}</span>` : ''}
  </div>`;
}
function pagosSetEditor(list) { const box = $('in_pagos'); if (box) box.querySelector('.pago-rows').innerHTML = (list || []).map(pagoRowHtml).join(''); }
function pagosReadEditor() {
  return [...document.querySelectorAll('#in_pagos .pago-row[data-po]')].map(el => {
    const g = k => el.querySelector(`[data-p="${k}"]`).value.trim();
    const f = g('fecha'), v = g('valor'), selPo = el.querySelector('[data-p="po"]'), po = selPo ? selPo.value.trim() : el.dataset.po, fu = el.dataset.fuente;
    const o = { fecha: f === '' ? null : (parseFecha(f) ?? 'invalida:' + f), concepto: g('concepto') || null, valor: v === '' ? null : Number(v), unidad: v === '' ? null : (g('unidad') || 'USD'), nota: g('nota') || null };
    if (po) o.po = po; if (fu) o.fuente = fu;
    return o;
  }).filter(x => x.fecha || x.concepto || x.valor !== null || x.nota);
}
// En una PO consolidada, los campos únicos de factura se reemplazan por una línea por PO original.
function facturaOrigMontarForm(row) {
  const orig = originalesDe(row); if (!orig.length) return;
  ['factura_radicada', 'factura_radicada_fecha'].forEach(k => { const el = $('in_' + k); if (el) { el.disabled = true; el.closest('div').classList.add('hidden'); } });
  const ancla = $('in_factura_radicada')?.closest('div'); if (!ancla) return;
  ancla.insertAdjacentHTML('beforebegin', `<div class="md:col-span-2 lg:col-span-4" id="factOrigForm"><div class="lbl">Factura radicada por PO original</div>${facturaOrigEditorHtml(orig, 'form')}</div>`);
  ['fecha_envio_oc', 'fecha_bodega_origen'].forEach(k => { const el = $('in_' + k); if (el) { el.disabled = true; el.closest('div').classList.add('hidden'); } });
  const anclaF = $('in_fecha_envio_oc')?.closest('div');
  if (anclaF) anclaF.insertAdjacentHTML('beforebegin', `<div class="md:col-span-2 lg:col-span-4" id="fechasOrigForm"><div class="lbl">Fecha envío OC y fecha bodega origen por PO original</div>${fechasOrigEditorHtml(orig, 'form', row)}</div>`);
  const pv = $('in_proveedor_id')?.closest('div');
  if (pv && esMultiProveedor(row)) {
    // Consolidada de varios proveedores: se muestran todos en solo lectura; el proveedor guardado se conserva oculto.
    const txt = `<div class="inp bg-slate-100 text-slate-700" id="provConsTexto" style="height:auto;min-height:40px;overflow-wrap:anywhere">${esc(proveedorTxt(row))}</div>`;
    $('in_proveedor_id').outerHTML = `${txt}<input type="hidden" id="in_proveedor_id" name="proveedor_id" value="${esc(row.proveedor_id)}">`;
    const lbl = pv.querySelector('label'); if (lbl) lbl.removeAttribute('for');
    pv.insertAdjacentHTML('beforeend', '<div class="text-xs text-slate-600 mt-1">PO consolidada: los proveedores son de solo lectura.</div>');
  }
}
// Consolidada cuyas PO originales tienen más de un proveedor.
function esMultiProveedor(r) { return !!r && gruposProveedor(originalesDe(r)).length > 1; }
function openForm(row) {
  S.editing = row || null;
  buildForm();
  $('formErrors').classList.add('hidden');
  if (row) {
    FIELDS.forEach(f => { const el = $('in_' + f.k); if (!el || f.t === 'computed') return; if (f.t === 'materiales') { matSetEditor(matList(row)); return; } if (f.t === 'pagos') { pagosSetEditor(pagosReg(row)); return; } const v = row[f.k]; el.value = v === null || v === undefined ? '' : f.t === 'date' ? fdate(v) : String(v); });
    $('in_leadtime_real_dias').textContent = row.leadtime_real_dias == null ? 'Se calcula solo: llegada a Firplak − envío OC' : `${row.leadtime_real_dias} días (calculado)`;
    $('formTitle').textContent = `Editar PO ${row.numero_po}`;
    $('formSubtitle').textContent = `${esMultiProveedor(row) ? proveedorTxt(row) : row.proveedor} · solo se guardan los campos que cambies.`;
    $('btnSaveLabel').textContent = 'Guardar cambios'; $('navFormLabel').textContent = 'Editar PO';
    facturaOrigMontarForm(row);
  } else {
    $('in_prioridad').value = 'Normal'; $('in_estado_eta').value = 'En producción'; $('in_factura_radicada').value = 'false';
    $('in_fecha_envio_oc').value = fdate(todayBog());
    $('formTitle').textContent = 'Registrar Nueva PO de Importación';
    $('formSubtitle').textContent = 'Al escoger el proveedor se asigna el responsable según el reparto (puedes cambiarlo).';
    $('btnSaveLabel').textContent = 'Guardar PO'; $('navFormLabel').textContent = 'Nueva PO';
  }
  etaSync();
  nacEditorMontar();
  showTab('form');
}
function readForm() {
  const o = {};
  WRITABLE.forEach(k => {
    const f = FIELDS.find(x => x.k === k);
    if (k === 'proveedor_id' && S.editing && esMultiProveedor(S.editing)) { o[k] = S.editing.proveedor_id ?? null; return; }
    const el = $('in_' + k); let v = el.value;
    if (f.t === 'materiales') { o[k] = matReadEditor(); return; }
    if (f.t === 'pagos') { o[k] = pagosReadEditor(); return; }
    if (f.t === 'bool') v = v === 'true';
    else if (f.t === 'number') v = v === '' ? null : Number(v);
    else if (f.t === 'date') { v = (v || '').trim(); v = v === '' ? null : (parseFecha(v) ?? 'invalida:' + v); }
    else { v = (v || '').trim(); if (v === '') v = null; }
    o[k] = v;
  });
  return o;
}
function validate(o) {
  const errs = [], warns = [];
  document.querySelectorAll('#poForm .err').forEach(e => e.classList.remove('err'));
  const bad = (k, m) => { errs.push(m); $('in_' + k)?.classList.add('err'); };
  FIELDS.filter(f => f.t === 'date').forEach(f => { if (String(o[f.k] || '').startsWith('invalida:')) bad(f.k, `${f.label}: escribe la fecha como dd/mm/aaaa.`); });
  if (!o.proveedor_id) bad('proveedor_id', 'Escoge el proveedor.');
  if (!o.numero_po) bad('numero_po', 'El # PO es obligatorio.');
  else if (S.todas.some(r => r.numero_po.trim().toLowerCase() === o.numero_po.toLowerCase() && (!S.editing || r.id !== S.editing.id)))
    bad('numero_po', `Ya existe la PO ${o.numero_po}.`);
  if (!PRIORIDADES.includes(o.prioridad)) bad('prioridad', 'Prioridad no válida.');
  if (!ESTADOS.includes(o.estado_eta)) bad('estado_eta', 'Estado no válido.');
  if (o.tipo_carga && !TIPOS_CARGA.includes(o.tipo_carga)) bad('tipo_carga', 'Tipo de carga no válido.');
  (o.pagos || []).forEach((pg, i) => {
    const n = `Pago ${i + 1}`;
    if (String(pg.fecha || '').startsWith('invalida:')) bad('pagos', `${n}: escribe la fecha como dd/mm/aaaa.`);
    else if (!pg.fecha) bad('pagos', `${n}: falta la fecha de pago.`);
    if (!CONCEPTOS_PAGO.includes(pg.concepto)) bad('pagos', `${n}: escoge el concepto.`);
    if (pg.valor != null && (isNaN(pg.valor) || pg.valor < 0)) bad('pagos', `${n}: el valor no es válido.`);
    else if (pg.valor != null && pg.unidad === '%' && pg.valor > 100) bad('pagos', `${n}: el porcentaje no puede pasar de 100.`);
  });
  const posCons = pagosPosForm();
  if (posCons.length) (o.pagos || []).forEach((pg, i) => {
    const po = String(pg.po || '').trim();
    if (!po) bad('pagos', `Pago ${i + 1}: escoge la PO original a la que corresponde este pago (${posCons.join(', ')}).`);
    else if (!posCons.includes(po)) bad('pagos', `Pago ${i + 1}: la PO ${po} no es una de las POs originales de esta consolidada (${posCons.join(', ')}).`);
  });
  ['valor_po', 'peso_kg', 'volumen_m3'].forEach(k => { if (o[k] !== null && (isNaN(o[k]) || o[k] < 0)) bad(k, `${FIELDS.find(f => f.k === k).label}: número no válido.`); });
  if (o.fecha_llegada_firplak && o.fecha_envio_oc && o.fecha_llegada_firplak < o.fecha_envio_oc)
    bad('fecha_llegada_firplak', 'La llegada a Firplak no puede ser anterior al envío de la OC (el leadtime quedaría negativo).');
  warns.push(...orderWarnings(o));
  if (o.fecha_bodega_origen && o.fecha_envio_oc && o.fecha_bodega_origen < o.fecha_envio_oc) warns.push('La fecha de bodega origen es anterior al envío de la OC.');
  if (o.estado_eta === 'Terminada' && !o.fecha_llegada_firplak) warns.push('Está «Terminada» pero no tiene fecha de llegada a Firplak: no contará en el KPI.');
  if (o.eta_segun_oc && o.fecha_envio_oc && o.eta_segun_oc < o.fecha_envio_oc) warns.push('La ETA según OC es anterior al envío de la OC.');
  return { errs, warns };
}
// ------------------------------------------------------------------ modales: Esc cierra, el foco queda adentro y vuelve al botón que lo abrió
const MODAL = { el: null, onClose: null, back: null };
function openModal(el, onClose, first) {
  MODAL.el = el; MODAL.onClose = onClose; MODAL.back = document.activeElement;
  el.classList.remove('hidden');
  setTimeout(() => (first || el.querySelector('input,select,textarea,button'))?.focus(), 0);
}
function closeModal() {
  const m = MODAL; if (!m.el) return;
  m.el.classList.add('hidden'); MODAL.el = null;
  const cb = m.onClose; MODAL.onClose = null; if (m.back && m.back.focus) m.back.focus(); if (cb) cb();
}
document.addEventListener('keydown', e => {
  if (!MODAL.el) return;
  if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
  if (e.key !== 'Tab') return;
  const f = [...MODAL.el.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex="0"]')].filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
  else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
});
function confirmWarnings(warns) {
  return new Promise(res => {
    $('modalConfirmBody').innerHTML = '<ul class="list-disc pl-5 space-y-1">' + warns.map(w => `<li>${esc(w)}</li>`).join('') + '</ul><p class="text-xs text-slate-500 pt-2">Si las fechas son correctas así, puedes guardar de todos modos.</p>';
    let val = false;
    openModal($('modalConfirm'), () => { $('modalConfirmYes').onclick = $('modalConfirmNo').onclick = null; res(val); }, $('modalConfirmNo'));
    $('modalConfirmYes').onclick = () => { val = true; closeModal(); }; $('modalConfirmNo').onclick = () => { val = false; closeModal(); };
  });
}
// Construye el cuerpo exacto que se envía (exportada para pruebas)
function buildPayload(o, original) {
  if (!original) {
    const body = {}; Object.entries(o).forEach(([k, v]) => { if (v !== null && !(k === 'pagos' && !v.length)) body[k] = v; });
    CON_FUENTE.forEach(k => { if (body[k]) body[k + '_fuente'] = 'manual'; });
    return body;
  }
  const body = {};
  WRITABLE.forEach(k => {
    const a = (k === 'pagos' ? pagosReg(original) : original[k]) ?? null, b = o[k] ?? null;
    const same = k === 'pagos' ? JSON.stringify(pagosNorm(a)) === JSON.stringify(pagosNorm(b)) : k === 'materiales' ? JSON.stringify(a) === JSON.stringify(b) : (typeof b === 'number' && a !== null) ? Number(a) === b : String(a) === String(b);
    if (k === 'proveedor_id' && esMultiProveedor(original)) return;   // nunca se reescribe el proveedor de una consolidada de varios proveedores
    if (!same) body[k] = b;
  });
  CON_FUENTE.forEach(k => { if (k in body) body[k + '_fuente'] = body[k] ? 'manual' : null; });
  if (Object.keys(body).length) body.updated_at = new Date().toISOString();
  return body;
}
async function saveForm() {
  if (S.testMode) { toast('Copia de prueba: guardar está deshabilitado. Nada se guardó.', false); return; }
  const o = readForm();
  const fo = S.editing && $('factOrigForm') ? facturaOrigLeer($('factOrigForm')) : { cambios: [], errs: [] };
  const fe = S.editing && $('fechasOrigForm') ? fechasOrigLeer($('fechasOrigForm')) : { cambios: [], errs: [], nuevos: new Map() };
  // Regla de traslado (la aplica también la base, trigger a_trg_importaciones_traslado): si hay liquidación y no traslado, queda Terminada.
  if (o.fecha_liquidacion && !o.fecha_traslado && o.estado_eta !== 'Cancelada') o.estado_eta = 'Terminada';
  if (!['Cancelada', 'Terminada'].includes(o.estado_eta)) o.estado_eta = estadoPor(o);   // el estado sale de las fechas
  const { errs, warns } = validate(o);
  errs.push(...fo.errs, ...fe.errs);
  const nacEditado = !!(S.editing && NAC_ED.activo && $('nacEditor'));
  const nacLotes = nacEditado ? nacEditorLeer() : [];
  if (S.editing) warns.push(...avisosVaciadoLotes(o, nacEditado ? nacLotes : nacLista(S.editing)));
  const nacPadre = S.editing ? { ...S.editing, fecha_envio_oc: o.fecha_envio_oc, materiales: 'materiales' in o ? o.materiales : S.editing.materiales } : null;
  if (nacEditado) errs.push(...nacValidar(nacLotes, nacPadre).errs);
  else if (S.editing && nacLista(S.editing).length && 'materiales' in o && JSON.stringify(o.materiales ?? null) !== JSON.stringify(S.editing.materiales ?? null))
    errs.push(...nacValidarMat(nacLista(S.editing), nacPadre));
  const box = $('formErrors');
  if (errs.length) { box.setAttribute('role', 'alert'); box.innerHTML = '<strong>Corrige antes de guardar:</strong><ul class="list-disc pl-5 mt-1">' + errs.map(e => `<li>${esc(e)}</li>`).join('') + '</ul>'; box.classList.remove('hidden'); return; }
  box.classList.add('hidden');
  if (warns.length && !(await confirmWarnings(warns))) return;
  // Consolidada: la factura radicada se guarda por PO original (editor propio); los campos únicos ocultos no se escriben en la consolidada.
  if (S.editing && $('factOrigForm')) ['factura_radicada', 'factura_radicada_fecha'].forEach(k => { o[k] = S.editing[k] ?? null; });
  // Consolidada: envío OC y bodega origen se guardan por PO original; en la consolidada queda la referencia recalculada.
  if (S.editing && $('fechasOrigForm')) {
    ['fecha_envio_oc', 'fecha_bodega_origen'].forEach(k => { o[k] = S.editing[k] ?? null; });
    if (fe.cambios.length) Object.assign(o, fechasRefCambios(S.editing, originalesDe(S.editing), fe.nuevos));
  }
  const body = buildPayload(o, S.editing);
  if (S.editing && !Object.keys(body).length && !fo.cambios.length && !fe.cambios.length && !nacEditado) { toast('No hay cambios para guardar.'); return; }
  const btn = $('btnSaveForm'); btn.disabled = true; btn.classList.add('opacity-60');
  try {
    let saved;
    if (S.editing && Object.keys(body).length) saved = await api('importaciones?id=eq.' + encodeURIComponent(S.editing.id), { method: 'PATCH', body });
    else if (!S.editing) saved = await api('importaciones', { method: 'POST', body });
    for (const c of fo.cambios) {   // factura radicada de cada PO original de la consolidada
      const upd = await api('importaciones?id=eq.' + encodeURIComponent(c.id), { method: 'PATCH', body: c.body });
      if (Array.isArray(upd) && !upd.length) throw Object.assign(new Error(`No se actualizó la factura de la PO ${c.numero_po} (¿permisos?).`), { status: 403 });
    }
    for (const c of fe.cambios) {   // fecha envío OC / bodega origen de cada PO original de la consolidada
      const upd = await api('importaciones?id=eq.' + encodeURIComponent(c.id), { method: 'PATCH', body: c.body });
      if (Array.isArray(upd) && !upd.length) throw Object.assign(new Error(`No se actualizaron las fechas de la PO ${c.numero_po} (¿permisos?).`), { status: 403 });
    }
    const idNac = Array.isArray(saved) && saved[0] ? saved[0].id : S.editing?.id;
    if (nacEditado && idNac) {
      await nacGuardarLotes(idNac);
      // La fila padre queda con la foto de los lotes (las 7 fechas) para que la vista de métricas coincida.
      const padreActual = { ...S.editing, ...body };
      if (Array.isArray(saved) && saved[0]) Object.assign(padreActual, saved[0]);
      await nacSincronizarPadre(idNac, padreActual);
    }
    const id = Array.isArray(saved) && saved[0] ? saved[0].id : S.editing?.id;
    if (S.editing && !Object.keys(body).length) saved = [{ id: S.editing.id }];
    if (S.editing && Array.isArray(saved) && !saved.length) throw Object.assign(new Error('No se actualizó ninguna fila (¿permisos?).'), { status: 403 });
    toast(S.editing ? `PO ${o.numero_po} actualizada.` : `PO ${o.numero_po} creada.`);
    S.editing = null; $('navFormLabel').textContent = 'Nueva PO';
    await loadAll();
    if (id) openDetail(id); else showTab('list');
  } catch (e) {
    box.innerHTML = '<strong>No se pudo guardar:</strong> ' + esc(friendlyError(e)); box.classList.remove('hidden');
  } finally { btn.disabled = false; btn.classList.remove('opacity-60'); }
}


// ------------------------------------------------------------------ dividir en parcial
// Convención: "N" → se renombra a "N-1" y se crea "N-2"; "N-k" → se crea "N-(máx+1)".
// Nombres no estándar ("1866-1876 ENVIO 2"): base = texto antes del primer "-" si es numérico; el nombre se sugiere y es editable.
function splitNames(src) {
  const po = src.numero_po.trim(), all = new Set(S.rows.map(r => r.numero_po.trim().toLowerCase()));
  const maxK = base => Math.max(0, ...S.rows.map(r => (r.numero_po.trim().match(new RegExp('^' + base + '-(\\d+)$')) || [])[1]).filter(Boolean).map(Number));
  let m;
  if ((m = po.match(/^(\d+)$/))) {
    const k = maxK(m[1]);
    if (k === 0) return { base: m[1], rename: `${m[1]}-1`, nuevo: `${m[1]}-2`, std: true };
    return { base: m[1], rename: null, nuevo: `${m[1]}-${k + 1}`, std: false };
  }
  if ((m = po.match(/^(\d+)-(\d+)$/))) return { base: m[1], rename: null, nuevo: `${m[1]}-${maxK(m[1]) + 1}`, std: true };
  const head = po.split('-')[0].trim();
  if (/^\d+$/.test(head)) return { base: head, rename: null, nuevo: `${head}-${Math.max(2, maxK(head) + 1)}`, std: false };
  let n = 2, sug; do { sug = `${po} parcial ${n++}`; } while (all.has(sug.toLowerCase()));
  return { base: po, rename: null, nuevo: sug, std: false };
}
function openSplit() {
  const r = S.current; if (!r) return;
  const nm = splitNames(r), mats = matList(r);
  $('splitTitle').textContent = `Dividir en parcial · PO ${r.numero_po}`;
  $('splitBody').innerHTML = `
    ${nm.std ? '' : `<div class="split-note">El nombre <b>${esc(r.numero_po)}</b> no sigue el formato N o N-k. Revisa el nombre sugerido para el nuevo parcial.</div>`}
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div><label class="lbl" for="spRename">Esta PO quedará como</label><input class="inp" id="spRename" value="${esc(nm.rename || r.numero_po)}"></div>
      <div><label class="lbl" for="spNuevo">Nuevo parcial <span class="text-rose-500">*</span></label><input class="inp" id="spNuevo" value="${esc(nm.nuevo)}"></div>
    </div>
    <p class="text-xs text-slate-500">El nuevo parcial copia proveedor, responsable, prioridad, condición de pago, fecha de envío OC y ETA según OC. Queda «En producción», sin datos de embarque ni anticipos, y el <b>valor PO vacío</b> (el valor es de la OC completa; queda la nota «Parcial de ${esc(nm.base)}»).</p>
    <div><div class="sec-title"><i data-lucide="package" class="w-3.5 h-3.5"></i>Materiales que pasan al nuevo parcial</div>
    ${mats.length ? `<table class="mat-tbl"><thead><tr><th>Código SAP</th><th>Descripción</th><th class="num">En esta PO</th><th class="num">Pasan al parcial</th></tr></thead><tbody>${
      mats.map((x, i) => `<tr><td class="mono">${esc(x.codigo || '—')}</td><td>${esc(x.descripcion || '')}</td><td class="num">${fnum(x.cantidad, 3)}${x.unidad ? ' ' + esc(x.unidad) : ''}</td>
        <td class="num"><input class="inp split-q" type="number" min="0" step="any" data-i="${i}" value="0"></td></tr>`).join('')}</tbody></table>
      <div class="mt-2 flex gap-3"><button type="button" class="mat-add" id="spAll">Pasar todo</button><button type="button" class="mat-add" id="spNone">Nada</button></div>`
    : '<span class="text-slate-600">Esta PO no tiene materiales registrados; el parcial se crea sin materiales.</span>'}</div>
    <div id="splitErr" class="hidden form-err"></div>`;
  if (mats.length) {
    $('spAll').onclick = () => document.querySelectorAll('.split-q').forEach(el => el.value = mats[el.dataset.i].cantidad ?? 0);
    $('spNone').onclick = () => document.querySelectorAll('.split-q').forEach(el => el.value = 0);
  }
  openModal($('modalSplit'), null, $('spNuevo')); icons();
  $('splitCancel').onclick = closeModal;
  $('splitOk').onclick = () => doSplit(r, nm);
}
// Calcula el resultado (exportada para pruebas): { errs, origen, parcial }
function splitPlan(r, nm, rename, nuevo, qtys) {
  const errs = [], taken = new Set(S.rows.filter(x => x.id !== r.id).map(x => x.numero_po.trim().toLowerCase()));
  if (!nuevo) errs.push('Escribe el nombre del nuevo parcial.');
  if (!rename) errs.push('El nombre de esta PO no puede quedar vacío.');
  if (nuevo && taken.has(nuevo.toLowerCase())) errs.push(`Ya existe la PO ${nuevo}.`);
  if (rename && rename.toLowerCase() !== r.numero_po.trim().toLowerCase() && taken.has(rename.toLowerCase())) errs.push(`Ya existe la PO ${rename}.`);
  if (nuevo && rename && nuevo.toLowerCase() === rename.toLowerCase()) errs.push('Los dos nombres deben ser distintos.');
  const mats = matList(r), quedan = [], pasan = [];
  mats.forEach((x, i) => {
    const q = qtys[i] ?? 0, tot = Number(x.cantidad) || 0;
    if (isNaN(q) || q < 0) errs.push(`Línea ${x.codigo || i + 1}: cantidad no válida.`);
    else if (q > tot) errs.push(`Línea ${x.codigo || i + 1}: no puedes pasar ${q}, solo hay ${tot}.`);
    else {
      if (q > 0) pasan.push({ ...x, cantidad: q });
      const rest = Math.round((tot - q) * 1000) / 1000;
      if (rest > 0) quedan.push({ ...x, cantidad: rest });
    }
  });
  const parcial = {
    proveedor_id: r.proveedor_id, responsable_id: r.responsable_id || null, prioridad: r.prioridad || 'Normal',
    condicion_pago: r.condicion_pago || null, fecha_envio_oc: r.fecha_envio_oc || null, eta_segun_oc: r.eta_segun_oc || null,
    numero_po: nuevo, estado_eta: 'En producción', factura_radicada: false,
    observaciones: `Parcial de ${nm.base}`, materiales: pasan.length ? pasan : null,
  };
  Object.keys(parcial).forEach(k => parcial[k] === null && delete parcial[k]);
  const origen = {};
  if (rename !== r.numero_po) origen.numero_po = rename;
  if (mats.length && JSON.stringify(quedan) !== JSON.stringify(mats)) origen.materiales = quedan.length ? quedan : null;
  if (Object.keys(origen).length) origen.updated_at = new Date().toISOString();
  return { errs, origen, parcial };
}
async function doSplit(r, nm) {
  if (S.testMode) { toast('Copia de prueba: no se guarda nada.', false); return; }
  const qtys = [...document.querySelectorAll('.split-q')].map(el => el.value === '' ? 0 : Number(el.value));
  const plan = splitPlan(r, nm, $('spRename').value.trim(), $('spNuevo').value.trim(), qtys);
  const box = $('splitErr');
  if (plan.errs.length) { box.innerHTML = '<ul class="list-disc pl-5">' + plan.errs.map(e => `<li>${esc(e)}</li>`).join('') + '</ul>'; box.classList.remove('hidden'); return; }
  const btn = $('splitOk'); btn.disabled = true; btn.classList.add('opacity-60');
  let created = null;
  try {
    const out = await api('importaciones', { method: 'POST', body: plan.parcial });   // 1) crear el parcial
    created = Array.isArray(out) && out[0] ? out[0] : null;
    if (Object.keys(plan.origen).length) {                                             // 2) ajustar la PO de origen
      const upd = await api('importaciones?id=eq.' + encodeURIComponent(r.id), { method: 'PATCH', body: plan.origen });
      if (Array.isArray(upd) && !upd.length) throw new Error('No se actualizó la PO de origen (¿permisos?).');
    }
    closeModal();
    toast(`Parcial ${plan.parcial.numero_po} creado${plan.origen.numero_po ? ` y la PO quedó como ${plan.origen.numero_po}` : ''}.`);
    await loadAll();
    if (created) openDetail(created.id);
  } catch (e) {
    box.innerHTML = (created ? `<strong>Se creó el parcial ${esc(plan.parcial.numero_po)}, pero no se pudo ajustar la PO de origen:</strong> ` : '<strong>No se pudo crear el parcial:</strong> ') + esc(friendlyError(e));
    box.classList.remove('hidden'); if (created) loadAll();
  } finally { btn.disabled = false; btn.classList.remove('opacity-60'); }
}

// ------------------------------------------------------------------ consolidar POs (paso 3)
// Une varias PO activas del MISMO PAÍS en una fila. Si los datos difieren, la persona elige: no se elige solo (salvo la ETA según OC más cercana
// y los campos donde solo una PO tiene dato, que se proponen y se marcan). Las PO originales no se borran: quedan con consolidada_con = «Consolidada en N»
// y salen de la lista activa (el marcador es ese prefijo, porque consolidada_con ya se usa como texto libre «otras PO del mismo embarque»).
const CONS_PREF = 'Consolidada en ';
const esConsolidada = r => String(r?.consolidada_con || '').trim().toLowerCase().startsWith(CONS_PREF.toLowerCase());
const paisReg = r => (S.proveedores || []).find(p => p.id === r.proveedor_id)?.pais || r.pais || null;
// País efectivo para consolidar: Canadá cuando la carga es Air sale por Miami (USA). Express, LCL o sin tipo de carga sigue siendo Canadá.
const esCanadaAir = r => normPais(paisReg(r)) === 'canada' && normTipo(r?.tipo_carga) === 'Air';
function paisConsolidacion(r) { return paisEfectivo(paisReg(r), r?.tipo_carga); }
// Texto de la columna País en la vista previa de consolidación (muestra por qué una PO de Canadá cuenta como USA).
const paisConsTxt = r => esCanadaAir(r) ? paisReg(r) + ' → USA (Air por Miami)' : (paisReg(r) || '—');
const CONS_EXCLUIR = ['numero_po', 'valor_po', 'materiales', 'observaciones', 'consolidada_con', 'estado_eta', 'fecha_embarque', 'pagos', 'eta_estimada_fpk',
  'proveedor_id', 'factura_radicada', 'factura_radicada_fecha', 'cant_bultos', 'peso_kg', 'volumen_m3', 'fecha_envio_oc', 'fecha_bodega_origen'];   // eta_estimada_fpk: siempre calculada   // fecha_embarque: un solo embarque (campo propio); pagos: se copian todos
  // proveedor_id: se conservan todos los proveedores (queda el de la primera PO); factura: cada original conserva la suya; cant_bultos: se unen; peso/volumen: se suman
  // fecha_envio_oc / fecha_bodega_origen: cada original conserva las suyas; la consolidada guarda una referencia (ver fechasRefConsolidada)

// Fechas de referencia de la fila consolidada (cada PO original conserva sus propias fechas):
// - Fecha envío OC: la más temprana de las originales. El leadtime de la base es llegada a Firplak − envío OC, así que mide desde la primera OC enviada;
//   además, mientras no haya hitos, el aviso de estancamiento cuenta desde esta fecha.
// - Fecha bodega origen: la más tardía, solo si todas las originales ya llegaron a bodega (la carga consolidada está completa en bodega cuando llega la última).
//   Si alguna no ha llegado, queda vacía: el estado sigue «En producción» igual y el estancamiento cuenta desde el envío OC.
function fechasRefConsolidada(orig) {
  const env = orig.map(o => o.fecha_envio_oc).filter(Boolean).sort();
  const bod = orig.map(o => o.fecha_bodega_origen || null);
  const todasBod = bod.length > 0 && bod.every(Boolean);
  return { fecha_envio_oc: env.length ? env[0] : null, fecha_envio_faltan: orig.filter(o => !o.fecha_envio_oc).map(o => String(o.numero_po).trim()),
    fecha_bodega_origen: todasBod ? [...bod].sort().slice(-1)[0] : null, bodega_faltan: orig.filter(o => !o.fecha_bodega_origen).map(o => String(o.numero_po).trim()) };
}

// Cantidad de bultos de la consolidada: se unen las cargas de las POs que tienen dato. Si todas dicen lo mismo, queda ese texto una vez;
// si difieren, cada carga va con su PO («PO 1950: 2 cajas + PO 1953: 1 caja + PO 1957: 1 pallet»). Editable en la vista previa.
function consBultos(rows) {
  const con = rows.map(r => ({ po: String(r.numero_po).trim(), v: String(r.cant_bultos ?? '').trim() })).filter(x => x.v);
  if (!con.length) return { valor: '', por: [], distintos: false };
  const distintos = new Set(con.map(x => x.v.toLowerCase())).size > 1;
  return { valor: distintos ? con.map(x => `PO ${x.po}: ${x.v}`).join(' + ') : con[0].v, por: con, distintos };
}
// Peso y volumen de la consolidada: suma de las POs que tienen dato (vacío si ninguna tiene).
function consSuma(rows, k) {
  const tiene = r => !(r[k] === null || r[k] === undefined || String(r[k]).trim() === '');
  const con = rows.filter(tiene), sin = rows.filter(r => !tiene(r)).map(r => String(r.numero_po).trim());
  const valor = con.length ? Math.round(con.reduce((a, r) => a + Number(r[k]), 0) * 1000) / 1000 : null;
  return { valor, con: con.map(r => ({ po: String(r.numero_po).trim(), v: Number(r[k]) })), sin };
}

// Reglas para poder consolidar: mínimo 2 y todas del mismo país efectivo (paisConsolidacion: Canadá + Air cuenta como USA, sale por Miami).
function consChequeo(rows) {
  if (rows.length < 2) return { ok: false, tipo: 'min', msg: rows.length ? 'Selecciona al menos 2 POs para consolidar.' : 'Marca 2 o más POs activas para consolidarlas.' };
  const sinPais = rows.filter(r => !normPais(paisReg(r)));
  if (sinPais.length) return { ok: false, tipo: 'pais', msg: `No se puede consolidar: el proveedor de ${sinPais.map(r => r.numero_po).join(', ')} no tiene país registrado.` };
  const g = new Map();
  rows.forEach(r => { const k = normPais(paisConsolidacion(r)); if (!g.has(k)) g.set(k, { pais: paisConsolidacion(r), pos: [], miami: [] }); const x = g.get(k); x.pos.push(r.numero_po); if (esCanadaAir(r)) x.miami.push(r.numero_po); });
  if (g.size > 1) return { ok: false, tipo: 'pais', msg: 'No se pueden consolidar POs de países distintos: ' + [...g.values()].map(x => `${x.pais} (${x.pos.join(', ')}${x.miami.length ? `; ${x.miami.join(', ')} de Canadá Air cuenta${x.miami.length > 1 ? 'n' : ''} como USA porque sale${x.miami.length > 1 ? 'n' : ''} por Miami` : ''})`).join(' · ') + '. Todas deben ser del mismo país.' };
  const ge = new Map();
  rows.forEach(r => { if (!ge.has(r._estado)) ge.set(r._estado, []); ge.get(r._estado).push(r.numero_po); });
  if (ge.size > 1) return { ok: false, tipo: 'etapa', msg: 'Las POs están en etapas distintas (' + [...ge.entries()].map(([e, pos]) => `${e}: ${pos.join(', ')}`).join(' · ') + '). Deben estar en la misma etapa para consolidarlas: actualiza sus fechas primero.' };
  return { ok: true, pais: [...g.values()][0].pais };
}

// Número de la consolidada: los números unidos con guion (1930 + 1934 → 1930-1934). Un número con sufijo o texto (1886-1, «… PARCIAL») se deja entero y se avisa.
function consNumero(rows) {
  const toks = [], avisos = [];
  rows.forEach(r => {
    const t = String(r.numero_po || '').trim(), parts = t.split('-');
    if (parts.length && parts.every(p => /^\d{3,}$/.test(p))) parts.forEach(p => toks.push(p));
    else { toks.push(t); avisos.push(`El número «${t}» no es solo números de OC (tiene sufijo o texto): quedó entero en el número unido; revísalo.`); }
  });
  const u = [...new Set(toks)].sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b));
  return { numero: u.join('-'), avisos };
}

// Materiales: se unen, sumando por código. Si el mismo código viene con unidades distintas no se suma (quedan separados y se avisa).
function consMateriales(rows) {
  const avisos = [], porCod = new Map();
  rows.forEach(r => matList(r).forEach(m => { if (m.codigo) { if (!porCod.has(m.codigo)) porCod.set(m.codigo, []); porCod.get(m.codigo).push({ ...m, _po: r.numero_po }); } }));
  const hecho = new Set(), out = [];
  rows.forEach(r => matList(r).forEach(m => {
    if (!m.codigo) { out.push({ codigo: null, descripcion: m.descripcion || null, cantidad: m.cantidad ?? null, unidad: m.unidad || null, desde: [{ po: r.numero_po, c: m.cantidad ?? null }] }); return; }
    if (hecho.has(m.codigo)) return;
    hecho.add(m.codigo);
    const ls = porCod.get(m.codigo), unis = [...new Set(ls.map(l => l.unidad).filter(Boolean))];
    if (unis.length > 1) {
      avisos.push(`El código ${m.codigo} viene con unidades distintas (${unis.join(' / ')}): no se sumó, quedó en líneas separadas.`);
      ls.forEach(l => out.push({ codigo: l.codigo, descripcion: l.descripcion || null, cantidad: l.cantidad ?? null, unidad: l.unidad || null, desde: [{ po: l._po, c: l.cantidad ?? null }] }));
      return;
    }
    const known = ls.filter(l => l.cantidad !== null && l.cantidad !== undefined);
    if (known.length < ls.length) avisos.push(`El código ${m.codigo} tiene una línea sin cantidad (${ls.filter(l => l.cantidad == null).map(l => 'PO ' + l._po).join(', ')}): la suma solo cuenta las que tienen.`);
    const descs = [...new Set(ls.map(l => String(l.descripcion || '').trim().toUpperCase()).filter(Boolean))];
    if (descs.length > 1) avisos.push(`El código ${m.codigo} tiene descripciones distintas en las POs; se dejó la de ${ls[0]._po}.`);
    out.push({ codigo: m.codigo, descripcion: ls.find(l => l.descripcion)?.descripcion || null, cantidad: known.length ? Math.round(known.reduce((s, l) => s + Number(l.cantidad), 0) * 1000) / 1000 : null, unidad: unis[0] || null, desde: ls.map(l => ({ po: l._po, c: l.cantidad ?? null })) });
  }));
  return { lista: out, avisos };
}

// Compara cada campo entre las POs: igual (no se pregunta) / solo una tiene dato / conflicto (se pregunta).
function consAnalizar(rows) {
  const valDe = (f, r) => {
    const v = r[f.k];
    if (f.t === 'bool') return v === true ? true : null;     // «No» cuenta como sin dato
    if (v === null || v === undefined || String(v).trim() === '') return null;
    return f.t === 'number' ? Number(v) : String(v).trim();
  };
  const fmt = (f, v, r) => f.t === 'proveedor' ? r.proveedor : f.t === 'responsable' ? (r.responsable || '—') : f.t === 'date' ? fdate(v) : f.t === 'bool' ? (v ? 'Sí' : 'No') : f.t === 'number' ? fnum(v, 3) : String(v);
  const campos = [];
  FIELDS.filter(f => f.t !== 'computed' && !CONS_EXCLUIR.includes(f.k)).forEach(f => {
    const por = rows.map(r => ({ r, v: valDe(f, r) }));
    const dist = [];
    por.filter(x => x.v !== null).forEach(x => {
      let d = dist.find(y => y.v === x.v);
      if (!d) { d = { v: x.v, lab: fmt(f, x.v, x.r), pos: [], fu: x.r[f.k + '_fuente'] || null }; dist.push(d); }
      d.pos.push(x.r.numero_po);
    });
    if (!dist.length) return;                                           // todas vacías: no hay nada que decidir
    const vacioPos = por.filter(x => x.v === null).map(x => x.r.numero_po);
    const c = { f, dist, vacioPos, todos: por.map(x => x.v), estado: dist.length > 1 ? 'conflicto' : vacioPos.length ? 'solo' : 'igual', sugerido: null, nota: '' };
    if (c.estado === 'solo' && f.t !== 'bool' && f.sec !== 'pago') { c.sugerido = 0; c.nota = `solo la PO ${dist[0].pos.join(', ')} tiene dato`; }
    if (['peso_kg', 'volumen_m3'].includes(f.k) && c.estado === 'conflicto') { c.sumaPre = true; c.nota = 'propuesta: la suma'; }
    if (f.k === 'eta_segun_oc' && c.estado !== 'igual') {
      const min = dist.map(d => d.v).sort()[0]; c.sugerido = dist.findIndex(d => d.v === min);
      c.nota = c.estado === 'conflicto' ? 'propuesta: la fecha de entrega más cercana' : c.nota;
    }
    campos.push(c);
  });
  return { campos };
}
function consResolver(c, e, st) {
  if (c.estado === 'igual') return { ok: true, v: c.dist[0].v, fu: c.dist[0].fu };
  const s = e && e.sel; if (!s) return { pend: true };
  if (s === '__vacio__') return { ok: true, v: null, fu: null };
  if (s === '__calc__') return st.etaCalc && st.etaCalc.fecha ? { ok: true, v: st.etaCalc.fecha, fu: null } : { pend: true };
  if (s === '__suma__') return { ok: true, v: Math.round(c.todos.filter(x => x !== null).reduce((a, b) => a + b, 0) * 1000) / 1000, fu: null };
  if (s === '__otro__') {
    const t = String(e.otro || '').trim(); if (!t) return { pend: true };
    if (c.f.t === 'date') { const d = parseFecha(t); return d ? { ok: true, v: d, fu: 'manual' } : { ok: false, err: `${c.f.label}: escribe la fecha como dd/mm/aaaa.` }; }
    if (c.f.t === 'number') { const n = Number(t); return isNaN(n) || n < 0 ? { ok: false, err: `${c.f.label}: número no válido.` } : { ok: true, v: n, fu: null }; }
    return { ok: true, v: t, fu: null };
  }
  const d = c.dist[Number(s)]; return d ? { ok: true, v: d.v, fu: d.fu } : { pend: true };
}
const consNecesitaElegir = c => c.estado !== 'igual';

// Un solo embarque: la consolidada viaja junta, así que tiene una única fecha de embarque. Se propone la más reciente y se confirma.
function consEmbarque(rows) {
  const por = rows.map(r => ({ po: r.numero_po, f: r.fecha_embarque || null, fu: r.fecha_embarque_fuente || null }));
  const con = por.filter(x => x.f), fechas = [...new Set(con.map(x => x.f))].sort();
  const max = fechas.length ? fechas[fechas.length - 1] : null;
  const distintos = fechas.length > 1, vacias = con.length && con.length < por.length ? por.filter(x => !x.f).map(x => x.po) : [];
  return { por, valor: max ? fdate(max) : '', distintos, vacias, requiere: distintos || vacias.length > 0, ok: false, fuenteMax: max ? con.find(x => x.f === max).fu : null };
}
// Detalle de pagos de cada PO original (Catalina: a veces se paga una PO y luego la otra). Solo los campos que tienen dato.
function consDetallePagos(rows) {
  const ls = [];
  rows.forEach(r => {
    const p = [];
    if (r.valor_po !== null && r.valor_po !== undefined && r.valor_po !== '') p.push('valor ' + fusd(r.valor_po));
    if (r.condicion_pago) p.push('condición ' + r.condicion_pago);
    pagosReg(r).forEach(g => p.push(`${String(g.concepto || 'pago').toLowerCase()} pagado ${g.fecha ? fdate(g.fecha) : '(sin fecha)'}${pagoValTxt(g) ? ' ' + pagoValTxt(g) : ''}${g.nota && !/^Migrado de \w+$/.test(g.nota) ? ' ' + g.nota.replace(/^Migrado de \w+\s*/, '') : ''}`));
    if (r.factura_radicada || r.factura_radicada_fecha) p.push('factura radicada' + (r.factura_radicada_fecha ? ' ' + fdate(r.factura_radicada_fecha) : ''));
    if (p.length) ls.push(`PO ${r.numero_po}: ` + p.join('; '));
  });
  return ls.length ? 'Detalle de pagos de las POs originales:\n' + ls.join('\n') : '';
}

// Arma lo que se crearía. No escribe nada.
function consConstruir(st) {
  const fila = {}, pend = [], errs = [], warns = [];
  st.etaCalc = null;
  const eb = st.emb, embF = String(eb.valor || '').trim() === '' ? null : parseFecha(eb.valor);
  if (embF === undefined || (String(eb.valor || '').trim() !== '' && !embF)) errs.push('Fecha de embarque: escribe la fecha como dd/mm/aaaa.');
  if (eb.requiere && !eb.ok) pend.push('Confirmar la fecha de embarque');
  const resolv = k => { const c = st.an.campos.find(x => x.f.k === k); if (!c) return null; if (st.elec[k] && st.elec[k].sel === '__calc__') return null; const r = consResolver(c, st.elec[k], st); return r.ok ? r.v : null; };
  const emb = embF || null, tc = resolv('tipo_carga'), provId = st.rows[0]?.proveedor_id || null;   // proveedor de la primera PO (la fila guarda uno; se muestran todos)
  const paisC = provId ? paisDe(provId, st.rows.find(r => r.proveedor_id === provId)) : st.pais;
  if (provId) fila.proveedor_id = provId;

  st.an.campos.forEach(c => {
    const r = consResolver(c, st.elec[c.f.k], st);
    if (r.pend) { pend.push(c.f.label); return; }
    if (!r.ok) { errs.push(r.err); return; }
    if (r.v !== null && r.v !== undefined) { fila[c.f.k] = r.v; if (CON_FUENTE.includes(c.f.k) && r.fu) fila[c.f.k + '_fuente'] = r.fu; }
  });
  // Fechas de referencia (envío OC y bodega origen): cada original conserva las suyas.
  { const ref = fechasRefConsolidada(st.rows);
    if (ref.fecha_envio_oc) fila.fecha_envio_oc = ref.fecha_envio_oc;
    if (ref.fecha_bodega_origen) { fila.fecha_bodega_origen = ref.fecha_bodega_origen; const o = st.rows.find(r => r.fecha_bodega_origen === ref.fecha_bodega_origen); fila.fecha_bodega_origen_fuente = (o && o.fecha_bodega_origen_fuente) || 'manual'; } }
  // Peso y volumen: suma automática (no se pregunta).
  if (st.peso.valor !== null) fila.peso_kg = st.peso.valor;
  if (st.vol.valor !== null) fila.volumen_m3 = st.vol.valor;
  // Cantidad de bultos: texto unido, editable.
  { const b = String(st.bultos ?? '').trim(); if (b) fila.cant_bultos = b; }
  if (embF) { fila.fecha_embarque = embF; const o = eb.por.find(x => x.f === embF); fila.fecha_embarque_fuente = o ? (o.fu || 'manual') : 'manual'; }
  // ETA Firplak de la consolidada: siempre calculada con las fechas que quedan en la fila (regla dinámica).
  const eC = etaDinamica(fila, paisC); st.etaCalc = eC;
  if (!eC.sinRegla) fila.eta_estimada_fpk = eC.fecha;
  else { const vs = st.rows.map(r => r.eta_estimada_fpk).filter(Boolean).sort(); if (vs.length) { fila.eta_estimada_fpk = vs[vs.length - 1]; warns.push(`ETA Firplak sin regla (${eC.motivo}) Se deja la ETA guardada más tardía de las originales: ${fdate(fila.eta_estimada_fpk)}.`); } }
  if (st.pagosReg.length) fila.pagos = st.pagosReg.map(x => ({ ...x }));
  fila.numero_po = String(st.numero || '').trim();
  const vs = String(st.valor ?? '').trim();
  if (vs !== '') { const n = Number(vs.replace(',', '.')); if (isNaN(n) || n < 0) errs.push('Valor PO: número no válido.'); else fila.valor_po = n; }
  if (!st.valorOk) pend.push('Confirmar el valor PO');
  const obs = [String(st.obs || '').trim(), String(st.pagos || '').trim()].filter(Boolean).join('\n\n');
  if (obs) fila.observaciones = obs;
  if (String(st.cc || '').trim()) fila.consolidada_con = st.cc.trim();
  if (st.mats.lista.length) fila.materiales = st.mats.lista.map(m => ({ codigo: m.codigo, descripcion: m.descripcion, cantidad: m.cantidad, unidad: m.unidad }));
  const m = estadoPor(fila); if (!fila.estado_eta) fila.estado_eta = ['Cancelada'].includes(m) ? 'En producción' : m;
  if (!fila.proveedor_id) errs.push('Falta el proveedor.');
  if (!fila.numero_po) errs.push('Falta el número de la consolidada.');
  else if (S.todas.some(r => String(r.numero_po).trim().toLowerCase() === fila.numero_po.toLowerCase())) errs.push(`Ya existe una PO con el número ${fila.numero_po}.`);
  if (!errs.length && !pend.some(p => /proveedor|prioridad/i.test(p))) { const o = {}; WRITABLE.forEach(k => { o[k] = fila[k] ?? (k === 'factura_radicada' ? false : null); }); const v = validate(o); v.errs.forEach(x => { if (!errs.includes(x) && !/Ya existe/.test(x)) errs.push(x); }); warns.push(...v.warns); }
  warns.push(...st.nu.avisos, ...st.mats.avisos);
  const sinValor = st.rows.filter(r => r.valor_po === null || r.valor_po === undefined);
  if (sinValor.length) warns.push(`Sin valor PO: ${sinValor.map(r => r.numero_po).join(', ')}. La suma solo cuenta las que tienen valor.`);
  const marca = CONS_PREF + fila.numero_po;
  const originales = st.rows.map(r => ({ id: r.id, numero_po: r.numero_po, consolidada_con_antes: r.consolidada_con || null, consolidada_con: marca + (r.consolidada_con ? ' | antes: ' + r.consolidada_con : '') }));
  return { fila, pend, errs, warns, originales };
}

// ---------- pantalla
function consEmbHtml(st) {
  const e = st.emb, lista = e.por.map(x => `${esc(x.po)}: <b>${x.f ? fdate(x.f) : 'sin fecha'}</b>`).join(' · ');
  return `<div class="cons-emb"><div class="text-xs text-slate-600 mb-1">Fechas de las originales: ${lista}</div>
    <div class="flex items-center gap-3 flex-wrap"><input class="inp w-44" id="consEmb" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" data-fecha value="${esc(e.valor)}">
    ${e.requiere ? `<label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" id="consEmbOk"${e.ok ? ' checked' : ''}> Confirmo esta fecha de embarque</label>` : ''}</div>
    ${e.distintos ? '<div class="text-xs text-amber-800 mt-1">Las originales tienen fechas de embarque distintas. Se propone la más reciente (la carga sale completa cuando sale la última). Confírmala o corrígela; la ETA calculada sale de esta fecha.</div>' : e.vacias.length ? `<div class="text-xs text-amber-800 mt-1">${esc(e.vacias.join(', '))} no tiene${e.vacias.length > 1 ? 'n' : ''} fecha de embarque. Confirma la fecha para toda la consolidada.</div>` : ''}</div>`;
}
function consBarUpdate() {
  const bar = $('consBar'); if (!bar) return;
  const rows = [...S.sel].map(id => S.rows.find(r => r.id === id)).filter(Boolean);
  const chk = consChequeo(rows);
  $('consInfo').textContent = rows.length ? `${rows.length} seleccionada${rows.length > 1 ? 's' : ''}` : 'Ninguna seleccionada';
  $('btnCons').disabled = !chk.ok; $('btnCons').title = chk.ok ? 'Unir las POs seleccionadas en una sola fila (vista previa)' : chk.msg;
  const m = $('consMsg'); m.textContent = chk.ok ? `Mismo país: ${chk.pais}.` : chk.msg; m.className = 'cons-msg ' + (chk.ok ? 'ok' : chk.tipo !== 'min' ? 'err' : '');
  $('btnConsClear').classList.toggle('hidden', !rows.length);
  document.querySelectorAll('#listBody tr[data-id]').forEach(tr => tr.classList.toggle('cons-sel', S.sel.has(tr.dataset.id)));
}
function consToggle(id, on) { if (on) S.sel.add(id); else S.sel.delete(id); consBarUpdate(); }

function consOpcionesHtml(c, e) {
  const o = [`<option value="">— Elige —</option>`];
  c.dist.forEach((d, i) => o.push(`<option value="${i}"${e.sel === String(i) ? ' selected' : ''}>${esc(d.lab)} — PO ${esc(d.pos.join(', '))}</option>`));
  if (c.vacioPos.length) o.push(`<option value="__vacio__"${e.sel === '__vacio__' ? ' selected' : ''}>(dejar vacío) — vacía en PO ${esc(c.vacioPos.join(', '))}</option>`);
  if (c.calc) o.push(`<option value="__calc__"${e.sel === '__calc__' ? ' selected' : ''}>Calculada (regla): ${fdate(c.calc.fecha)} — embarque ${fdate(c.calc.emb)} + ${c.calc.dias} d (${esc(c.calc.regla)})</option>`);
  if (c.f.t === 'number' && (c.dist.length > 1 || c.sumaPre)) o.push(`<option value="__suma__"${e.sel === '__suma__' ? ' selected' : ''}>Sumar: ${fnum(c.todos.filter(x => x !== null).reduce((a, b) => a + b, 0), 3)}</option>`);
  if (['date', 'number', 'text', 'textarea'].includes(c.f.t) || c.f.list) o.push(`<option value="__otro__"${e.sel === '__otro__' ? ' selected' : ''}>Escribir otro valor…</option>`);
  return o.join('');
}
function consRefTxt(ref) {
  const env = ref.fecha_envio_oc ? `envío OC <b>${fdate(ref.fecha_envio_oc)}</b> (la más temprana${ref.fecha_envio_faltan.length ? `; sin fecha: PO ${esc(ref.fecha_envio_faltan.join(', '))}` : ''})` : 'envío OC sin fecha';
  const bod = ref.fecha_bodega_origen ? `bodega origen <b>${fdate(ref.fecha_bodega_origen)}</b> (la más tardía: todas llegaron a bodega)` : `bodega origen <b>vacía</b>${ref.bodega_faltan.length ? ` (aún sin fecha: PO ${esc(ref.bodega_faltan.join(', '))})` : ''}`;
  return `Referencia que queda en la fila consolidada para el tiempo total y los avisos: ${env} · ${bod}.`;
}
function consNotaSin(x, rows) {
  if (!x.sin.length || x.sin.length === rows.length) return '';
  return `<div class="text-xs text-amber-800 mt-1">Sin dato: PO ${esc(x.sin.join(', '))}. La suma solo cuenta las POs que tienen dato.</div>`;
}
function consRender() {
  const st = S.cons;
  const pos = `<table class="mat-tbl"><thead><tr><th># PO</th><th>Proveedor</th><th>País</th><th>Estado</th><th class="num">Valor PO</th></tr></thead><tbody>${
    st.rows.map(r => `<tr><td class="mono">${esc(r.numero_po)}</td><td>${esc(r.proveedor)}</td><td>${esc(paisConsTxt(r))}</td><td>${esc(r._estado)}</td><td class="num">${fusd(r.valor_po)}</td></tr>`).join('')}</tbody></table>`;
  const conf = st.an.campos.filter(consNecesitaElegir);
  const secs = SECTIONS.map(([s, title]) => {
    const cs = conf.filter(c => c.f.sec === s); if (!cs.length) return '';
    return `<div class="cons-sec"><div class="cons-sec-t">${esc(title)}</div>${cs.map(c => {
      const e = st.elec[c.f.k];
      return `<div class="cons-row ${c.estado === 'conflicto' ? 'conf' : 'solo'}"><label for="cf_${c.f.k}">${esc(c.f.label)}${c.estado === 'conflicto' ? ' <span class="cons-tag c">distintos</span>' : ` <span class="cons-tag s">${esc(c.nota || 'solo una PO tiene dato')}</span>`}${c.estado === 'conflicto' && c.nota ? ` <span class="cons-tag s">${esc(c.nota)}</span>` : ''}</label>
        <div><select class="inp" id="cf_${c.f.k}" data-cf="${c.f.k}">${consOpcionesHtml(c, e)}</select>
        <input class="inp mt-1 ${e.sel === '__otro__' ? '' : 'hidden'}" data-cfo="${c.f.k}" placeholder="${c.f.t === 'date' ? 'dd/mm/aaaa' : 'Escribe el valor'}" value="${esc(e.otro || '')}"></div></div>`;
    }).join('')}</div>`;
  }).join('');
  const iguales = st.an.campos.filter(c => c.estado === 'igual').map(c => `${esc(c.f.label)}: <b>${esc(c.dist[0].lab)}</b>`);
  const sv = st.rows.map(r => `${esc(r.numero_po)}: ${fusd(r.valor_po)}`).join(' · ');
  const mt = st.mats.lista.length ? `<table class="mat-tbl"><thead><tr><th>Código SAP</th><th>Descripción</th><th class="num">Cantidad total</th><th>Viene de</th></tr></thead><tbody>${
    st.mats.lista.map(m => `<tr><td class="mono">${esc(m.codigo || '—')}</td><td>${esc(m.descripcion || '')}</td><td class="num">${m.cantidad == null ? '—' : fnum(m.cantidad, 3)}${m.unidad ? ' ' + esc(m.unidad) : ''}</td><td class="text-xs">${m.desde.map(d => `${esc(d.po)}: ${d.c == null ? '?' : fnum(d.c, 3)}`).join(' + ')}${m.desde.length > 1 ? ' <span class="cons-tag s">suma</span>' : ''}</td></tr>`).join('')}</tbody></table>`
    : '<p class="text-xs text-slate-600">Ninguna de las POs tiene materiales registrados.</p>';
  $('consBody').innerHTML = `
    <div><div class="cons-h">POs seleccionadas · país ${esc(st.pais)}</div>${pos}
      <div class="text-sm mt-1" id="consProveedores"><b>Proveedor${st.gruposProv.length > 1 ? 'es' : ''}:</b> ${esc(textoProveedores(st.gruposProv))}${st.gruposProv.length > 1 ? ' <span class="text-xs text-slate-600">(se conservan todos; no hay que escoger uno)</span>' : ''}</div></div>
    <div><label class="lbl" for="consNumero">Número de la consolidada</label><input class="inp" id="consNumero" value="${esc(st.numero)}"><div class="text-xs text-slate-600 mt-1">Los números unidos con guion; puedes corregirlo.</div></div>
    <div><div class="cons-h">Datos que no coinciden: elige cuál usar <span id="consPendTxt" class="cons-pend"></span></div>${secs || '<p class="text-xs text-slate-600">No hay datos en conflicto entre las POs.</p>'}</div>
    <div><div class="cons-h">Fecha de embarque (una sola: la consolidada viaja junta)</div>${consEmbHtml(st)}</div>
    ${iguales.length ? `<details class="cons-det"><summary>Datos iguales en todas las POs (${iguales.length}) — no se preguntan</summary><div class="text-xs mt-1">${iguales.join(' · ')}</div></details>` : ''}
    <div><div class="cons-h">Carga, peso y volumen (calculados; no se preguntan)</div>
      <div class="grid md:grid-cols-3 gap-4">
        <div><label class="lbl" for="consBultos">Cantidad de bultos (cargas unidas; editable)</label><input class="inp" id="consBultos" value="${esc(st.bultos)}">
          <div class="text-xs text-slate-600 mt-1">${st.bultosInfo.por.length ? 'Originales: ' + st.bultosInfo.por.map(x => `${esc(x.po)}: ${esc(x.v)}`).join(' · ') : 'Ninguna de las POs tiene cantidad de bultos.'}</div></div>
        <div><div class="lbl">Peso (kg)</div><div class="text-sm" id="consPeso">${st.peso.valor === null ? 'Sin dato' : `<b>${fnum(st.peso.valor, 3)}</b> kg (suma)`}</div>
          <div class="text-xs text-slate-600 mt-1">${st.peso.con.map(x => `${esc(x.po)}: ${fnum(x.v, 3)}`).join(' + ')}</div>${consNotaSin(st.peso, st.rows)}</div>
        <div><div class="lbl">Volumen (m³)</div><div class="text-sm" id="consVolumen">${st.vol.valor === null ? 'Sin dato' : `<b>${fnum(st.vol.valor, 3)}</b> m³ (suma)`}</div>
          <div class="text-xs text-slate-600 mt-1">${st.vol.con.map(x => `${esc(x.po)}: ${fnum(x.v, 3)}`).join(' + ')}</div>${consNotaSin(st.vol, st.rows)}</div>
      </div>
      <div class="text-xs text-slate-600 mt-2" id="consFechasOrig"><b>Fecha envío OC y fecha bodega origen:</b> cada PO original conserva sus propias fechas (${[...st.rows].sort((a, b) => ordenPo(a.numero_po, b.numero_po)).map(r => `PO ${esc(r.numero_po)}: envío OC ${r.fecha_envio_oc ? fdate(r.fecha_envio_oc) : 'sin fecha'}, bodega origen ${r.fecha_bodega_origen ? fdate(r.fecha_bodega_origen) : 'sin fecha'}`).join(' · ')}). Se ven y editan por PO original en la ficha de la consolidada.<br>${consRefTxt(fechasRefConsolidada(st.rows))}</div>
      <div class="text-xs text-slate-600 mt-2" id="consFacturas"><b>Factura radicada:</b> cada PO original conserva su casilla y su fecha (${st.rows.map(r => `${esc(r.numero_po)}: ${r.factura_radicada || r.factura_radicada_fecha ? 'Sí' : 'No'}${r.factura_radicada_fecha ? ' ' + fdate(r.factura_radicada_fecha) : ''}`).join(' · ')}). Se ven y editan por PO original en la ficha de la consolidada.</div></div>
    <div><div class="cons-h">Valor PO (suma)</div><div class="text-xs text-slate-600 mb-1">${sv}</div>
      <div class="flex items-center gap-3 flex-wrap"><input class="inp w-44" id="consValor" inputmode="decimal" value="${esc(st.valor)}"><label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" id="consValorOk"${st.valorOk ? ' checked' : ''}> Confirmo este valor PO (USD)</label></div></div>
    <div><div class="cons-h">Materiales unidos (suma por código)</div>${mt}</div>
    ${st.pagosReg.length ? `<div><div class="cons-h">Pagos de las originales (se copian al registro de pagos de la consolidada, con su PO)</div>${pagosTablaHtml(st.pagosReg)}</div>` : ''}
    ${st.pagos ? `<div><div class="cons-h">Detalle de pagos de cada PO original (va en las observaciones de la consolidada)</div><pre class="cons-pagos" id="consPagos">${esc(st.pagos)}</pre></div>` : ''}
    <div class="grid md:grid-cols-2 gap-4"><div><label class="lbl" for="consObs">Observaciones de las originales (unidas; editables)</label><textarea class="inp" rows="3" id="consObs">${esc(st.obs)}</textarea></div>
      <div><label class="lbl" for="consCC">Consolidada con (texto previo de las originales; revísalo)</label><input class="inp" id="consCC" value="${esc(st.cc)}"></div></div>
    <div id="consAvisos" class="space-y-1"></div>
    <div id="consResultado"></div>`;
}
function consResultadoHtml(plan, st) {
  const f = plan.fila, lis = [];
  FIELDS.forEach(fl => {
    if (fl.k === 'materiales' || !(fl.k in f)) return;
    if (fl.k === 'pagos') { lis.push(`<tr><td>${esc(fl.label)}</td><td>${pagosTablaHtml(f.pagos)}</td></tr>`); return; }
    const v = f[fl.k]; lis.push(`<tr><td>${esc(fl.label)}</td><td>${fl.t === 'date' ? fdate(v) : fl.t === 'bool' ? (v ? 'Sí' : 'No') : fl.t === 'proveedor' ? esc(st.gruposProv.length > 1 ? textoProveedores(st.gruposProv) : (st.rows.find(r => r.proveedor_id === v)?.proveedor || v)) : fl.t === 'responsable' ? esc(st.rows.find(r => r.responsable_id === v)?.responsable || v) : fl.k === 'valor_po' ? fusd(v) : fl.t === 'number' ? fnum(v, 3) : fl.k === 'observaciones' ? `<span style="white-space:pre-wrap">${esc(String(v))}</span>` : esc(String(v))}${f[fl.k + '_fuente'] ? ` <span class="text-xs text-slate-500">(fuente: ${esc(fuenteTxt(f[fl.k + '_fuente']))})</span>` : ''}</td></tr>`);
  });
  const ok = !plan.pend.length && !plan.errs.length;
  return `<div class="cons-res ${st.confirmado ? 'done' : ''}">
    <div class="cons-h">${st.confirmado ? 'Copia de prueba: NO se guardó nada. Esto es lo que se haría al confirmar:' : ok ? 'Así quedaría (aún sin confirmar):' : 'Así iría quedando (faltan decisiones):'}</div>
    <div class="text-xs font-bold mt-2">1) Se crearía esta fila nueva (PO ${esc(f.numero_po || '—')}):</div>
    <table class="mat-tbl"><tbody>${lis.join('')}<tr><td>Materiales</td><td>${(f.materiales || []).length} línea(s)</td></tr></tbody></table>
    <div class="text-xs font-bold mt-3">2) Cambios en las POs originales (no se borran):</div>
    <table class="mat-tbl"><thead><tr><th># PO</th><th>consolidada_con antes</th><th>consolidada_con después</th><th>Lista activa</th></tr></thead><tbody>${plan.originales.map(o => `<tr><td class="mono">${esc(o.numero_po)}</td><td>${esc(o.consolidada_con_antes || '—')}</td><td>${esc(o.consolidada_con)}</td><td>se oculta</td></tr>`).join('')}</tbody></table></div>`;
}
function consRefrescar() {
  const st = S.cons; if (!st) return;
  const plan = consConstruir(st); st.plan = plan;
  const pt = $('consPendTxt'); if (pt) pt.textContent = plan.pend.length ? `· faltan ${plan.pend.length}: ${plan.pend.join(', ')}` : '· todo resuelto';
  if (pt) pt.classList.toggle('ok', !plan.pend.length);
  $('consAvisos').innerHTML = plan.errs.map(e => `<div class="cons-err">✖ ${esc(e)}</div>`).join('') + plan.warns.map(w => `<div class="cons-warn">⚠ ${esc(w)}</div>`).join('');
  $('consResultado').innerHTML = consResultadoHtml(plan, st);
  const se = document.querySelector('[data-cf="eta_estimada_fpk"]');
  if (se) { const c = st.an.campos.find(x => x.f.k === 'eta_estimada_fpk'); const html = consOpcionesHtml(c, st.elec[c.f.k]); if (se.innerHTML !== html) { se.innerHTML = html; se.value = st.elec[c.f.k].sel; } }
  $('consOk').disabled = !!(plan.pend.length || plan.errs.length);
  $('consOk').classList.toggle('opacity-60', $('consOk').disabled);
}
function consAbrir() {
  const rows = [...S.sel].map(id => S.rows.find(r => r.id === id)).filter(Boolean);
  const chk = consChequeo(rows);
  if (!chk.ok) { toast(chk.msg, false); return; }           // sin vista previa si no cumple
  const nu = consNumero(rows), mats = consMateriales(rows), an = consAnalizar(rows);
  const conVal = rows.filter(r => r.valor_po !== null && r.valor_po !== undefined);
  const pagos = consDetallePagos(rows);
  const obs = rows.filter(r => String(r.observaciones || '').trim()).map(r => `PO ${r.numero_po}: ${String(r.observaciones).trim()}`).join('\n');
  const cc = [...new Set(rows.map(r => String(r.consolidada_con || '').trim()).filter(Boolean))].join(' | ');
  const pagosCopia = rows.flatMap(r => pagosReg(r).map(g => ({ ...g, po: g.po || String(r.numero_po) })));
  S.cons = { rows, an, nu, gruposProv: gruposProveedor(rows), bultosInfo: consBultos(rows), bultos: consBultos(rows).valor, peso: consSuma(rows, 'peso_kg'), vol: consSuma(rows, 'volumen_m3'), emb: consEmbarque(rows), pagosReg: pagosCopia, mats, pais: chk.pais, numero: nu.numero, valor: conVal.length ? String(Math.round(conVal.reduce((s, r) => s + Number(r.valor_po), 0) * 100) / 100) : '', valorOk: false, obs, cc, pagos, elec: {}, confirmado: false };
  an.campos.filter(consNecesitaElegir).forEach(c => { S.cons.elec[c.f.k] = { sel: c.sumaPre ? '__suma__' : c.sugerido !== null ? String(c.sugerido) : '', otro: '', tocado: false }; });
  $('consTitle').textContent = `Consolidar ${rows.length} POs · ${nu.numero}`;
  consRender(); consRefrescar();
  openModal($('modalCons'), null, $('consNumero'));
}
function consEvento(e) {
  const st = S.cons; if (!st) return; const t = e.target;
  if (t.matches('[data-cf]')) { st.elec[t.dataset.cf].sel = t.value; st.elec[t.dataset.cf].tocado = true; const o = document.querySelector(`[data-cfo="${t.dataset.cf}"]`); if (o) o.classList.toggle('hidden', t.value !== '__otro__'); }
  else if (t.matches('[data-cfo]')) st.elec[t.dataset.cfo].otro = t.value;
  else if (t.id === 'consNumero') st.numero = t.value;
  else if (t.id === 'consEmb') { st.emb.valor = t.value; st.emb.ok = false; const ck = $('consEmbOk'); if (ck) ck.checked = false; }
  else if (t.id === 'consEmbOk') st.emb.ok = t.checked;
  else if (t.id === 'consValor') { st.valor = t.value; st.valorOk = false; $('consValorOk').checked = false; }
  else if (t.id === 'consValorOk') st.valorOk = t.checked;
  else if (t.id === 'consBultos') st.bultos = t.value;
  else if (t.id === 'consObs') st.obs = t.value;
  else if (t.id === 'consCC') st.cc = t.value;
  else return;
  st.confirmado = false; consRefrescar();
}
async function consConfirmar() {
  const st = S.cons, plan = st && st.plan; if (!plan || plan.pend.length || plan.errs.length) return;
  if (S.testMode) { st.confirmado = true; consRefrescar(); toast('Copia de prueba: no se guardó nada. Abajo está lo que se haría.', false); $('consResultado').scrollIntoView({ block: 'nearest' }); return; }
  const btn = $('consOk'); btn.disabled = true; btn.classList.add('opacity-60');
  let creada = null;
  try {
    const out = await api('importaciones', { method: 'POST', body: plan.fila });                  // 1) crear la consolidada
    creada = Array.isArray(out) && out[0] ? out[0] : null;
    for (const o of plan.originales) {                                                             // 2) marcar las originales (no se borran)
      const upd = await api('importaciones?id=eq.' + encodeURIComponent(o.id), { method: 'PATCH', body: { consolidada_con: o.consolidada_con, updated_at: new Date().toISOString() } });
      if (Array.isArray(upd) && !upd.length) throw new Error(`No se actualizó la PO ${o.numero_po} (¿permisos?).`);
    }
    closeModal(); S.sel.clear(); toast(`PO ${plan.fila.numero_po} creada; ${plan.originales.length} originales marcadas.`);
    await loadAll(); if (creada) openDetail(creada.id);
  } catch (e) {
    $('consAvisos').insertAdjacentHTML('afterbegin', `<div class="cons-err">✖ ${creada ? `Se creó la PO ${esc(plan.fila.numero_po)} pero no se pudieron marcar todas las originales: ` : 'No se pudo crear la consolidada: '}${esc(friendlyError(e))}</div>`);
    if (creada) loadAll();
  } finally { btn.disabled = false; btn.classList.remove('opacity-60'); }
}

// ------------------------------------------------------------------ KPI
function aggregate(rows, keyFn) {
  const m = new Map();
  rows.forEach(r => {
    const k = keyFn(r); if (k == null) return;
    const a = m.get(k) || { key: k, n: 0, ok: 0, lt: [], dv: [] };
    if (r.llego_a_tiempo !== null && r.llego_a_tiempo !== undefined) { a.n++; if (r.llego_a_tiempo) a.ok++; a.dv.push(r.dias_vs_eta_oc); }
    if (r.leadtime_real_dias !== null && r.leadtime_real_dias !== undefined) a.lt.push(r.leadtime_real_dias);
    m.set(k, a);
  });
  return [...m.values()].map(a => ({ ...a, pct: pct(a.ok, a.n), ltAvg: a.lt.length ? a.lt.reduce((s, x) => s + x, 0) / a.lt.length : null, dvAvg: a.dv.length ? a.dv.reduce((s, x) => s + x, 0) / a.dv.length : null }));
}
const pctCls = p => p === null ? 'text-slate-600' : p >= 80 ? 'text-emerald-700' : p >= 60 ? 'text-amber-700' : 'text-rose-700';
function kpiTable(list, label, fmtKey = k => esc(k)) {
  return `<div class="overflow-x-auto"><table class="ktbl"><thead><tr><th>${esc(label)}</th><th class="n">PO llegadas</th><th class="n">A tiempo</th><th class="n">% a tiempo</th><th class="n">Tiempo total prom. (d)</th><th class="n">Días prom. frente a ETA OC</th></tr></thead><tbody>
  ${list.map(a => `<tr><td class="font-medium text-slate-800">${fmtKey(a.key)}</td><td class="n">${a.n}</td><td class="n">${a.ok}</td><td class="n font-bold ${pctCls(a.pct)}">${a.pct === null ? '—' : a.pct.toLocaleString('es-CO') + ' %'}</td><td class="n">${a.ltAvg === null ? '—' : fnum(a.ltAvg, 1)}</td><td class="n">${a.dvAvg === null ? '—' : (a.dvAvg > 0 ? '+' : '') + fnum(a.dvAvg, 1)}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function svgMonth(list) {
  if (!list.length) return '<p class="text-sm text-slate-600">Sin datos.</p>';
  const W = Math.max(640, list.length * 84), H = 250, pl = 44, pr = 84, pt = 24, pb = 36, bw = Math.min(40, (W - pl - pr) / list.length * 0.6);
  const maxLt = Math.max(...list.map(a => a.ltAvg || 0), 1);
  const x = i => pl + (i + 0.5) * (W - pl - pr) / list.length, yP = p => pt + (H - pt - pb) * (1 - p / 100), yL = l => pt + (H - pt - pb) * (1 - l / (maxLt * 1.1));
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="min-width:${W}px;max-height:270px" font-family="inherit" role="img" aria-label="Cumplimiento y tiempo total por mes de llegada">`;
  [0, 25, 50, 75, 100].forEach(g => { s += `<line x1="${pl}" x2="${W - pr}" y1="${yP(g)}" y2="${yP(g)}" stroke="#f1f5f9"/><text x="${pl - 6}" y="${yP(g) + 3}" font-size="12" text-anchor="end" fill="#475569">${g}%</text>`; });
  list.forEach((a, i) => {
    const p = a.pct || 0, c = a.pct >= 80 ? '#10b981' : a.pct >= 60 ? '#f59e0b' : '#f43f5e';
    s += `<rect x="${x(i) - bw / 2}" y="${yP(p)}" width="${bw}" height="${yP(0) - yP(p)}" rx="4" fill="${c}" opacity=".85"><title>${fmes(a.key)}: ${a.pct ?? 0}% (${a.ok}/${a.n})</title></rect>`;
    s += `<text x="${x(i)}" y="${yP(p) - 4}" font-size="12" text-anchor="middle" fill="#334155" font-weight="700">${a.pct ?? 0}% · ${a.n}</text>`;
    s += `<text x="${x(i)}" y="${H - pb + 14}" font-size="12" text-anchor="middle" fill="#475569">${fmes(a.key)}</text>`;
  });
  const pts = list.map((a, i) => a.ltAvg === null ? null : [x(i), yL(a.ltAvg)]).filter(Boolean);
  if (pts.length) {
    s += `<polyline fill="none" stroke="#2563eb" stroke-width="2" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
    list.forEach((a, i) => { if (a.ltAvg !== null) s += `<circle cx="${x(i)}" cy="${yL(a.ltAvg)}" r="3.5" fill="#2563eb"/><text x="${x(i) + 6}" y="${yL(a.ltAvg) + 12}" font-size="12" fill="#2563eb">${Math.round(a.ltAvg)} d</text>`; });
  }
  return s + `<text x="${W - pr + 4}" y="${pt + 4}" font-size="12" fill="#2563eb">tiempo total</text></svg>`;
}
function svgBarsH(list) {
  const rows = list.filter(a => a.n > 0).sort((a, b) => (b.pct - a.pct) || (b.n - a.n) || a.key.localeCompare(b.key)); if (!rows.length) return '';
  const rh = 24, W = 600, lw = 230, H = rows.length * rh + 10;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" font-family="inherit" role="img" aria-label="Cumplimiento por proveedor, de mayor a menor">`;
  rows.forEach((a, i) => {
    const y = 5 + i * rh, w = (W - lw - 70) * (a.pct / 100), c = a.pct >= 80 ? '#10b981' : a.pct >= 60 ? '#f59e0b' : '#f43f5e';
    const name = a.key.length > 30 ? a.key.slice(0, 29) + '…' : a.key;
    s += `<text x="${lw - 6}" y="${y + 13}" font-size="12" text-anchor="end" fill="#334155">${esc(name)}</text>`;
    s += `<rect x="${lw}" y="${y + 3}" width="${W - lw - 70}" height="13" rx="3" fill="#f1f5f9"/><rect x="${lw}" y="${y + 3}" width="${Math.max(w, 1)}" height="13" rx="3" fill="${c}"/>`;
    s += `<text x="${W - 66}" y="${y + 14}" font-size="12" fill="#334155" font-weight="700">${a.pct}% (${a.ok}/${a.n})</text>`;
  });
  return s + '</svg>';
}
function renderKpi() {
  const R = S.rows;
  const all = aggregate(R, () => 'Total')[0] || { n: 0, ok: 0, pct: null, ltAvg: null };
  const venc = R.filter(r => r._venc), act = R.filter(r => !CERRADOS.includes(r._estado));
  const card = (t, v, sub, cls, ic) => `<div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm"><div class="flex items-center justify-between"><span class="text-xs uppercase tracking-wider font-bold text-slate-600">${t}</span><i data-lucide="${ic}" class="w-4 h-4 ${cls}"></i></div><div class="text-3xl font-extrabold mt-1 ${cls}">${v}</div><div class="text-xs text-slate-500 mt-1">${sub}</div></div>`;
  $('kpiCards').innerHTML =
    card('Cumplimiento vs ETA OC', all.pct === null ? '—' : all.pct.toLocaleString('es-CO') + ' %', `${all.ok} a tiempo de ${all.n} PO llegadas`, pctCls(all.pct), 'target') +
    card('Tiempo total promedio', all.ltAvg === null ? '—' : fnum(all.ltAvg, 1) + ' d', `Envío OC → llegada Firplak (${all.lt ? all.lt.length : 0} PO)`, 'text-blue-700', 'timer') +
    card('PO activas', act.length, 'En producción, tránsito, aduana, conteo o liquidación', 'text-slate-800', 'package') +
    card('PO vencidas', venc.length, 'Activas con ETA (FPK u OC) ya pasada', 'text-rose-700', 'alert-circle');
  // KPI de vaciado: días calendario; solo pares con ambas fechas. Con lotes, vaciado → pago se cuenta por lote activo.
  {
    const a = [], b = []; let nPo = 0, nLotes = 0;
    R.forEach(r => {
      const t = tiemposVaciado(r, nacLista(r));
      if (t.llegada !== null) a.push(t.llegada);
      t.pagos.forEach(p => { if (p.dias !== null) { b.push(p.dias); if (p.lote !== null) nLotes++; else nPo++; } });
    });
    const prom = x => x.length ? fnum(x.reduce((s, d) => s + d, 0) / x.length, 1) + ' d' : '—';
    const partes = []; if (nPo) partes.push(nPo + ' PO'); if (nLotes) partes.push(nLotes + (nLotes === 1 ? ' lote' : ' lotes'));
    const cuenta = partes.length ? partes.join(' + ') : '0 PO';
    $('kpiCards').insertAdjacentHTML('beforeend',
      card('Llegada a puerto → vaciado', prom(a), 'Promedio de días calendario (n = ' + a.length + ' PO)', 'text-blue-700', 'timer') +
      card('Vaciado → pago de impuestos', prom(b), 'Promedio de días calendario (n = ' + cuenta + ')', 'text-blue-700', 'timer'));
  }
  const byMonth = aggregate(R, r => r.fecha_llegada_firplak ? r.fecha_llegada_firplak.slice(0, 7) : null).sort((a, b) => a.key.localeCompare(b.key));
  $('chartMonth').innerHTML = svgMonth(byMonth);
  $('tblMonth').innerHTML = kpiTable(byMonth, 'Mes de llegada', k => esc(fmes(k)));
  const byProv = aggregate(R, r => r.proveedor).sort((a, b) => (b.n - a.n) || a.key.localeCompare(b.key));
  $('chartProv').innerHTML = svgBarsH(byProv) || '<p class="text-sm text-slate-600">Todavía no hay PO llegadas para comparar proveedores.</p>';
  $('tblProv').innerHTML = kpiTable(byProv.filter(a => a.n > 0), 'Proveedor') + (byProv.some(a => !a.n) ? `<p class="text-xs text-slate-600 mt-2">Sin llegadas aún: ${byProv.filter(a => !a.n).map(a => esc(a.key)).join(', ')}.</p>` : '');
  $('tblResp').innerHTML = kpiTable(aggregate(R, r => r.responsable || 'Sin asignar').sort((a, b) => a.key.localeCompare(b.key)), 'Responsable');
  $('tblVencidas').innerHTML = venc.length ? `<table class="ktbl"><thead><tr><th># PO</th><th>Proveedor</th><th>Responsable</th><th>Estado</th><th class="n">ETA usada</th><th class="n">Días</th></tr></thead><tbody>${venc.sort((a, b) => (a.eta_estimada_fpk || a.eta_segun_oc).localeCompare(b.eta_estimada_fpk || b.eta_segun_oc)).map(r => { const ref = r.eta_estimada_fpk || r.eta_segun_oc; return `<tr class="row-link cursor-pointer hover:bg-rose-50" data-id="${esc(r.id)}" tabindex="0" aria-label="Abrir PO ${esc(r.numero_po)}"><td class="font-bold">${esc(r.numero_po)}</td><td>${esc(r.proveedor)}</td><td>${esc(r.responsable || '—')}</td><td>${esc(r._estado)}</td><td class="n">${fdate(ref)}</td><td class="n text-rose-700 font-bold">+${ddiff(todayBog(), ref)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="text-sm text-slate-600">No hay PO vencidas.</p>';
  icons();
}


// ------------------------------------------------------------------ desconsolidar (Catalina, 30/12/2026)
// Deshace una consolidación sin borrar nada: cada PO original recupera su consolidada_con anterior y vuelve a la lista activa.
// La fila consolidada se oculta marcándola «Desconsolidada» en consolidada_con (como las originales ocultas); sus demás datos no se tocan.
const DESCONS_PREF = 'Desconsolidada';
const esDesconsolidada = r => String(r?.consolidada_con || '').trim().toLowerCase().startsWith(DESCONS_PREF.toLowerCase());
// «Consolidada en N | antes: X» → X; sin « | antes: » → null.
function consolidadaConAnterior(cc) {
  const s = String(cc || ''), marca = ' | antes: ', i = s.indexOf(marca);
  return i >= 0 ? s.slice(i + marca.length) : null;
}
const DESCONS_IGNORAR = new Set(['id', 'created_at', 'updated_at', 'consolidada_con', 'numero_po', 'leadtime_real_dias', 'proveedor_id', 'proveedor', 'pais',
  'estado_eta', 'prioridad', 'responsable_id', 'responsable', 'eta_estimada_fpk', 'llego_a_tiempo', 'dias_vs_eta_oc']);
function desconsVacio(v) { return v === null || v === undefined || v === '' || v === false || (Array.isArray(v) && !v.length); }
function desconsNorm(k, v) {
  if (k === 'pagos' && Array.isArray(v)) return JSON.stringify(v.map(p => { const { po, ...resto } = p || {}; return JSON.stringify(Object.keys(resto).sort().map(x => [x, resto[x]])); }).sort());
  if (k === 'materiales' && Array.isArray(v)) return JSON.stringify(v.map(m => JSON.stringify([m.codigo, m.descripcion, Number(m.cantidad), m.unidad || null])).sort());
  if (typeof v === 'number' || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v))) return String(Number(v));
  return JSON.stringify(v ?? null);
}
function desconsTexto(k, v) {
  const f = FIELDS.find(x => x.k === k);
  if (k === 'pagos') return pagosReg({ pagos: v }).map(p => [p.po ? 'PO ' + p.po : '', p.concepto || '', p.fecha ? fdate(p.fecha) : '', p.valor != null ? (p.unidad === '%' ? fnum(p.valor) + ' %' : 'USD ' + fnum(p.valor)) : '', p.nota || ''].filter(Boolean).join(' ')).join('; ');
  if (k === 'materiales') return v.length + ' línea' + (v.length === 1 ? '' : 's') + ': ' + v.map(m => (m.codigo || '') + ' × ' + fnum(m.cantidad, 3)).join(', ');
  if (f && f.t === 'date') return fdate(v);
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (f && f.t === 'number') return fnum(v, 3);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}
// Datos de la fila consolidada que ninguna original tiene igual: solo existen en la consolidada, o son distintos (sumas, uniones, cambios posteriores).
function desconsDatosSoloConsol(c, orig) {
  const out = [];
  Object.keys(c).forEach(k => {
    if (DESCONS_IGNORAR.has(k) || k.startsWith('_') || k.endsWith('_fuente')) return;
    const v = c[k]; if (desconsVacio(v)) return;
    const vals = orig.map(o => o[k]);
    if (vals.some(x => !desconsVacio(x) && desconsNorm(k, x) === desconsNorm(k, v))) return;
    const f = FIELDS.find(x => x.k === k);
    out.push({ k, label: f ? f.label : k, valor: desconsTexto(k, v), solo: vals.every(desconsVacio) });
  });
  return out;
}
function desconsPlan(c) {
  const orig = originalesDe(c);
  const lotes = nacLista(c);
  const bloqueos = [];
  if (!orig.length) bloqueos.push('Esta PO no tiene PO originales vinculadas.');
  if (lotes.length) bloqueos.push('La PO consolidada tiene ' + lotes.length + ' lote' + (lotes.length === 1 ? '' : 's') + ' de nacionalización parcial. No se puede desconsolidar sin perder ese seguimiento.');
  if (esDesconsolidada(c)) bloqueos.push('Esta fila ya fue desconsolidada.');
  return {
    c, orig, bloqueos,
    originales: orig.map(o => ({ id: o.id, numero_po: o.numero_po, antes: o.consolidada_con, despues: consolidadaConAnterior(o.consolidada_con) })),
    datos: desconsDatosSoloConsol(c, orig),
    marca: DESCONS_PREF + (c.consolidada_con ? ' | antes: ' + c.consolidada_con : ''),
  };
}
function desconsBoton(r) {
  const b = $('btnDescons'); if (!b) return;
  b.classList.toggle('hidden', !(r && !esDesconsolidada(r) && originalesDe(r).length));
}
function desconsAbrir() {
  const c = S.current; if (!c) return;
  const p = desconsPlan(c); S.descons = p;
  $('desconsTitle').textContent = 'Desconsolidar PO ' + c.numero_po;
  const filas = p.originales.map(o => '<tr><td class="mono">' + esc(o.numero_po) + '</td><td class="text-xs">' + esc(o.antes || '—') + '</td><td class="text-xs">' + esc(o.despues === null ? '(vacío)' : o.despues) + '</td></tr>').join('');
  const datos = p.datos.length
    ? '<ul class="list-disc pl-5 space-y-1">' + p.datos.map(d => '<li><b>' + esc(d.label) + ':</b> <span class="whitespace-pre-line">' + esc(d.valor) + '</span> <span class="text-xs text-slate-500">(' + (d.solo ? 'solo en la consolidada' : 'distinto de las originales') + ')</span></li>').join('') + '</ul>'
    : '<p>No hay datos que existan solo en la fila consolidada.</p>';
  $('desconsBody').innerHTML = p.bloqueos.length
    ? '<div class="cons-err">✖ No se puede desconsolidar:</div><ul class="list-disc pl-5">' + p.bloqueos.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>'
    : '<p>Vas a deshacer la consolidación <b>' + esc(c.numero_po) + '</b>.</p>'
      + '<div><div class="cons-h">PO originales que vuelven a la lista activa</div>'
      + '<table class="mat-tbl"><thead><tr><th># PO</th><th>Consolidada con (ahora)</th><th>Consolidada con (después)</th></tr></thead><tbody>' + filas + '</tbody></table>'
      + '<p class="text-xs text-slate-600 mt-1">A cada original solo se le cambia «Consolidada con»: si la marca guardaba « | antes: …», se restaura ese texto; si no, queda vacío. Sus demás datos, materiales, facturas y pagos no cambian.</p></div>'
      + '<div><div class="cons-h">Fila consolidada</div>'
      + '<p>La fila <b>' + esc(c.numero_po) + '</b> no se borra: queda oculta, igual que las PO ya consolidadas, y se puede ver marcando «Mostrar POs ya consolidadas (ocultas)». Sus datos se conservan y la operación se puede revertir.</p></div>'
      + '<div><div class="cons-h">Datos que están solo en la fila consolidada o son distintos de las originales</div>' + datos
      + '<p class="text-xs text-slate-600 mt-1">Estos datos quedan guardados en la fila consolidada oculta, pero no pasan a las originales.</p></div>'
      + '<div id="desconsErr"></div>';
  $('desconsOk').classList.toggle('hidden', !!p.bloqueos.length);
  openModal($('modalDescons'), null, $('desconsCancel'));
}
async function desconsConfirmar() {
  const p = S.descons; if (!p || p.bloqueos.length) return;
  if (S.testMode) { toast('Copia de prueba: no se guarda nada.', false); return; }
  const btn = $('desconsOk'); btn.disabled = true; btn.classList.add('opacity-60');
  const hechos = [];
  const patch = async (id, cc) => {
    const upd = await api('importaciones?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: { consolidada_con: cc, updated_at: new Date().toISOString() } });
    if (Array.isArray(upd) && !upd.length) throw Object.assign(new Error('No se actualizó ninguna fila (¿permisos?).'), { status: 403 });
  };
  try {
    await loadAll();
    const cambio = [p.c, ...p.orig].filter(r => { const a = S.todas.find(x => x.id === r.id); return !a || (a.consolidada_con ?? null) !== (r.consolidada_con ?? null); });
    if (cambio.length) throw new Error('Alguien cambió «Consolidada con» de ' + cambio.map(r => r.numero_po).join(', ') + '. Actualiza la lista y vuelve a intentarlo.');
    const actual = S.todas.find(x => x.id === p.c.id);
    if (actual && nacLista(actual).length) throw new Error('La PO consolidada tiene lotes de nacionalización parcial. No se desconsolidó.');
    for (const o of p.originales) { await patch(o.id, o.despues); hechos.push(o); }
    await patch(p.c.id, p.marca);
    closeModal();
    S.descons = null;
    await loadAll();
    showTab('list'); renderList();
    toast('PO ' + p.c.numero_po + ' desconsolidada. Volvieron a la lista: ' + p.originales.map(o => o.numero_po).join(', ') + '.');
  } catch (e) {
    let extra = '';
    for (const o of hechos.reverse()) { try { await patch(o.id, o.antes ?? null); } catch { extra += ' No se pudo restaurar la marca de la PO ' + o.numero_po + '.'; } }
    const box = $('desconsErr');
    if (box) box.innerHTML = '<div class="cons-err mt-2">✖ No se pudo desconsolidar: ' + esc(friendlyError(e)) + esc(extra) + '</div>';
    else toast('No se pudo desconsolidar: ' + friendlyError(e), false);
    await loadAll();
  } finally { btn.disabled = false; btn.classList.remove('opacity-60'); }
}

// ------------------------------------------------------------------ navegación
function showTab(t) {
  S.tab = t;
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('hidden', p.id !== 'tab-' + t));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  window.scrollTo(0, 0);
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.tab === 'form') { if (S.tab !== 'form') openForm(S.editing && S.tab === 'form' ? S.editing : null); return; }
    showTab(b.dataset.tab);
  }));
  ['fSearch'].forEach(id => $(id).addEventListener('input', renderList));
  ['fResponsable', 'fProveedor', 'fPrioridad', 'fEstado', 'fTodas', 'fOcultas', 'fSoloVencidas', 'fSoloAtrasadas', 'fOrden'].forEach(id => $(id).addEventListener('change', renderList));
  $('btnReload').addEventListener('click', loadAll); $('btnRetry').addEventListener('click', () => (AUTH_REQUIRED && !SB) ? initAuth() : loadAll());
  $('listBody').addEventListener('click', e => { const cell = e.target.closest('td.cons-cell'); if (cell) { const cb = cell.querySelector('[data-sel]'); if (cb) { if (e.target !== cb) cb.checked = !cb.checked; consToggle(cb.dataset.sel, cb.checked); } return; } if (e.target.closest('[data-clear]')) { clearFilters(); return; } const tr = e.target.closest('tr[data-id]'); if (tr) openDetail(tr.dataset.id); });
  $('tblVencidas').addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) openDetail(tr.dataset.id); });
  ['listBody', 'tblVencidas'].forEach(id => $(id).addEventListener('keydown', e => {
    const tr = e.target.closest && e.target.closest('tr[data-id]');
    if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDetail(tr.dataset.id); }
  }));
  $('btnCons').addEventListener('click', consAbrir);
  $('btnConsClear').addEventListener('click', () => { S.sel.clear(); renderList(); });
  $('consCancel').addEventListener('click', closeModal);
  $('consOk').addEventListener('click', consConfirmar);
  ['input', 'change'].forEach(ev => $('consBody').addEventListener(ev, consEvento));
  $('btnDetailToList').addEventListener('click', () => showTab('list'));
  $('btnBackList').addEventListener('click', () => showTab('list'));
  $('btnEditPo').addEventListener('click', () => S.current && openForm(S.current));
  $('dSecciones').addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fact-guardar]'); if (b) facturaOrigGuardarFicha(b); });
  $('dSecciones').addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fechas-guardar]'); if (b) fechasOrigGuardarFicha(b); });
  $('btnSplitPo').addEventListener('click', openSplit);
  $('btnDescons').addEventListener('click', desconsAbrir);
  $('desconsCancel').addEventListener('click', closeModal);
  $('desconsOk').addEventListener('click', desconsConfirmar);
  $('btnSaveForm').addEventListener('click', saveForm);
  // ETA Firplak: siempre calculada; se recalcula al cambiar cualquier fecha base, el tipo de carga o el proveedor
  const etaEv = e => {
    const t = e.target; if (!t || !t.id) return;
    if (['in_fecha_embarque', 'in_fecha_estimada_salida', 'in_eta_puerto', 'in_fecha_llegada_puerto', 'in_fecha_levante', 'in_fecha_salida_puerto', 'in_fecha_llegada_firplak', 'in_tipo_carga', 'in_proveedor_id'].includes(t.id)) setTimeout(etaSync, 0);
  };
  $('poForm').addEventListener('input', etaEv); $('poForm').addEventListener('change', etaEv);
  // Fechas dd/mm/aaaa: agrega las barras mientras se escribe
  document.addEventListener('input', e => { const el = e.target; if (!el.matches('[data-fecha]') || e.inputType?.startsWith('delete')) return; const d = el.value.replace(/\D/g, '').slice(0, 8); el.value = d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; });
  $('btnCancelForm').addEventListener('click', () => { const back = S.editing ? 'detail' : 'list'; S.editing = null; $('navFormLabel').textContent = 'Nueva PO'; showTab(back); });
  $('loginForm').addEventListener('submit', submitLogin);
  $('btnLogout').addEventListener('click', logout);
  showTab('list'); icons(); initAuth();
});
