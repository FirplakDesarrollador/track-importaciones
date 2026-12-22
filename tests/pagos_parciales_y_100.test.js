// Pruebas: «Pago 100%» cubre cualquier condición de pago, y regla de parciales de Catalina:
// «que los parciales nunca generen alertas de pago propias salvo que la original no tenga pagos registrados y la condición de pago lo requiera».
// Servidor local mock_server.py (datos de prueba; no toca Supabase). Las filas de prueba se agregan solo en memoria del navegador.
let chromium;
for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'playwright', ...require('fs').readdirSync('/var/tmp/sand-playwright-runtime').map(d => '/var/tmp/sand-playwright-runtime/' + d + '/node_modules/playwright-core')].filter(Boolean)) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('No encontré playwright-core.'); process.exit(2); }
const BASE = process.env.BASE || 'http://127.0.0.1:8052/';
let ok = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); } };

(async () => {
  await fetch(BASE + '__reset');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('dialog', d => d.accept());
  const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('pageerror ' + e.message));
  await page.goto(BASE, { waitUntil: 'networkidle' }); await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);

  // Filas sintéticas en memoria (no se guardan). Devuelve el resultado de pagoAlertas y pagoChip de la fila indicada.
  const evaluar = (filas, po) => page.evaluate(({ filas, po }) => {
    const base = S.todas[0];
    filas.forEach((f, i) => { S.todas.push({ ...base, id: 'test-' + f.numero_po + '-' + i, consolidada_con: null, observaciones: null, pagos: [], fecha_embarque: null, fecha_traslado: null,
      anticipo1_fecha_pago: null, anticipo2_fecha_pago: null, estado_eta: 'En producción', ...f }); });
    S.todas.forEach(r => { r._estado = estadoPor(r); });
    const r = S.todas.find(x => x.numero_po === po && String(x.id).startsWith('test-')) || S.todas.find(x => x.numero_po === po);
    const a = pagoAlertas(r); r._pago = a;
    return { a, chip: pagoChip(r), detect: parcialDePo(r) };
  }, { filas, po });
  const limpiar = () => page.evaluate(() => { S.todas = S.todas.filter(x => !String(x.id).startsWith('test-')); });
  const sinAlerta = x => x.a.top === null && !x.a.items.some(i => i.nivel !== 'info') && x.chip === '';

  console.log('\n[1] «Pago 100%» cubre condiciones 30/70 y 50/50');
  for (const cond of ['30/70 BL', '30/70 Despacho', '50/50']) {
    const po = 'T100-' + cond.replace(/\W/g, '');
    const x = await evaluar([{ numero_po: po, condicion_pago: cond, fecha_embarque: '2026-10-01', estado_eta: 'En tránsito', pagos: [{ concepto: 'Pago 100%', fecha: '2026-11-06', valor: 100 }] }], po);
    check('PO individual ' + cond + ' con «Pago 100%»: sin alertas y sin chip', sinAlerta(x) && x.a.items.length === 0, x);
    await limpiar();
    const y = await evaluar([{ numero_po: po, condicion_pago: cond, fecha_embarque: '2026-10-01', estado_eta: 'En tránsito', pagos: [] }], po);
    check('control: PO individual ' + cond + ' sin pagos sí alerta', y.a.top !== null, y.a);
    await limpiar();
  }
  // Caso real Jiangmen 1902-1916-1917: 1917 (30/70 BL) pagada con «Pago 100%»
  const j = await page.evaluate(() => {
    const c = S.todas.find(x => x.numero_po === '1902-1916-1917');
    c.pagos = [{ po: '1902', fecha: '2026-09-25', valor: 2012.4, concepto: 'Anticipo 1' }, { po: '1916', fecha: '2026-10-09', valor: 3629.5, concepto: 'Anticipo 1' },
      { po: '1902', fecha: '2026-11-06', valor: 4695.6, concepto: 'Anticipo 2 / Saldo' }, { po: '1916', fecha: '2026-11-06', valor: 8468.9, concepto: 'Anticipo 2 / Saldo' },
      { po: '1917', fecha: '2026-11-06', valor: 2455.02, concepto: 'Pago 100%' }];
    const a = pagoAlertas(c); c._pago = a;
    return { porPo: a.porPo.map(x => ({ po: x.po, cond: x.condicion_pago, top: x.top, items: x.items })), top: a.top, chip: pagoChip(c) };
  });
  const j1917 = j.porPo.find(x => x.po === '1917');
  check('consolidada 1902-1916-1917: 1917 (30/70 BL) con «Pago 100%» queda sin alertas', j1917 && j1917.cond === '30/70 BL' && j1917.items.length === 0 && j1917.top === null, j);
  check('consolidada 1902-1916-1917: 1902 y 1916 pagadas completas, sin alertas', j.porPo.filter(x => x.po !== '1917').every(x => x.top === null), j);
  check('consolidada 1902-1916-1917: sin chip de pago', j.top === null && j.chip === '', j);
  // Consolidada sintética: una PO con «Pago 100%» y otra sin pagos
  const jc = await evaluar([
    { numero_po: 'TC-1', consolidada_con: 'Consolidada en TC-1-TC-2', condicion_pago: '50/50' },
    { numero_po: 'TC-2', consolidada_con: 'Consolidada en TC-1-TC-2', condicion_pago: '30/70 Despacho' },
    { numero_po: 'TC-1-TC-2', condicion_pago: '50/50', pagos: [{ po: 'TC-1', concepto: 'Pago 100%', fecha: '2026-11-01' }] },
  ], 'TC-1-TC-2');
  check('consolidada: PO TC-1 (50/50) con «Pago 100%» sin alertas; TC-2 sin pagos sí alerta', jc.a.porPo.find(x => x.po === 'TC-1').items.length === 0 && jc.a.porPo.find(x => x.po === 'TC-2').top !== null && jc.a.top !== null, jc.a);
  await limpiar();

  console.log('\n[2] Parciales');
  // Caso real 1922-1933 AIR: «Parcial de 1922», 1922 consolidada en 1922-1932 con sus pagos
  const air = await page.evaluate(() => {
    const base = S.todas.find(x => x.numero_po === '1922');
    S.todas.push({ ...base, id: 'test-air', numero_po: '1922-1933 AIR', consolidada_con: null, observaciones: 'Parcial de 1922', condicion_pago: '50/50', pagos: [], estado_eta: 'En producción', fecha_embarque: null, fecha_traslado: null });
    const r = S.todas.find(x => x.id === 'test-air'); r._estado = estadoPor(r);
    const a = pagoAlertas(r); r._pago = a;
    openDetail(r.id);
    const al = document.getElementById('slot_alertas'), pg = document.getElementById('slot_pagos');
    return { a, chip: pagoChip(r), detect: parcialDePo(r), orig: S.todas.find(x => x.numero_po === '1922').consolidada_con,
      alertas: al ? al.textContent : null, pagosTxt: pg ? pg.textContent : null, chipsTop: document.getElementById('dAlertas')?.innerText,
      rojos: al ? al.querySelectorAll('.bg-rose-50, .bg-amber-50').length : -1 };
  });
  check('1922-1933 AIR detectado como «Parcial de 1922»', air.detect === '1922' && air.orig === 'Consolidada en 1922-1932', air);
  check('1922-1933 AIR: sin alertas de pago (top null, sin chip)', sinAlerta(air), air);
  check('1922-1933 AIR: info «pagos controlados en la PO original» mencionando la consolidada 1922-1932', air.a.items.length === 1 && air.a.items[0].nivel === 'info' && /Parcial de PO 1922, consolidada en 1922-1932: pagos controlados en la PO original/.test(air.a.items[0].txt), air.a);
  check('1922-1933 AIR detalle: el info aparece en «Alertas» en gris, sin cajas rojas/amarillas', /pagos controlados en la PO original/.test(air.alertas || '') && air.rojos === 0 && !/pagos controlados/.test(air.pagosTxt || ''), air);
  check('1922-1933 AIR detalle: la sección de pagos conserva su registro', /Sin pagos registrados/.test(air.pagosTxt || ''), air.pagosTxt);
  await limpiar();

  // Parcial real 1914-2: la original 1914 se renombró «1914-1» al dividir y tiene su pago
  const p1914 = await evaluar([{ numero_po: '1914-1', condicion_pago: '100', pagos: [{ concepto: 'Pago 100%', fecha: '2026-10-09' }] },
    { numero_po: '1914-2', condicion_pago: '100', observaciones: 'Parcial de 1914', pagos: [] }], '1914-2');
  check('1914-2 «Parcial de 1914»: encuentra la original renombrada 1914-1 (pagada) → sin alerta', sinAlerta(p1914) && /PO 1914-1: pagos controlados/.test(p1914.a.items[0]?.txt || ''), p1914);

  await limpiar();
  let x = await evaluar([{ numero_po: 'P1', condicion_pago: '50/50', pagos: [{ concepto: 'Anticipo 1', fecha: '2026-11-01' }] },
    { numero_po: 'P1-2', condicion_pago: '50/50', observaciones: 'Parcial de P1', pagos: [] }], 'P1-2');
  check('parcial de original con solo Anticipo 1 → sin alerta (top null, chip vacío)', sinAlerta(x), x);
  await limpiar();
  x = await evaluar([{ numero_po: 'P1', condicion_pago: '50/50', pagos: [] },
    { numero_po: 'P1-2', condicion_pago: '50/50', observaciones: 'Parcial de P1', pagos: [{ concepto: 'Anticipo 1', fecha: '2026-11-01' }] }], 'P1-2');
  check('parcial con pago propio registrado → sin alerta propia', sinAlerta(x), x);
  await limpiar();

  for (const cond of ['30/70 Despacho', '50/50', '100', '30/70 BL']) {
    x = await evaluar([{ numero_po: 'P2', condicion_pago: cond, pagos: [] },
      { numero_po: 'P2-2', condicion_pago: cond, observaciones: 'Parcial de P2', pagos: [] }], 'P2-2');
    check('parcial de original SIN pagos, condición ' + cond + ' → sí alerta apuntando a la PO original', x.a.top !== null && x.a.items.every(i => /^PO original P2: /.test(i.txt)) && x.chip !== '', x);
    await limpiar();
  }
  for (const cond of ['Crédito', 'Factoring', 'Tarjeta', null]) {
    x = await evaluar([{ numero_po: 'P3', condicion_pago: cond, pagos: [] },
      { numero_po: 'P3-2', condicion_pago: cond, observaciones: 'Parcial de P3', pagos: [] }], 'P3-2');
    check('parcial de original sin pagos, condición ' + (cond || 'vacía') + ' (no exigible) → sin alerta', sinAlerta(x), x);
    await limpiar();
  }
  for (const est of ['Terminada', 'Cancelada']) {
    x = await evaluar([{ numero_po: 'P4', condicion_pago: '50/50', pagos: [] },
      { numero_po: 'P4-2', condicion_pago: '50/50', observaciones: 'Parcial de P4', pagos: [], estado_eta: est }], 'P4-2');
    check('parcial ' + est + ' de original sin pagos → sin alerta', sinAlerta(x), x);
    await limpiar();
    x = await evaluar([{ numero_po: 'P4', condicion_pago: '50/50', pagos: [], estado_eta: est },
      { numero_po: 'P4-2', condicion_pago: '50/50', observaciones: 'Parcial de P4', pagos: [] }], 'P4-2');
    check('parcial de original ' + est + ' sin pagos → sin alerta', sinAlerta(x), x);
    await limpiar();
  }
  x = await evaluar([{ numero_po: 'Q1922', condicion_pago: '50/50', pagos: [{ concepto: 'Anticipo 1', fecha: '2026-11-06' }] },
    { numero_po: 'PX AIR', condicion_pago: '50/50', observaciones: 'Parcial de PO Q1922', pagos: [] }], 'PX AIR');
  check('«Parcial de PO Q1922» detecta Q1922 y, con pago en la original, no alerta', x.detect === 'Q1922' && sinAlerta(x) && /Parcial de PO Q1922: pagos controlados/.test(x.a.items[0]?.txt || ''), x);
  await limpiar();
  x = await evaluar([{ numero_po: 'P5', condicion_pago: '50/50', pagos: [] }], 'P5');
  const ctrl = await evaluar([{ numero_po: 'P5-2', condicion_pago: '50/50', pagos: [] }], 'P5-2');
  check('PO sin «Parcial de ...» en observaciones → comportamiento normal (alerta propia)', x.detect === null && ctrl.detect === null && ctrl.a.top !== null && !ctrl.a.parcial, ctrl);
  await limpiar();
  x = await evaluar([{ numero_po: 'P6', condicion_pago: '30/70 BL', pagos: [], observaciones: 'Se hace nacionalización parcial de la tubería flexible' }], 'P6');
  check('«nacionalización parcial de ...» no se toma como parcial', x.detect === null && x.a.top !== null, x);
  await limpiar();

  // Original consolidada pero sin pagos para esa PO en la consolidada ni en la original
  x = await evaluar([
    { numero_po: 'P7', consolidada_con: 'Consolidada en P7-P8', condicion_pago: '50/50', pagos: [] },
    { numero_po: 'P8', consolidada_con: 'Consolidada en P7-P8', condicion_pago: '50/50', pagos: [] },
    { numero_po: 'P7-P8', condicion_pago: '50/50', pagos: [{ po: 'P8', concepto: 'Anticipo 1', fecha: '2026-11-01' }] },
    { numero_po: 'P7 AIR', condicion_pago: '50/50', observaciones: 'Parcial de P7', pagos: [] },
  ], 'P7 AIR');
  check('parcial de original consolidada sin pagos para esa PO → sí alerta de la PO original', x.a.top !== null && /^PO original P7: /.test(x.a.items[0]?.txt || ''), x);
  await limpiar();
  x = await evaluar([
    { numero_po: 'P7', consolidada_con: 'Consolidada en P7-P8', condicion_pago: '50/50', pagos: [] },
    { numero_po: 'P8', consolidada_con: 'Consolidada en P7-P8', condicion_pago: '50/50', pagos: [] },
    { numero_po: 'P7-P8', condicion_pago: '50/50', pagos: [{ po: 'P7', concepto: 'Anticipo 1', fecha: '2026-11-01' }] },
    { numero_po: 'P7 AIR', condicion_pago: '50/50', observaciones: 'Parcial de P7', pagos: [] },
  ], 'P7 AIR');
  check('parcial de original consolidada con pago de esa PO en la consolidada → sin alerta', sinAlerta(x), x);
  await limpiar();

  x = await evaluar([{ numero_po: 'P9 AIR', condicion_pago: '50/50', observaciones: 'Parcial de 9999', pagos: [] }], 'P9 AIR');
  check('parcial cuya original no existe en el tracker → sin alerta roja/amarilla, solo info', sinAlerta(x) && x.a.items.length === 1 && /no se encontró la PO original/.test(x.a.items[0].txt), x);
  await limpiar();

  // Notas reales con texto después del número
  const det = await page.evaluate(() => [parcialDePo({ observaciones: 'Parcial de 1898 - viene con UPS' }), parcialDePo({ observaciones: 'Parcial de 1913, por desabastecimiento' }), parcialDePo({ observaciones: 'DO X\nParcial de 1922' }), parcialDePo({ observaciones: null })]);
  check('notas «Parcial de 1898 - viene con UPS», «Parcial de 1913, por...» y en segunda línea → número limpio', JSON.stringify(det) === JSON.stringify(['1898', '1913', '1922', null]), det);

  check('sin errores de JavaScript en la página', errs.length === 0, errs);
  console.log('\nResultado: ' + ok + ' OK, ' + fail + ' fallas');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
