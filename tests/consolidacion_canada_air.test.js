// Pruebas: Canadá + Air cuenta como USA al consolidar (Canadá aéreo sale por Miami). Caso real: CG AIR 1952 + Symplex 1947.
// Corren contra el servidor local mock_server.py (datos de prueba; escrituras solo en memoria; no toca Supabase).
let chromium;
for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'playwright', ...require('fs').readdirSync('/var/tmp/sand-playwright-runtime').map(d => '/var/tmp/sand-playwright-runtime/' + d + '/node_modules/playwright-core')].filter(Boolean)) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('No encontré playwright-core.'); process.exit(2); }
const BASE = process.env.BASE || 'http://127.0.0.1:8052/';
const REALES = [{"id":"8a2ce5e6-1869-420a-a5a9-e2ab8c7babdf","proveedor_id":"bccc2522-f45f-4da4-9bc0-25b8bcdf4af4","prioridad":"Normal","numero_po":"1952","responsable_id":"02434545-d49f-4d69-8b18-65b64f3af1eb","fecha_envio_oc":"2026-12-03","eta_segun_oc":"2027-02-03","eta_estimada_fpk":"2027-01-01","estado_eta":"En producción","condicion_pago":"Credito","valor_po":"2002.25","anticipo1_fecha_pago":null,"anticipo2_momento":null,"anticipo2_fecha_pago":null,"factura_radicada":true,"embarcador":"Magnum","tipo_carga":"Air","cant_bultos":"1 pallet","peso_kg":"60.78","volumen_m3":"0.470","fecha_bodega_origen":"2026-12-18","fecha_embarque":null,"fecha_llegada_puerto":null,"fecha_pago_impuestos":null,"fecha_salida_puerto":null,"fecha_llegada_firplak":null,"fecha_liquidacion":null,"fecha_traslado":null,"consolidada_con":null,"leadtime_real_dias":null,"observaciones":null,"created_at":"2026-12-09 12:34:08.445976+00","updated_at":"2026-12-22 14:11:53.858+00","materiales":[{"codigo":"CMPD04-0031-000-0000","unidad":null,"cantidad":20,"descripcion":"JET DE AIRE CROMADO"},{"codigo":"CMPD04-0019-000-0000","unidad":null,"cantidad":100,"descripcion":"BOQUILLA SUCCION CROMADA"},{"codigo":"CMPD04-0064-000-0000","unidad":null,"cantidad":5,"descripcion":"MANIFOLD 8 SALIDAS PARA AEROMASAJE"},{"codigo":"CMPD04-0054-000-0000","unidad":null,"cantidad":5,"descripcion":"MANGUERA AIRE 1 1/4IN FLEXIBLE 3PIES CON ABRAZADERAS"},{"codigo":"CMPD04-0306-000-0000","unidad":null,"cantidad":20,"descripcion":"ADAPTADOR 1X1-1/2IN PARA BLOWER"},{"codigo":"CMPD04-0030-000-0000","unidad":null,"cantidad":40,"descripcion":"JET DE AIRE BLANCO"},{"codigo":"CMPD04-0032-000-0000","unidad":null,"cantidad":40,"descripcion":"CODO AERO L CG."},{"codigo":"CMPD04-0033-000-0000","unidad":null,"cantidad":40,"descripcion":"CODO AERO T CG."}],"fecha_levante":null,"factura_radicada_fecha":"2026-12-15","fecha_bodega_origen_fuente":"manual","fecha_embarque_fuente":null,"fecha_llegada_puerto_fuente":null,"fecha_pago_impuestos_fuente":null,"fecha_levante_fuente":null,"fecha_salida_puerto_fuente":null,"fecha_llegada_firplak_fuente":null,"fecha_liquidacion_fuente":null,"fecha_traslado_fuente":null,"anticipo1_fecha_pago_fuente":null,"anticipo2_fecha_pago_fuente":null,"factura_radicada_fecha_fuente":"manual","fecha_entrega_conteo":null,"fecha_entrega_conteo_fuente":null,"pagos":[],"eta_puerto":null,"eta_puerto_fuente":null,"fecha_estimada_salida":"2026-12-26","fecha_estimada_salida_fuente":"manual","pais":"Canadá"},{"id":"0979b565-af11-413c-8f35-ab2f3b2290a0","proveedor_id":"7543cd82-92e1-4ce4-ba0a-40aa057a6015","prioridad":"Normal","numero_po":"1947","responsable_id":"02434545-d49f-4d69-8b18-65b64f3af1eb","fecha_envio_oc":"2026-11-24","eta_segun_oc":"2027-02-24","eta_estimada_fpk":null,"estado_eta":"En producción","condicion_pago":"100 anticipado","valor_po":"863.32","anticipo1_fecha_pago":null,"anticipo2_momento":null,"anticipo2_fecha_pago":null,"factura_radicada":true,"embarcador":"Magnum","tipo_carga":"Air","cant_bultos":null,"peso_kg":null,"volumen_m3":null,"fecha_bodega_origen":null,"fecha_embarque":null,"fecha_llegada_puerto":null,"fecha_pago_impuestos":null,"fecha_salida_puerto":null,"fecha_llegada_firplak":null,"fecha_liquidacion":null,"fecha_traslado":null,"consolidada_con":null,"leadtime_real_dias":null,"observaciones":"ANTICIPO PROGRAMADO DIC 4.2026","created_at":"2026-11-24 20:22:51.937952+00","updated_at":"2026-12-22 15:44:42.742+00","materiales":[{"codigo":"CIPR01-0017-000-0000","unidad":"UN","cantidad":108,"descripcion":"FELPA LANA 7IN 7503HD"}],"fecha_levante":null,"factura_radicada_fecha":"2026-12-17","fecha_bodega_origen_fuente":null,"fecha_embarque_fuente":null,"fecha_llegada_puerto_fuente":null,"fecha_pago_impuestos_fuente":null,"fecha_levante_fuente":null,"fecha_salida_puerto_fuente":null,"fecha_llegada_firplak_fuente":null,"fecha_liquidacion_fuente":null,"fecha_traslado_fuente":null,"anticipo1_fecha_pago_fuente":null,"anticipo2_fecha_pago_fuente":null,"factura_radicada_fecha_fuente":"manual","fecha_entrega_conteo":null,"fecha_entrega_conteo_fuente":null,"pagos":[{"nota":"Wire Banco de Bogotá Miami 20261204X239986","fecha":"2026-12-04","valor":788.32,"fuente":"correo","unidad":"USD","concepto":"Pago 100%"}],"eta_puerto":null,"eta_puerto_fuente":null,"fecha_estimada_salida":null,"fecha_estimada_salida_fuente":null,"pais":"USA"}];   // 1952 (CG AIR, Canadá, Air, bodega origen 18/12) y 1947 (Symplex, USA, Air), copiadas de producción (solo lectura)
let ok = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); } };

