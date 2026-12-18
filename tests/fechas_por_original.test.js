// Pruebas: fecha envío OC y fecha bodega origen por PO original en consolidadas (caso real Custom Molded 1950 + 1953 + Rising Dragon 1957).
// Servidor local mock_server.py (datos de prueba; escrituras solo en memoria).
let chromium;
for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'playwright', ...require('fs').readdirSync('/var/tmp/sand-playwright-runtime').map(d => '/var/tmp/sand-playwright-runtime/' + d + '/node_modules/playwright-core')].filter(Boolean)) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('No encontré playwright-core.'); process.exit(2); }
const BASE = process.env.BASE || 'http://127.0.0.1:8052/';
let ok = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); } };
const getJSON = async p => (await fetch(BASE.replace(/\/$/, '') + p)).json();

(async () => {
  await fetch(BASE + '__reset');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('dialog', d => d.accept());
  const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('pageerror ' + e.message));
  await page.goto(BASE, { waitUntil: 'networkidle' }); await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);

  console.log('\n[1] Vista previa: Custom 1950 + 1953 + Rising 1957');
  const prev = await page.evaluate(() => {
    S.sel.clear(); ['1950', '1953', '1957'].forEach(n => S.sel.add(S.rows.find(r => r.numero_po === n).id));
    consAbrir();
    const st = S.cons;
    return { selects: [...document.querySelectorAll('#consBody [data-cf]')].map(s => s.dataset.cf), txt: document.getElementById('consFechasOrig')?.innerText,
      fila: st.plan.fila, pend: st.plan.pend, estado: estadoPor(st.plan.fila) };
  });
  check('no se pregunta la fecha de envío OC', !prev.selects.includes('fecha_envio_oc'), prev.selects);
  check('no se pregunta la fecha de bodega origen', !prev.selects.includes('fecha_bodega_origen'), prev.selects);
  check('ya no quedan pendientes de esas fechas', !prev.pend.some(p => /envío OC|bodega/i.test(p)), prev.pend);
  check('vista previa lista las fechas de cada original', /PO 1950: envío OC 30\/11\/2026, bodega origen 09\/12\/2026/.test(prev.txt || '') && /PO 1953: envío OC 07\/12\/2026, bodega origen 16\/12\/2026/.test(prev.txt || '') && /PO 1957: envío OC 10\/12\/2026, bodega origen 16\/12\/2026/.test(prev.txt || ''), prev.txt);
  check('vista previa explica la referencia', /más temprana/.test(prev.txt || '') && /más tardía/.test(prev.txt || ''), prev.txt);
  check('fila: envío OC de referencia = la más temprana (30/11/2026)', prev.fila.fecha_envio_oc === '2026-11-30', prev.fila.fecha_envio_oc);
  check('fila: bodega origen de referencia = la más tardía (16/12/2026, todas llegaron)', prev.fila.fecha_bodega_origen === '2026-12-16', prev.fila.fecha_bodega_origen);
  check('fila: estado sigue En producción', prev.estado === 'En producción', prev.estado);

  console.log('\n[2] Referencias en otros casos');
  const refs = await page.evaluate(() => ({
    faltaBodega: fechasRefConsolidada([{ numero_po: '1', fecha_envio_oc: '2026-10-05', fecha_bodega_origen: '2026-11-01' }, { numero_po: '2', fecha_envio_oc: '2026-10-01', fecha_bodega_origen: null }]),
    sinEnvio: fechasRefConsolidada([{ numero_po: '1', fecha_envio_oc: null }, { numero_po: '2', fecha_envio_oc: '2026-10-01' }]),
    estadoSinBodega: estadoPor({ fecha_envio_oc: '2026-10-01', estado_eta: 'En producción' }),
    estadoConBodega: estadoPor({ fecha_envio_oc: '2026-10-01', fecha_bodega_origen: '2026-11-01', estado_eta: 'En producción' }),
    estadoEmbarcada: estadoPor({ fecha_envio_oc: '2026-10-01', fecha_embarque: '2026-11-29', estado_eta: 'En producción' }),
    estSinHitos: evaluarEstancamiento({ fecha_envio_oc: '2026-10-01', estado_eta: 'En producción' }),
  }));
  check('si alguna original no llegó a bodega, la referencia de bodega queda vacía', refs.faltaBodega.fecha_bodega_origen === null && refs.faltaBodega.bodega_faltan.join() === '2', refs.faltaBodega);
  check('envío OC de referencia = la más temprana aunque otra no tenga', refs.sinEnvio.fecha_envio_oc === '2026-10-01' && refs.sinEnvio.fecha_envio_faltan.join() === '1', refs.sinEnvio);
  check('estado igual con o sin bodega origen (En producción)', refs.estadoSinBodega === 'En producción' && refs.estadoConBodega === 'En producción', refs);
  check('estado con embarque: En tránsito', refs.estadoEmbarcada === 'En tránsito', refs.estadoEmbarcada);

  console.log('\n[3] Confirmar consolidación (solo en memoria)');
  await page.evaluate(() => { document.querySelectorAll('#consBody [data-cf]').forEach(s => { if (!s.value && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
    S.cons.valorOk = true; document.getElementById('consValorOk').checked = true; if (S.cons.emb.requiere) S.cons.emb.ok = true; consRefrescar(); });
  const plan = await page.evaluate(() => ({ pend: S.cons.plan.pend, errs: S.cons.plan.errs }));
  check('sin pendientes ni errores', !plan.pend.length && !plan.errs.length, plan);
  await page.click('#consOk');
  await page.waitForFunction(() => S.todas.some(r => r.numero_po === '1950-1953-1957'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  let writes = await getJSON('/__writes');
  const post = writes.find(w => w.method === 'POST');
  check('POST de la consolidada con referencias 30/11 y 16/12', !!post && post.body.fecha_envio_oc === '2026-11-30' && post.body.fecha_bodega_origen === '2026-12-16', post && { e: post.body.fecha_envio_oc, b: post.body.fecha_bodega_origen });
  let data = await getJSON('/__data');
  check('las originales conservan sus fechas', data.find(r => r.numero_po === '1950').fecha_envio_oc === '2026-11-30' && data.find(r => r.numero_po === '1953').fecha_envio_oc === '2026-12-07' && data.find(r => r.numero_po === '1957').fecha_envio_oc === '2026-12-10' && data.find(r => r.numero_po === '1950').fecha_bodega_origen === '2026-12-09');

  console.log('\n[4] Ficha de detalle');
  const det = await page.evaluate(() => {
    const r = S.rows.find(x => x.numero_po === '1950-1953-1957'); openDetail(r.id);
    const sec = document.querySelector('[data-sec="logistica"]');
    return { lineas: [...sec.querySelectorAll('tr[data-fechas-orig]')].map(tr => [tr.children[0].textContent, tr.querySelector('[data-fe=envio]').value, tr.querySelector('[data-fe=bodega]').value]),
      btn: !!sec.querySelector('[data-fechas-guardar]'), ref: sec.querySelector('.fechas-ref')?.textContent, estado: r._estado };
  });
  check('ficha: una línea por PO original con sus dos fechas', JSON.stringify(det.lineas) === JSON.stringify([['1950', '30/11/2026', '09/12/2026'], ['1953', '07/12/2026', '16/12/2026'], ['1957', '10/12/2026', '16/12/2026']]), det.lineas);
  check('ficha: botón para guardar las fechas de las originales', det.btn);
  check('ficha: muestra la referencia guardada', /envío OC 30\/11\/2026/.test(det.ref || '') && /bodega origen 16\/12\/2026/.test(det.ref || ''), det.ref);

  console.log('\n[5] Guardar desde la ficha: cambiar bodega de 1950 y envío de 1950');
  let antes = (await getJSON('/__writes')).length;
  await page.evaluate(() => { document.querySelector('[data-sec="logistica"]').open = true; });
  const fila1950 = page.locator('[data-sec="logistica"] tr[data-fechas-orig]').nth(0);
  await fila1950.locator('[data-fe=bodega]').fill('18/12/2026');
  await fila1950.locator('[data-fe=envio]').fill('20/11/2026');
  await page.click('[data-fechas-guardar]');
  await page.waitForTimeout(900);
  writes = (await getJSON('/__writes')).slice(antes);
  const w1950 = writes.find(w => w.numero_po === '1950');
  check('PATCH solo a la PO original 1950 con sus dos fechas', writes.filter(w => ['1950', '1953', '1957'].includes(w.numero_po)).length === 1 && w1950 && w1950.body.fecha_bodega_origen === '2026-12-18' && w1950.body.fecha_envio_oc === '2026-11-20', writes);
  const wCons = writes.find(w => w.numero_po === '1950-1953-1957');
  check('la referencia de la consolidada se recalcula (envío 20/11, bodega 18/12)', wCons && wCons.body.fecha_envio_oc === '2026-11-20' && wCons.body.fecha_bodega_origen === '2026-12-18', wCons);
  data = await getJSON('/__data');
  check('1953 y 1957 conservan sus fechas', data.find(r => r.numero_po === '1953').fecha_envio_oc === '2026-12-07' && data.find(r => r.numero_po === '1957').fecha_bodega_origen === '2026-12-16');

  console.log('\n[6] Formulario de edición de la consolidada');
  const frm = await page.evaluate(() => {
    const r = S.rows.find(x => x.numero_po === '1950-1953-1957'); openForm(r);
    return { editor: !!document.getElementById('fechasOrigForm'), ocultos: ['fecha_envio_oc', 'fecha_bodega_origen'].every(k => document.getElementById('in_' + k).closest('div').classList.contains('hidden')),
      lineas: [...document.querySelectorAll('#fechasOrigForm tr[data-fechas-orig]')].map(tr => tr.children[0].textContent + ' ' + tr.querySelector('[data-fe=envio]').value + ' ' + tr.querySelector('[data-fe=bodega]').value) };
  });
  check('formulario: editor de fechas por PO original', frm.editor && frm.lineas.length === 3, frm);
  check('formulario: campos únicos de envío OC y bodega ocultos', frm.ocultos);
  antes = (await getJSON('/__writes')).length;
  await page.locator('#fechasOrigForm tr[data-fechas-orig]').nth(1).locator('[data-fe=bodega]').fill('');
  await page.click('#btnSaveForm');
  await page.waitForTimeout(700);
  // si aparece la confirmación de advertencias, aceptarla
  if (await page.locator('#modalConfirmYes').isVisible().catch(() => false)) { await page.click('#modalConfirmYes'); }
  await page.waitForTimeout(900);
  writes = (await getJSON('/__writes')).slice(antes);
  const f1953 = writes.find(w => w.numero_po === '1953'), fCons = writes.find(w => w.numero_po === '1950-1953-1957');
  check('guardar formulario: PATCH a la PO original 1953 (bodega vacía)', f1953 && f1953.body.fecha_bodega_origen === null && !('fecha_envio_oc' in f1953.body), writes);
  check('guardar formulario: la referencia de bodega de la consolidada queda vacía (no todas llegaron)', fCons && fCons.body.fecha_bodega_origen === null && !('fecha_envio_oc' in fCons.body), fCons);
  const est = await page.evaluate(() => { const r = S.todas.find(x => x.numero_po === '1950-1953-1957'); return { estado: estadoPor(r), b: r.fecha_bodega_origen, e: r.fecha_envio_oc }; });
  check('consolidada sigue En producción sin bodega de referencia', est.estado === 'En producción' && !est.b && est.e === '2026-11-20', est);

  console.log('\n[7] Fecha inválida');
  await page.evaluate(() => { const r = S.rows.find(x => x.numero_po === '1950-1953-1957'); openDetail(r.id); document.querySelector('[data-sec="logistica"]').open = true; });
  antes = (await getJSON('/__writes')).length;
  await page.locator('[data-sec="logistica"] tr[data-fechas-orig]').nth(2).locator('[data-fe=envio]').fill('31/02/2026');
  await page.click('[data-fechas-guardar]');
  await page.waitForTimeout(500);
  writes = (await getJSON('/__writes')).slice(antes);
  const msg = await page.locator('[data-fechas-msg]').innerText();
  check('fecha inválida: no guarda y avisa', writes.length === 0 && /dd\/mm\/aaaa/.test(msg), { writes, msg });

  console.log('\n[8] Consolidadas existentes y PO no consolidada');
  const otros = await page.evaluate(() => {
    const c = S.rows.find(x => x.numero_po === '1922-1932'); openDetail(c.id);
    const lc = [...document.querySelectorAll('[data-sec="logistica"] tr[data-fechas-orig]')].map(tr => tr.children[0].textContent);
    const r = S.rows.find(x => !originalesDe(x).length && !esConsolidada(x)); openDetail(r.id);
    const ficha = !!document.querySelector('#dSecciones .fechas-orig');
    const campos = [...document.querySelectorAll('#dsec_logistica .fld .k')].map(k => k.textContent);
    openForm(r); const form = !!document.getElementById('fechasOrigForm'), vis = ['fecha_envio_oc', 'fecha_bodega_origen'].every(k => !document.getElementById('in_' + k).closest('div').classList.contains('hidden'));
    return { lc, po: r.numero_po, ficha, form, vis, campos };
  });
  check('consolidada existente 1922-1932: líneas de 1922 y 1932', JSON.stringify(otros.lc) === JSON.stringify(['1922', '1932']), otros.lc);
  check('PO no consolidada: sin editor de fechas, campos normales visibles', !otros.ficha && !otros.form && otros.vis, otros);

  check('sin errores de JavaScript en la página', errs.length === 0, errs);
  console.log('\nResultado: ' + ok + ' OK, ' + fail + ' fallas');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
