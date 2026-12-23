// Pruebas: nacionalizaciones parciales (Fase 2, 23/12/2026).
// Corren contra el servidor local mock_server.py (datos de prueba; escrituras solo en memoria; no toca Supabase).
let chromium;
for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'playwright', ...require('fs').readdirSync('/var/tmp/sand-playwright-runtime').map(d => '/var/tmp/sand-playwright-runtime/' + d + '/node_modules/playwright-core')].filter(Boolean)) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('No encontré playwright-core.'); process.exit(2); }
const BASE = process.env.BASE || 'http://127.0.0.1:8052/';
const OUT = process.env.OUT || '';
let ok = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); } };

(async () => {
  await fetch(BASE + '__reset');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('dialog', d => d.accept());
  const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('pageerror ' + e.message));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);

  console.log('[1] Importación normal (sin lotes) sin cambios');
  const normal = await page.evaluate(() => {
    const diffs = [];
    S.todas.forEach(r => {
      const e = estadoPor(r), v = vencidaPor(r);
      if (r._estado !== e || r._venc !== v || r._nac) diffs.push(r.numero_po);
      const cp = { ...r }; nacAplicar(cp);
      if (cp._estado !== r._estado || JSON.stringify(cp._est) !== JSON.stringify(r._est)) diffs.push('aplicar:' + r.numero_po);
    });
    return { diffs, chips: document.querySelectorAll('.nac-chip').length, n: S.todas.length };
  });
  check('sin lotes: estado y vencida iguales a la regla actual (' + normal.n + ' filas)', normal.diffs.length === 0, normal.diffs);
  check('sin lotes: ningún chip Parcial en la lista', normal.chips === 0, normal.chips);

  // Fila base en tránsito con salida de puerto 14/12 (como 1871-1875-1881)
  const mk = (po, lotes) => {
    const base = S.todas.find(r => !CERRADOS.includes(r._estado)) || S.todas[0];
    let r = S.todas.find(x => x.numero_po === po);
    if (!r) { r = { ...base, id: 'test-' + po, numero_po: po, consolidada_con: null }; S.todas.push(r); S.rows.push(r); }
    Object.assign(r, { estado_eta: 'En tránsito', fecha_envio_oc: '2026-08-10', eta_segun_oc: '2026-11-16', fecha_bodega_origen: '2026-09-27', fecha_embarque: '2026-10-04',
      fecha_llegada_puerto: '2026-11-29', fecha_pago_impuestos: null, fecha_levante: null, fecha_salida_puerto: '2026-12-14', fecha_salida_puerto_fuente: 'correo Logistica SAS/Magnum 14/12 (DTA)',
      fecha_llegada_firplak: null, fecha_llegada_firplak_fuente: null, fecha_entrega_conteo: null, fecha_liquidacion: null, fecha_traslado: null,
      dias_vs_eta_oc: null, llego_a_tiempo: null, leadtime_real_dias: null });
    r._eta = etaCalcDe(r); r._estado = estadoPor(r); r._venc = vencidaPor(r); r._est = evaluarEstancamiento(r); r._cons = false;
    r._nacionalizaciones = lotes.map((l, i) => ({ id: 'L' + po + '-' + (i + 1), importacion_id: r.id, orden: i + 1, descripcion: 'Lote ' + (i + 1), estado: 'en_proceso', ...l }));
    nacAplicar(r);
    return r;
  };

  console.log('[2] 2 lotes: 1 llegó a Firplak y 1 pendiente');
  const c2 = await page.evaluate((mkSrc) => {
    const mk = eval('(' + mkSrc + ')');
    const r = mk('T-NAC-A', [
      { descripcion: 'Tubería flexible', fecha_salida_puerto: '2026-12-14', fecha_llegada_firplak: '2026-12-23' },
      { descripcion: 'Resto del embarque', fecha_salida_puerto: '2026-12-14' },
    ]);
    const lote2 = nacFilaLote(r, r._nacionalizaciones[1]);
    renderList();
    const tr = [...document.querySelectorAll('#listBody tr[data-id]')].find(t => t.dataset.id === r.id);
    const chip = tr && tr.querySelector('.nac-chip');
    return { estado: r._estado, lleg: r._nacLlegada, dv: r.dias_vs_eta_oc, lt: r.leadtime_real_dias, llego: r.llego_a_tiempo,
      atrasado: r._nac.atrasado.orden, estLote2: JSON.stringify(r._est) === JSON.stringify(evaluarEstancamiento(lote2)), chip: chip ? chip.textContent : null,
      sync: nacSyncPadre(r, r._nacionalizaciones) };
  }, mk.toString());
  check('no queda Terminada (estado ' + c2.estado + ')', c2.estado !== 'Terminada', c2);
  check('estado derivado del lote pendiente = En tránsito', c2.estado === 'En tránsito', c2.estado);
  check('KPI llegada = null (dias_vs_eta_oc, llego_a_tiempo, leadtime)', c2.lleg === null && c2.dv === null && c2.lt === null && c2.llego === null, c2);
  check('alerta/estancamiento sigue al lote más atrasado (Lote 2)', c2.atrasado === 2 && c2.estLote2, c2);
  check('chip «Parcial 0/2» en la lista', c2.chip === 'Parcial 0/2', c2.chip);
  check('sync padre: salida puerto se mantiene (ambos lotes) y llegada queda null', !('fecha_salida_puerto' in c2.sync) && !('fecha_llegada_firplak' in c2.sync), c2.sync);

  console.log('[3] 1 lote terminado y 1 abierto');
  const c3 = await page.evaluate((mkSrc) => {
    const mk = eval('(' + mkSrc + ')');
    const r = mk('T-NAC-B', [
      { descripcion: 'Tubería flexible', estado: 'terminada', fecha_salida_puerto: '2026-12-14', fecha_llegada_firplak: '2026-12-23' },
      { descripcion: 'Resto del embarque', fecha_salida_puerto: '2026-12-14', fecha_pago_impuestos: '2026-12-18' },
    ]);
    return { estado: r._estado, chip: nacChipTexto(r), lleg: r._nacLlegada, atrasado: r._nac.atrasado.orden };
  }, mk.toString());
  check('chip «Parcial 1/2»', c3.chip === 'Parcial 1/2', c3.chip);
  check('no queda Terminada (estado ' + c3.estado + ', lote atrasado ' + c3.atrasado + ')', c3.estado !== 'Terminada' && c3.atrasado === 2, c3);
  check('KPI llegada sigue null', c3.lleg === null, c3);

  console.log('[4] 2 lotes terminados');
  const c4 = await page.evaluate((mkSrc) => {
    const mk = eval('(' + mkSrc + ')');
    const r = mk('T-NAC-C', [
      { descripcion: 'Tubería flexible', fecha_salida_puerto: '2026-12-14', fecha_llegada_firplak: '2026-12-23', fecha_liquidacion: '2026-12-28' },
      { descripcion: 'Resto del embarque', estado: 'terminada', fecha_salida_puerto: '2026-12-14', fecha_llegada_firplak: '2027-01-08' },
    ]);
    return { estado: r._estado, chip: nacChipTexto(r), lleg: r._nacLlegada, dv: r.dias_vs_eta_oc, lt: r.leadtime_real_dias, venc: r._venc, nivel: r._est.nivel };
  }, mk.toString());
  check('estado Terminada', c4.estado === 'Terminada', c4);
  check('chip «Parcial 2/2»', c4.chip === 'Parcial 2/2', c4.chip);
  check('KPI llegada = max(fecha_llegada_firplak) = 2027-01-08', c4.lleg === '2027-01-08', c4);
  check('dias_vs_eta_oc = 08/01/2027 − 16/11/2026 = 53; leadtime = 08/01/2027 − 10/08/2026 = 151', c4.dv === 53 && c4.lt === 151, c4);
  check('no vencida y estancamiento cerrado', c4.venc === false && c4.nivel === 'cerrada', c4);

  console.log('[5] Lote cancelado ignorado');
  const c5 = await page.evaluate((mkSrc) => {
    const mk = eval('(' + mkSrc + ')');
    const r = mk('T-NAC-D', [
      { descripcion: 'Tubería flexible', estado: 'terminada', fecha_llegada_firplak: '2026-12-23' },
      { descripcion: 'Resto del embarque', estado: 'terminada', fecha_llegada_firplak: '2027-01-05' },
      { descripcion: 'Lote cancelado', estado: 'cancelada' },
    ]);
    const r2 = mk('T-NAC-E', [{ descripcion: 'a', estado: 'cancelada' }, { descripcion: 'b', estado: 'cancelada' }]);
    return { chip: nacChipTexto(r), est: r._estado, lleg: r._nacLlegada, activos: r._nac.activos,
      todosCancel: { nac: r2._nac, igualEstado: r2._estado === estadoPor(r2), igualVenc: r2._venc === vencidaPor(r2), venc: r2._venc, vencPor: vencidaPor(r2), eta: r2._eta && r2._eta.fecha, etaEst: r2.eta_estimada_fpk } };
  }, mk.toString());
  check('cancelado no cuenta: «Parcial 2/2»', c5.chip === 'Parcial 2/2' && c5.activos === 2, c5);
  check('cancelado no afecta KPI: llegada = 2027-01-05 y Terminada', c5.lleg === '2027-01-05' && c5.est === 'Terminada', c5);
  check('todos los lotes cancelados → comportamiento normal (sin _nac)', c5.todosCancel.nac === null && c5.todosCancel.igualEstado && c5.todosCancel.igualVenc, c5.todosCancel);

  console.log('[6] Precarga de Lote 1 y validaciones');
  const c6 = await page.evaluate(() => {
    const padre = { fecha_pago_impuestos: '2026-12-10', fecha_pago_impuestos_fuente: 'manual', fecha_salida_puerto: '2026-12-14', fecha_salida_puerto_fuente: 'correo Logistica SAS/Magnum 14/12 (DTA)', fecha_envio_oc: '2026-08-10' };
    const [l1, l2] = nacPrecargaInicial(padre);
    return { l1, l2, vacio: nacValidar([{ orden: 1, descripcion: '  ', estado: 'en_proceso' }], padre).errs,
      llegadaAntes: nacValidar([{ orden: 1, descripcion: 'x', estado: 'en_proceso', fecha_llegada_firplak: '2026-08-01' }], padre).errs,
      ok: nacValidar([{ orden: 1, descripcion: 'x', estado: 'en_proceso', fecha_llegada_firplak: '2026-12-23' }], padre).errs };
  });
  check('Lote 1 precarga las fechas existentes y sus fuentes', c6.l1.fecha_pago_impuestos === '2026-12-10' && c6.l1.fecha_pago_impuestos_fuente === 'manual' && c6.l1.fecha_salida_puerto === '2026-12-14' && c6.l1.fecha_salida_puerto_fuente === 'correo Logistica SAS/Magnum 14/12 (DTA)', c6.l1);
  check('Lote 2 arranca vacío y en proceso', c6.l2.orden === 2 && c6.l2.estado === 'en_proceso' && ['fecha_pago_impuestos','fecha_levante','fecha_salida_puerto','fecha_llegada_firplak','fecha_entrega_conteo','fecha_liquidacion','fecha_traslado'].every(k => c6.l2[k] === null), c6.l2);
  check('descripción vacía → error', c6.vacio.some(e => /descripción es obligatoria/.test(e)), c6.vacio);
  check('llegada a Firplak anterior al envío OC → error', c6.llegadaAntes.some(e => /anterior al envío de la OC/.test(e)), c6.llegadaAntes);
  check('lote válido → sin errores', c6.ok.length === 0, c6.ok);

  console.log('[7] Sincronización de las 7 fechas de la fila padre');
  const c7 = await page.evaluate(() => {
    const padre = { fecha_pago_impuestos: null, fecha_levante: null, fecha_salida_puerto: '2026-12-14', fecha_salida_puerto_fuente: 'correo Logistica SAS/Magnum 14/12 (DTA)', fecha_llegada_firplak: '2026-12-23', fecha_llegada_firplak_fuente: 'manual', fecha_entrega_conteo: null, fecha_liquidacion: null, fecha_traslado: null };
    const lotes = [
      { orden: 1, estado: 'en_proceso', fecha_pago_impuestos: '2026-12-16', fecha_pago_impuestos_fuente: 'manual', fecha_levante: '2026-12-17', fecha_levante_fuente: 'manual', fecha_salida_puerto: '2026-12-14', fecha_salida_puerto_fuente: 'correo Logistica SAS/Magnum 14/12 (DTA)', fecha_llegada_firplak: '2026-12-23', fecha_llegada_firplak_fuente: 'Catalina White 23/12/2026 (chat)' },
      { orden: 2, estado: 'en_proceso', fecha_pago_impuestos: '2026-12-20', fecha_pago_impuestos_fuente: 'manual', fecha_salida_puerto: '2026-12-14', fecha_salida_puerto_fuente: 'correo Logistica SAS/Magnum 14/12 (DTA)' },
      { orden: 3, estado: 'cancelada' },
    ];
    return { body: nacSyncPadre(padre, lotes), sinActivos: nacSyncPadre(padre, [{ orden: 1, estado: 'cancelada' }]) };
  });
  check('todos los activos tienen pago impuestos → mayor fecha (2026-12-20)', c7.body.fecha_pago_impuestos === '2026-12-20' && c7.body.fecha_pago_impuestos_fuente === 'manual', c7.body);
  check('salida puerto igual en ambos → sin cambio en el padre', !('fecha_salida_puerto' in c7.body) && !('fecha_salida_puerto_fuente' in c7.body), c7.body);
  check('llegada Firplak solo en un lote → padre queda null (con su fuente)', c7.body.fecha_llegada_firplak === null && c7.body.fecha_llegada_firplak_fuente === null, c7.body);
  check('levante solo en un lote → no se escribe (ya era null)', !('fecha_levante' in c7.body), c7.body);
  check('sin lotes activos → no toca la fila padre', Object.keys(c7.sinActivos).length === 0, c7.sinActivos);

  console.log('[8] Interfaz: editor, guardado en memoria y ficha');
  const c8 = await page.evaluate(() => { const r = S.todas.find(x => x.numero_po === 'T-NAC-A'); openDetail(r.id); return { sec: !!document.querySelector('details[data-sec="nacionalizaciones"]'), lotes: document.querySelectorAll('#dsec_nacionalizaciones .nac-lote').length, btn: !!document.querySelector('#dsec_nacionalizaciones [data-nac-agregar]') }; });
  check('ficha muestra la sección «Nacionalizaciones parciales» con 2 lotes y el botón agregar', c8.sec && c8.lotes === 2 && c8.btn, c8);
  if (OUT) { await page.screenshot({ path: OUT + '/03_ficha_parcial_T-NAC-A.png', fullPage: true }); }
  await page.click('#btnEditPo'); await page.waitForTimeout(300);
  const c8b = await page.evaluate(() => ({ ed: !!document.getElementById('nacEditor'), lotes: document.querySelectorAll('#nacEditor [data-nac-lote]').length }));
  check('edición muestra el editor con 2 lotes', c8b.ed && c8b.lotes === 2, c8b);
  if (OUT) { await page.screenshot({ path: OUT + '/04_editar_parcial_T-NAC-A.png', fullPage: true }); }

  await page.evaluate(() => { const r = S.todas.find(x => x.numero_po === '1950'); openDetail(r.id); });
  await page.waitForTimeout(200);
  const c9 = await page.evaluate(() => ({ sec: !!document.querySelector('details[data-sec="nacionalizaciones"]'), lotes: document.querySelectorAll('#dsec_nacionalizaciones .nac-lote').length }));
  check('PO normal: la ficha ofrece la sección sin lotes', c9.sec && c9.lotes === 0, c9);
  await page.evaluate(() => { document.querySelector('details[data-sec="nacionalizaciones"]').open = true; });
  await page.click('#dsec_nacionalizaciones [data-nac-agregar]'); await page.waitForTimeout(300);
  const c9b = await page.evaluate(() => {
    const r = S.todas.find(x => x.numero_po === '1950');
    const vals = [...document.querySelectorAll('#nacEditor [data-nac-lote="0"] [data-nac-k]')].filter(e => NAC_FECHAS.includes(e.dataset.nacK)).map(e => [e.dataset.nacK, e.value]);
    const l2 = [...document.querySelectorAll('#nacEditor [data-nac-lote="1"] [data-nac-k]')].filter(e => NAC_FECHAS.includes(e.dataset.nacK)).map(e => e.value);
    return { lotes: document.querySelectorAll('#nacEditor [data-nac-lote]').length, vals, l2, padre: Object.fromEntries(NAC_FECHAS.map(k => [k, r[k] ? fdate(r[k]) : ''])) };
  });
  check('primera separación: abre Lote 1 precargado y Lote 2 vacío', c9b.lotes === 2 && c9b.vals.every(([k, v]) => v === c9b.padre[k]) && c9b.l2.every(v => v === ''), c9b);
  if (OUT) { await page.screenshot({ path: OUT + '/05_editar_primera_separacion_1950.png', fullPage: true }); }
  await page.click('#btnSaveForm'); await page.waitForTimeout(300);
  const c9c = await page.evaluate(() => ({ txt: document.getElementById('formErrors').textContent, hidden: document.getElementById('formErrors').classList.contains('hidden') }));
  check('guardar con descripción vacía → error visible', !c9c.hidden && /descripción es obligatoria/.test(c9c.txt), c9c);
  await page.fill('#nacEditor [data-nac-lote="0"] [data-nac-k="descripcion"]', 'Lote urgente');
  await page.fill('#nacEditor [data-nac-lote="1"] [data-nac-k="descripcion"]', 'Resto del embarque');
  await page.click('#btnSaveForm'); await page.waitForTimeout(800);
  const writes = await (await fetch(BASE + '__writes')).json();
  const nacPost = writes.filter(w => w.tabla === 'importaciones_nacionalizaciones' && w.method === 'POST');
  check('se crean 2 lotes (POST) sin DELETE', nacPost.length === 2 && !writes.some(w => w.method === 'DELETE'), writes.map(w => w.method + ':' + (w.tabla || 'importaciones')));
  const c9d = await page.evaluate(() => { const r = S.todas.find(x => x.numero_po === '1950'); return { chip: nacChipTexto(r), n: nacLista(r).length }; });
  check('tras guardar, la PO 1950 muestra sus lotes', c9d.n === 2 && /^Parcial \d\/2$/.test(c9d.chip), c9d);
  if (OUT) {
    await page.screenshot({ path: OUT + '/06_ficha_1950_con_lotes.png', fullPage: true });
    await page.click('#btnBackList'); await page.fill('#fSearch', '1950'); await page.waitForTimeout(300); await page.screenshot({ path: OUT + '/02_lista_1950_chip.png' });
    await page.fill('#fSearch', ''); await page.evaluate(() => { document.getElementById('fTodas').checked = true; renderList(); }); await page.waitForTimeout(300); await page.screenshot({ path: OUT + '/01_lista.png' });
  }

  console.log('[9] Quitar lote nuevo, cancelar lote nuevo vacío y cancelar lote existente (corrección 23/12/2026)');
  const nacWrites = async () => (await (await fetch(BASE + '__writes')).json()).filter(w => w.tabla === 'importaciones_nacionalizaciones');
  const allWrites = async () => (await (await fetch(BASE + '__writes')).json());
  const nacRows = async (po) => { const d = await (await fetch(BASE + '__data')).json(); const r = d.find(x => x.numero_po === po); const L = await (await fetch(BASE + '__nac')).json(); return L.filter(l => r && l.importacion_id === r.id).sort((a, b) => a.orden - b.orden); };
  const edState = () => page.evaluate(() => ({
    lotes: NAC_ED.lotes.map(l => ({ id: l.id || null, orden: l.orden, estado: l.estado, descripcion: l.descripcion })),
    activo: NAC_ED.activo,
    dom: [...document.querySelectorAll('#nacEditor [data-nac-lote]')].map(d => ({ t: d.querySelector('.nac-lote-t').textContent, quitar: !!d.querySelector('[data-nac-quitar]'), cancelar: !!d.querySelector('[data-nac-cancel]'),
      ast: /\*/.test(d.querySelector('[data-nac-k="descripcion"]').closest('div').querySelector('label').textContent), req: d.querySelector('[data-nac-k="descripcion"]').hasAttribute('required'), estado: d.querySelector('[data-nac-k="estado"]').value })),
    errHidden: document.getElementById('formErrors').classList.contains('hidden'), err: document.getElementById('formErrors').textContent,
  }));
  const abrirEdicion = async (po) => { await page.evaluate((po) => { const r = S.todas.find(x => x.numero_po === po); openDetail(r.id); }, po); await page.waitForTimeout(200); await page.click('#btnEditPo'); await page.waitForTimeout(300); };

  // 9a. Indicador * y botón «Quitar lote» en un lote nuevo; descartarlo antes de guardar
  await abrirEdicion('1950');
  await page.click('#nacEditor [data-nac-add]'); await page.waitForTimeout(200);
  let e9 = await edState();
  check('al agregar, aparece Lote 3 (nuevo) con «Quitar lote» y sin «Cancelar lote»', e9.dom.length === 3 && e9.dom[2].t === 'Lote 3 (nuevo)' && e9.dom[2].quitar && !e9.dom[2].cancelar, e9.dom);
  check('lotes guardados muestran «Cancelar lote» y no «Quitar lote»', e9.dom[0].cancelar && !e9.dom[0].quitar && e9.dom[1].cancelar && !e9.dom[1].quitar, e9.dom);
  check('* en Descripción presente con estado En proceso', e9.dom.every(d => d.ast && !d.req), e9.dom);
  await page.click('#nacEditor [data-nac-add]'); await page.waitForTimeout(200);
  await page.fill('#nacEditor [data-nac-lote="3"] [data-nac-k="descripcion"]', 'Lote cuatro escrito');
  await page.click('#nacEditor [data-nac-lote="2"] [data-nac-quitar]'); await page.waitForTimeout(200);
  e9 = await edState();
  check('«Quitar lote» descarta el lote nuevo del editor', e9.lotes.length === 3 && e9.dom.length === 3 && !e9.lotes.some(l => l.orden === 4 && !l.id), e9);
  check('el lote nuevo restante conserva lo escrito y se renumera a orden 3 (sin colisión con los guardados 1 y 2)', e9.lotes[2].id === null && e9.lotes[2].orden === 3 && e9.lotes[2].descripcion === 'Lote cuatro escrito' && e9.dom[2].t === 'Lote 3 (nuevo)', e9);
  let w0 = (await nacWrites()).length;
  await page.click('#nacEditor [data-nac-lote="2"] [data-nac-quitar]'); await page.waitForTimeout(200);
  e9 = await edState();
  check('quitados todos los nuevos, quedan los 2 lotes guardados', e9.lotes.length === 2 && e9.lotes.every(l => l.id), e9.lotes);
  await page.click('#btnSaveForm'); await page.waitForTimeout(800);
  let w1 = await nacWrites();
  check('guardar tras descartar: ninguna inserción ni DELETE de lotes', w1.length === w0 && !(await allWrites()).some(w => w.method === 'DELETE'), { antes: w0, despues: w1.length });
  check('BD de prueba: 1950 sigue con 2 lotes', (await nacRows('1950')).length === 2, await nacRows('1950'));

  // 9b. Cancelar un lote nuevo vacío desde el selector de estado
  await abrirEdicion('1950');
  await page.click('#nacEditor [data-nac-add]'); await page.waitForTimeout(200);
  await page.selectOption('#nacEditor [data-nac-lote="2"] [data-nac-k="estado"]', 'cancelada'); await page.waitForTimeout(200);
  e9 = await edState();
  check('Lote 3 (nuevo) en Cancelada: sin * en Descripción y sin atributo required', e9.dom[2].estado === 'cancelada' && !e9.dom[2].ast && !e9.dom[2].req, e9.dom[2]);
  check('* sigue presente en los lotes En proceso', e9.dom[0].ast && e9.dom[1].ast, e9.dom);
  check('Lote 3 (nuevo) cancelado conserva «Quitar lote»', e9.dom[2].quitar, e9.dom[2]);
  if (OUT) { const lote3 = await page.$('#nacEditor [data-nac-lote="2"]'); await page.evaluate(() => document.getElementById('nacEditor').scrollIntoView()); await page.screenshot({ path: OUT + '/fix_lote3_nuevo_cancelada_quitar.png', fullPage: true }); if (lote3) await lote3.screenshot({ path: OUT + '/fix_lote3_nuevo_cancelada_quitar_detalle.png' }); }
  w0 = (await nacWrites()).length;
  await page.click('#btnSaveForm'); await page.waitForTimeout(800);
  e9 = await edState();
  w1 = await nacWrites();
  check('cancelar lote nuevo vacío: no muestra «descripción es obligatoria» y guarda', !/descripción es obligatoria/.test(e9.err) || e9.errHidden, e9);
  check('cancelar lote nuevo vacío: no inserta fila vacía ni hace DELETE', w1.length === w0 && !(await allWrites()).some(w => w.method === 'DELETE'), w1.slice(w0));
  check('BD de prueba: 1950 sigue con 2 lotes (sin lote fantasma)', (await nacRows('1950')).length === 2, await nacRows('1950'));

  // 9c. Cancelar un lote existente con descripción y otro existente sin descripción
  await fetch(BASE + '__reset'); await page.reload({ waitUntil: 'networkidle' }); await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);
  // preparar en memoria del mock: PO con 2 lotes guardados, el segundo sin descripción (caso borde)
  const prep = await page.evaluate(async () => {
    const mkL = async (po) => { const r = S.todas.find(x => x.numero_po === po); return r.id; };
    return { a: await mkL('1950'), b: await mkL('1953') };
  });
  const post = (body) => fetch(BASE + 'api/importaciones_nacionalizaciones', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  await post({ importacion_id: prep.a, orden: 1, descripcion: 'Tubería flexible', estado: 'en_proceso' });
  await post({ importacion_id: prep.a, orden: 2, descripcion: 'Resto del embarque', estado: 'en_proceso' });
  await post({ importacion_id: prep.b, orden: 1, descripcion: 'Lote con descripción', estado: 'en_proceso' });
  await post({ importacion_id: prep.b, orden: 2, descripcion: '', estado: 'en_proceso' });
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);

  await abrirEdicion('1950');
  await page.click('#nacEditor [data-nac-lote="1"] [data-nac-cancel]'); await page.waitForTimeout(200);
  e9 = await edState();
  check('lote existente cancelado (con descripción): queda Cancelada, sin * y sin botón de quitar', e9.lotes[1].estado === 'cancelada' && !e9.dom[1].ast && !e9.dom[1].quitar && !e9.dom[1].cancelar, e9);
  w0 = (await nacWrites()).length;
  await page.click('#btnSaveForm'); await page.waitForTimeout(800);
  e9 = await edState();
  w1 = (await nacWrites()).slice(w0);
  let rows = await nacRows('1950');
  check('lote existente con descripción → Cancelada: guarda sin error', e9.errHidden || !/Corrige antes/.test(e9.err), e9.err);
  check('lote existente con descripción → PATCH estado=cancelada, sin DELETE ni POST', w1.some(w => w.method === 'PATCH' && w.body.estado === 'cancelada') && !w1.some(w => w.method === 'POST') && !(await allWrites()).some(w => w.method === 'DELETE'), w1);
  check('BD de prueba: 1950 conserva sus 2 filas, Lote 2 cancelada', rows.length === 2 && rows[1].estado === 'cancelada' && rows[1].descripcion === 'Resto del embarque', rows);

  await abrirEdicion('1953');
  e9 = await edState();
  check('1953 carga 2 lotes guardados (el segundo sin descripción)', e9.lotes.length === 2 && e9.lotes[1].descripcion === '' && e9.lotes.every(l => l.id), e9.lotes);
  await page.selectOption('#nacEditor [data-nac-lote="1"] [data-nac-k="estado"]', 'cancelada'); await page.waitForTimeout(200);
  await page.selectOption('#nacEditor [data-nac-lote="1"] [data-nac-k="estado"]', 'terminada'); await page.waitForTimeout(200);
  await page.click('#btnSaveForm'); await page.waitForTimeout(600);
  e9 = await edState();
  check('lote existente sin descripción en Terminada: sigue exigiendo la descripción', !e9.errHidden && /Lote 2: la descripción es obligatoria/.test(e9.err), e9.err);
  await page.selectOption('#nacEditor [data-nac-lote="1"] [data-nac-k="estado"]', 'cancelada'); await page.waitForTimeout(200);
  e9 = await edState();
  check('lote existente sin descripción en Cancelada: sin * en Descripción', e9.lotes[1].estado === 'cancelada' && !e9.dom[1].ast && !e9.dom[1].req, e9.dom[1]);
  w0 = (await nacWrites()).length;
  await page.click('#btnSaveForm'); await page.waitForTimeout(800);
  e9 = await edState();
  w1 = (await nacWrites()).slice(w0);
  rows = await nacRows('1953');
  check('lote existente sin descripción → Cancelada: guarda sin «descripción es obligatoria»', e9.errHidden || !/descripción es obligatoria/.test(e9.err), e9.err);
  check('lote existente sin descripción → PATCH estado=cancelada, sin DELETE', w1.some(w => w.method === 'PATCH' && w.body.estado === 'cancelada') && !(await allWrites()).some(w => w.method === 'DELETE'), w1);
  check('BD de prueba: 1953 conserva sus 2 filas, Lote 2 cancelada', rows.length === 2 && rows[1].estado === 'cancelada', rows);

  // 9d. Validación unitaria: cancelado sin descripción y con fecha inválida no bloquea; en proceso sí
  const c9u = await page.evaluate(() => ({
    canc: nacValidar([{ orden: 3, descripcion: '', estado: 'cancelada', fecha_levante: 'invalida:xx' }], {}).errs,
    proc: nacValidar([{ orden: 3, descripcion: '', estado: 'en_proceso' }], {}).errs,
    term: nacValidar([{ orden: 3, descripcion: '', estado: 'terminada' }], {}).errs,
  }));
  check('validación: cancelado sin descripción y con fecha inválida → sin errores', c9u.canc.length === 0, c9u.canc);
  check('validación: en proceso / terminada sin descripción → error', c9u.proc.length === 1 && c9u.term.length === 1, c9u);

  // 9e. Primera separación sin lotes guardados: quitar todos los nuevos vuelve al estado inicial sin llamadas
  await fetch(BASE + '__reset'); await page.reload({ waitUntil: 'networkidle' }); await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);
  await abrirEdicion('1950');
  await page.click('#nacEditor [data-nac-add]'); await page.waitForTimeout(200);
  await page.click('#nacEditor [data-nac-lote="1"] [data-nac-quitar]'); await page.waitForTimeout(200);
  e9 = await edState();
  check('primera separación: quitar Lote 2 deja Lote 1 (nuevo) con orden 1', e9.lotes.length === 1 && e9.lotes[0].orden === 1 && e9.dom[0].t === 'Lote 1 (nuevo)', e9);
  await page.click('#nacEditor [data-nac-lote="0"] [data-nac-quitar]'); await page.waitForTimeout(200);
  e9 = await edState();
  const vacio = await page.evaluate(() => ({ btn: !!document.querySelector('#nacEditor [data-nac-add]'), txt: document.getElementById('nacEditor').textContent }));
  check('quitar todos los nuevos sin lotes guardados: editor vuelve a «Sin nacionalizaciones parciales» y activo=false', e9.lotes.length === 0 && e9.activo === false && vacio.btn && /Sin nacionalizaciones parciales/.test(vacio.txt), { e9, vacio });
  await page.click('#btnSaveForm'); await page.waitForTimeout(600);
  check('guardar tras quitar todos: ninguna escritura de lotes ni DELETE', (await nacWrites()).length === 0 && !(await allWrites()).some(w => w.method === 'DELETE'), await allWrites());

  check('sin errores de JavaScript en la página', errs.length === 0, errs);
  await b.close();
  console.log('\nResultado: ' + ok + ' OK, ' + fail + ' fallas');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