(async () => {
  await fetch(BASE + '__reset');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('pageerror ' + e.message));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);

  // Agrega filas de prueba en memoria (no se guarda nada) y devuelve el resultado de consChequeo para los números dados.
  const res = await page.evaluate((REALES) => {
    const prov = n => S.proveedores.find(p => p.nombre === n);
    const base = S.todas.find(r => r.numero_po === '1950');
    const mk = (numero_po, proveedor, tipo_carga, extra = {}) => {
      const p = prov(proveedor);
      const r = { ...base, id: 'test-' + numero_po, numero_po, proveedor_id: p.id, proveedor: p.nombre, pais: p.pais, tipo_carga, consolidada_con: null,
        estado_eta: 'En producción', fecha_bodega_origen: null, fecha_embarque: null, fecha_llegada_puerto: null, fecha_pago_impuestos: null, fecha_levante: null,
        fecha_salida_puerto: null, fecha_llegada_firplak: null, fecha_entrega_conteo: null, fecha_liquidacion: null, fecha_traslado: null, observaciones: null, pagos: [], ...extra };
      r._estado = estadoPor(r); r._cons = false;
      return r;
    };
    const add = r => { if (!S.todas.some(x => x.id === r.id)) { S.todas.push(r); S.rows.push(r); } };
    REALES.forEach(r => add({ ...r, proveedor: prov(r.proveedor_id === prov('CG AIR SYSTEMES INC').id ? 'CG AIR SYSTEMES INC' : 'SYMPLEX INTERNATIONAL, LLC').nombre, pais: r.proveedor_id === prov('CG AIR SYSTEMES INC').id ? 'Canadá' : 'USA', _estado: estadoPor(r), _cons: esConsolidada(r) }));
    const T = [
      mk('T-CG-AIR', 'CG AIR SYSTEMES INC', 'Air'),
      mk('T-CG-AEREO', 'CG AIR SYSTEMES INC', 'Aéreo'),
      mk('T-CG-AIR2', 'CG AIR SYSTEMES INC', 'Air'),
      mk('T-CG-EXP', 'CG AIR SYSTEMES INC', 'Express'),
      mk('T-CG-NULL', 'CG AIR SYSTEMES INC', null),
      mk('T-CG-LCL', 'CG AIR SYSTEMES INC', 'LCL'),
      mk('T-SYM-AIR', 'SYMPLEX INTERNATIONAL, LLC', 'Air'),
      mk('T-RD-AIR', 'RISING DRAGON INTERNATIONAL INC', 'Air'),
      mk('T-CN-AIR', 'GLORY SHANGHAI CO., LTD', 'Air'),
      mk('T-CN-LCL', 'GLORY SHANGHAI CO., LTD', 'LCL'),
      mk('T-CN-LCL2', 'JIANGMEN TI HOUSE CO. LTD', 'LCL'),
      mk('T-CG-TRANSITO', 'CG AIR SYSTEMES INC', 'Air', { fecha_embarque: '2026-12-20' }),
    ];
    T.forEach(add);
    const chk = (...ns) => consChequeo(ns.map(n => S.todas.find(r => r.numero_po === n)));
    const out = { estados: Object.fromEntries(['1952', '1947', 'T-CG-TRANSITO'].map(n => [n, S.todas.find(r => r.numero_po === n)._estado])) };
    out.cgSym = chk('T-CG-AIR', 'T-SYM-AIR');
    out.cgAereoRd = chk('T-CG-AEREO', 'T-RD-AIR');
    out.cgCg = chk('T-CG-AIR', 'T-CG-AIR2');
    out.cgExpSym = chk('T-CG-EXP', 'T-SYM-AIR');
    out.cgAirExp = chk('T-CG-AIR', 'T-CG-EXP');
    out.cgAirCn = chk('T-CG-AIR', 'T-CN-AIR');
    out.cgNullSym = chk('T-CG-NULL', 'T-SYM-AIR');
    out.cgLclSym = chk('T-CG-LCL', 'T-SYM-AIR');
    out.cgExpCgExp = chk('T-CG-EXP', 'T-CG-LCL');
    out.real = chk('1952', '1947');
    out.etapa = chk('T-CG-AIR', 'T-CG-TRANSITO');
    out.usaUsa = chk('1950', '1957');
    out.cnCn = chk('T-CN-LCL', 'T-CN-LCL2');
    out.usaCn = chk('1950', 'T-CN-LCL');
    out.ef = { cgAir: paisConsolidacion(S.todas.find(r => r.numero_po === 'T-CG-AIR')), cgExp: paisConsolidacion(S.todas.find(r => r.numero_po === 'T-CG-EXP')), cgNull: paisConsolidacion(S.todas.find(r => r.numero_po === 'T-CG-NULL')) };
    // Barra de selección con el caso real
    S.sel.clear(); ['1952', '1947'].forEach(n => S.sel.add(S.todas.find(r => r.numero_po === n).id));
    consBarUpdate();
    out.bar = { disabled: document.getElementById('btnCons').disabled, msg: document.getElementById('consMsg').textContent };
    // Vista previa
    const abrir = (...ns) => {
      S.sel.clear(); ns.forEach(n => S.sel.add(S.todas.find(r => r.numero_po === n).id));
      consAbrir();
      const st = S.cons;
      const tabla = [...document.querySelectorAll('#consBody table.mat-tbl')][0];
      const filas = [...tabla.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.innerText.trim()));
      return { abierto: !document.getElementById('modalCons').classList.contains('hidden'), pais: st.pais, cabecera: document.querySelector('#consBody .cons-h')?.innerText,
        filas, proveedores: document.getElementById('consProveedores')?.innerText, errs: st.plan.errs, warns: st.plan.warns, avisos: document.getElementById('consAvisos')?.innerText,
        resultado: document.getElementById('consResultado')?.innerText, eta: st.plan.fila.eta_estimada_fpk, provId: st.plan.fila.proveedor_id, selects: [...document.querySelectorAll('#consBody [data-cf]')].map(s => s.dataset.cf) };
    };
    out.prevReal = abrir('1952', '1947');
    out.prevCgCg = abrir('T-CG-AIR', 'T-CG-AIR2');
    out.prevUsa = abrir('1950', '1957');
    return out;
  }, REALES);

  console.log('\n[1] Canadá Air cuenta como USA');
  check('CG AIR (Canadá, Air) + Symplex (USA, Air) misma etapa → ok, país USA', res.cgSym.ok === true && res.cgSym.pais === 'USA', res.cgSym);
  check('CG AIR (Canadá, «Aéreo») + Rising Dragon (USA, Air) → ok, país USA', res.cgAereoRd.ok === true && res.cgAereoRd.pais === 'USA', res.cgAereoRd);
  check('CG AIR Air + CG AIR Air → ok, país USA', res.cgCg.ok === true && res.cgCg.pais === 'USA', res.cgCg);
  check('paisConsolidacion: Air → USA; Express y sin tipo → Canadá', res.ef.cgAir === 'USA' && res.ef.cgExp === 'Canadá' && res.ef.cgNull === 'Canadá', res.ef);

  console.log('\n[2] Siguen bloqueadas las mezclas que no corresponden');
  check('CG AIR Express + Symplex Air → bloqueado por país (Canadá vs USA)', res.cgExpSym.ok === false && res.cgExpSym.tipo === 'pais' && /Canadá \(T-CG-EXP\)/.test(res.cgExpSym.msg) && /USA \(T-SYM-AIR\)/.test(res.cgExpSym.msg), res.cgExpSym);
  check('CG AIR Air + CG AIR Express → bloqueado (USA por Miami vs Canadá) con motivo claro', res.cgAirExp.ok === false && res.cgAirExp.tipo === 'pais' && /USA \(T-CG-AIR; T-CG-AIR de Canadá Air cuenta como USA porque sale por Miami\)/.test(res.cgAirExp.msg) && /Canadá \(T-CG-EXP\)/.test(res.cgAirExp.msg), res.cgAirExp);
  check('CG AIR Air + China Air → bloqueado (USA vs China)', res.cgAirCn.ok === false && res.cgAirCn.tipo === 'pais' && /USA \(T-CG-AIR; /.test(res.cgAirCn.msg) && /China \(T-CN-AIR\)/.test(res.cgAirCn.msg), res.cgAirCn);
  check('CG AIR sin tipo de carga + Symplex Air → bloqueado (Canadá vs USA)', res.cgNullSym.ok === false && res.cgNullSym.tipo === 'pais' && /Canadá \(T-CG-NULL\)/.test(res.cgNullSym.msg), res.cgNullSym);
  check('CG AIR LCL + Symplex Air → bloqueado (Canadá vs USA)', res.cgLclSym.ok === false && res.cgLclSym.tipo === 'pais' && /Canadá \(T-CG-LCL\)/.test(res.cgLclSym.msg), res.cgLclSym);
  check('CG AIR Express + CG AIR LCL → ok (ambas siguen siendo Canadá)', res.cgExpCgExp.ok === true && res.cgExpCgExp.pais === 'Canadá', res.cgExpCgExp);

  console.log('\n[3] Caso real 1952 (CG AIR) + 1947 (Symplex)');
  console.log('    estados: ' + JSON.stringify(res.estados) + ' · consChequeo: ' + JSON.stringify(res.real));
  check('1952 + 1947: el país ya no bloquea', res.real.tipo !== 'pais', res.real);
  // Nota: en el tracker «bodega origen» sigue contando como «En producción» (estadoPor), así que 1952 (bodega 18/12) y 1947 están en la misma etapa.
  check('caso real 1952 + 1947: misma etapa («En producción» ambas) → se pueden consolidar (ok, país USA)', res.estados['1952'] === res.estados['1947'] && res.real.ok === true && res.real.pais === 'USA', { estados: res.estados, real: res.real });
  check('CG AIR Air en tránsito + CG AIR Air en producción → bloqueado por etapa, no por país', res.etapa.ok === false && res.etapa.tipo === 'etapa', res.etapa);

  console.log('\n[4] Sin regresiones');
  check('USA + USA → ok', res.usaUsa.ok === true && res.usaUsa.pais === 'USA', res.usaUsa);
  check('China + China → ok', res.cnCn.ok === true && res.cnCn.pais === 'China', res.cnCn);
  check('USA + China → bloqueado por país', res.usaCn.ok === false && res.usaCn.tipo === 'pais', res.usaCn);

  console.log('\n[5] Vista previa de consolidación');
  const fila = (p, n) => p.filas.find(f => f[0] === n) || [];
  check('barra: botón habilitado y «Mismo país: USA.» para 1952 + 1947', res.bar.disabled === (res.real.ok !== true) && (res.real.ok ? res.bar.msg === 'Mismo país: USA.' : true), res.bar);
  if (res.real.ok) {
    check('vista previa 1952 + 1947 abre con país USA', res.prevReal.abierto && res.prevReal.pais === 'USA', { pais: res.prevReal.pais, cab: res.prevReal.cabecera });
    check('columna País de 1952 muestra «Canadá → USA (Air por Miami)»', fila(res.prevReal, '1952')[2] === 'Canadá → USA (Air por Miami)', fila(res.prevReal, '1952'));
    check('columna País de 1947 sigue «USA»', fila(res.prevReal, '1947')[2] === 'USA', fila(res.prevReal, '1947'));
    check('sin errores en la vista previa; resultado renderizado', res.prevReal.errs.length === 0 && (res.prevReal.resultado || '').length > 0, { errs: res.prevReal.errs, warns: res.prevReal.warns });
    check('proveedor_id de la consolidada sigue siendo el de la primera PO (1952, CG AIR)', res.prevReal.provId === rows_cg(REALES), res.prevReal.provId);
  }
  check('vista previa CG AIR + CG AIR: ambas «Canadá → USA (Air por Miami)»', fila(res.prevCgCg, 'T-CG-AIR')[2] === 'Canadá → USA (Air por Miami)' && fila(res.prevCgCg, 'T-CG-AIR2')[2] === 'Canadá → USA (Air por Miami)', res.prevCgCg.filas);
  check('vista previa USA + USA sin cambios en la columna País', fila(res.prevUsa, '1950')[2] === 'USA' && fila(res.prevUsa, '1957')[2] === 'USA', res.prevUsa.filas);
  console.log('\n[6] ETA Firplak: Canadá Air usa la regla USA Aéreo');
  const eta = await page.evaluate(() => {
    const prov = n => S.proveedores.find(p => p.nombre === n);
    const CG = prov('CG AIR SYSTEMES INC'), SYM = prov('SYMPLEX INTERNATIONAL, LLC');
    const H = '2026-12-22';
    const e = (pais, o) => { const x = etaDinamica(o, pais, H); return { fecha: x.fecha, dias: x.dias, regla: x.regla, txt: x.txt, sinRegla: !!x.sinRegla, motivo: x.motivo || null }; };
    const limpio = { fecha_llegada_firplak: null, fecha_llegada_puerto: null, eta_puerto: null, fecha_embarque: null, fecha_estimada_salida: null, fecha_levante: null, fecha_salida_puerto: null, eta_estimada_fpk: null };
    const out = {};
    out.salidaCanadaAir = ETA_SALIDA.canada.Air === undefined && ETA_SALIDA.canada.Express === 5;
    out.puerto = e('Canadá', { ...limpio, tipo_carga: 'Air', fecha_llegada_puerto: '2026-12-21' });   // llegada reciente: la ETA (29/12) aún no vence respecto a hoy 22/12
    out.puertoUsa = e('USA', { ...limpio, tipo_carga: 'Air', fecha_llegada_puerto: '2026-12-21' });
    out.etaPuerto = e('Canadá', { ...limpio, tipo_carga: 'Air', eta_puerto: '2026-12-15' });
    out.embarque = e('Canadá', { ...limpio, tipo_carga: 'Air', fecha_embarque: '2026-12-10' });
    out.salidaEst = e('Canada', { ...limpio, tipo_carga: 'Aéreo', fecha_estimada_salida: '2026-12-26' });
    out.express = e('Canadá', { ...limpio, tipo_carga: 'Express', fecha_embarque: '2026-12-10' });
    out.lcl = e('Canadá', { ...limpio, tipo_carga: 'LCL', fecha_embarque: '2026-12-10' });
    out.sinTipo = e('Canadá', { ...limpio, tipo_carga: null, fecha_embarque: '2026-12-10' });
    out.ef = { lcl: paisEfectivo('Canadá', 'LCL'), sinTipo: paisEfectivo('Canadá', null), exp: paisEfectivo('Canadá', 'Express'), air: paisEfectivo('Canadá', 'Air') };
    // etaCalcDe (lista/ficha) con la fila real de CG AIR, en memoria
    const mk = (numero_po, p, tipo, extra) => { const r = { ...S.todas.find(x => x.numero_po === '1950'), ...limpio, id: 'eta-' + numero_po, numero_po, proveedor_id: p.id, proveedor: p.nombre, pais: p.pais, tipo_carga: tipo, consolidada_con: null, estado_eta: 'En producción', fecha_bodega_origen: null, observaciones: null, pagos: [], ...extra }; r._estado = estadoPor(r); r._cons = false; return r; };
    const filas = [
      mk('E-CG-1', CG, 'Air', { fecha_embarque: '2026-12-10' }), mk('E-SYM-1', SYM, 'Air', { fecha_embarque: '2026-12-10' }),
      mk('E-CG-2', CG, 'Air', { eta_puerto: '2026-12-15', fecha_embarque: '2026-12-10' }), mk('E-SYM-2', SYM, 'Air', { eta_puerto: '2026-12-15', fecha_embarque: '2026-12-10' }),
    ];
    filas.forEach(r => { if (!S.todas.some(x => x.id === r.id)) { S.todas.push(r); S.rows.push(r); } });
    out.calcDe = Object.fromEntries(filas.map(r => { const x = etaCalcDe(r); return [r.numero_po, { fecha: x.fecha, regla: x.regla }]; }));
    const abrir = (...ns) => {
      S.sel.clear(); ns.forEach(n => S.sel.add(S.todas.find(r => r.numero_po === n).id));
      consAbrir(); const st = S.cons;
      return { primero: st.rows[0].numero_po, provId: st.plan.fila.proveedor_id, tipo: st.plan.fila.tipo_carga, eta: st.plan.fila.eta_estimada_fpk, regla: st.etaCalc && st.etaCalc.regla, errs: st.plan.errs };
    };
    out.cEmbCG = abrir('E-CG-1', 'E-SYM-1'); out.cEmbSYM = abrir('E-SYM-1', 'E-CG-1');
    out.cPueCG = abrir('E-CG-2', 'E-SYM-2'); out.cPueSYM = abrir('E-SYM-2', 'E-CG-2');
    const r1952 = S.todas.find(r => r.numero_po === '1952');
    const x = etaCalcDe(r1952); out.real1952 = { fecha: x.fecha, regla: x.regla, txt: x.txt, guardada: r1952.eta_estimada_fpk, salida: r1952.fecha_estimada_salida, embarque: r1952.fecha_embarque, puerto: r1952.fecha_llegada_puerto, etaPuerto: r1952.eta_puerto };
    return out;
  });
  check('ETA_SALIDA.canada.Air es undefined (queda solo Express: 5)', eta.salidaCanadaAir, eta.salidaCanadaAir);
  check('CG AIR Air con llegada a puerto 21/12 → 29/12 (USA Aéreo +8), no +6', eta.puerto.fecha === '2026-12-29' && eta.puerto.dias === 8 && eta.puerto.regla === 'USA Aéreo +8 d', eta.puerto);
  check('misma fecha que USA Air con llegada a puerto', eta.puerto.fecha === eta.puertoUsa.fecha, { cg: eta.puerto, usa: eta.puertoUsa });
  check('CG AIR Air con ETA puerto 15/12 → 23/12 (USA Aéreo +8)', eta.etaPuerto.fecha === '2026-12-23' && eta.etaPuerto.regla === 'USA Aéreo +8 d', eta.etaPuerto);
  check('CG AIR Air solo con embarque 10/12 → 20/12 (USA Aéreo +10 por embarque), no +6', eta.embarque.fecha === '2026-12-20' && eta.embarque.dias === 10 && /^USA Aéreo \+10 d/.test(eta.embarque.regla), eta.embarque);
  check('CG AIR «Aéreo» solo con salida estimada 26/12 → 05/01/2027 (+10)', eta.salidaEst.fecha === '2027-01-05' && /^USA Aéreo \+10 d/.test(eta.salidaEst.regla), eta.salidaEst);
  check('el texto de la ETA dice «USA Aéreo» y no «Canadá Aéreo»', /USA Aéreo/.test(eta.embarque.txt) && !/Canadá/.test(eta.embarque.txt), eta.embarque.txt);
  check('CG AIR Express con embarque 10/12 → 15/12 (Canadá Express +5)', eta.express.fecha === '2026-12-15' && eta.express.regla === 'Canadá Express +5 d', eta.express);
  check('CG AIR LCL → sin regla (no se convierte a USA)', eta.lcl.sinRegla && /Canadá LCL/.test(eta.lcl.motivo), eta.lcl);
  check('CG AIR sin tipo de carga → sin regla (no se convierte a USA)', eta.sinTipo.sinRegla && /falta el tipo de carga/.test(eta.sinTipo.motivo), eta.sinTipo);
  check('paisEfectivo: Air → USA; Express, LCL y sin tipo → Canadá', eta.ef.air === 'USA' && eta.ef.exp === 'Canadá' && eta.ef.lcl === 'Canadá' && eta.ef.sinTipo === 'Canadá', eta.ef);
  check('etaCalcDe (lista/ficha): CG AIR Air = Symplex Air', eta.calcDe['E-CG-1'].fecha === eta.calcDe['E-SYM-1'].fecha && eta.calcDe['E-CG-2'].fecha === eta.calcDe['E-SYM-2'].fecha && eta.calcDe['E-CG-1'].fecha === '2026-12-20' && eta.calcDe['E-CG-2'].fecha === '2026-12-23', eta.calcDe);
  check('consolidada CG AIR primero + Symplex (embarque 10/12) → 20/12, USA Aéreo', eta.cEmbCG.primero === 'E-CG-1' && eta.cEmbCG.eta === '2026-12-20' && /^USA Aéreo/.test(eta.cEmbCG.regla || ''), eta.cEmbCG);
  check('consolidada Symplex primero + CG AIR (embarque) → misma ETA', eta.cEmbSYM.primero === 'E-SYM-1' && eta.cEmbSYM.eta === eta.cEmbCG.eta, { cg: eta.cEmbCG, sym: eta.cEmbSYM });
  check('consolidada CG AIR primero + Symplex (ETA puerto 15/12) → 23/12, USA Aéreo', eta.cPueCG.eta === '2026-12-23' && /^USA Aéreo \+8 d/.test(eta.cPueCG.regla || ''), eta.cPueCG);
  check('consolidada Symplex primero + CG AIR (ETA puerto) → misma ETA', eta.cPueSYM.eta === eta.cPueCG.eta, { cg: eta.cPueCG, sym: eta.cPueSYM });
  console.log('    1952 real (fixture local): ' + JSON.stringify(eta.real1952));

  check('sin errores de JavaScript en la página', errs.length === 0, errs);
  console.log('\nResultado: ' + ok + ' OK, ' + fail + ' fallas');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

function rows_cg(R) { return R.find(r => r.numero_po === '1952').proveedor_id; }
