// Pruebas de la consolidación multi-proveedor (caso real: Custom Molded 1950 + 1953 + Rising Dragon 1957).
// Corren contra el servidor local mock.py (datos copiados de producción; escrituras solo en memoria).
// playwright-core: se busca instalado, o en PLAYWRIGHT_CORE, o en el runtime del entorno.
let chromium;
for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'playwright', ...require('fs').readdirSync('/var/tmp/sand-playwright-runtime').map(d => '/var/tmp/sand-playwright-runtime/' + d + '/node_modules/playwright-core')].filter(Boolean)) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('No encontré playwright-core. Instálalo (npm i -D playwright-core) o indica PLAYWRIGHT_CORE.'); process.exit(2); }
const BASE = process.env.BASE || 'http://127.0.0.1:8052/';
let ok = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); } };
const getJSON = async p => (await fetch(BASE.replace(/\/$/, '') + p)).json();

(async () => {
  await fetch(BASE + '__reset');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('pageerror ' + e.message));
  const load = async () => { await page.goto(BASE, { waitUntil: 'networkidle' }); await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0); };
  await load();

  console.log('\n[1] Vista previa de consolidación: Custom 1950 + 1953 + Rising 1957');
  const prev = await page.evaluate(() => {
    S.sel.clear();
    ['1950', '1953', '1957'].forEach(n => S.sel.add(S.rows.find(r => r.numero_po === n).id));
    const chk = consChequeo([...S.sel].map(id => S.rows.find(r => r.id === id)));
    consAbrir();
    const st = S.cons;
    return { chk, numero: st.numero, campos: st.an.campos.map(c => c.f.k + ':' + c.estado),
      selects: [...document.querySelectorAll('#consBody [data-cf]')].map(s => s.dataset.cf),
      proveedores: document.getElementById('consProveedores')?.innerText,
      bultos: document.getElementById('consBultos')?.value, peso: document.getElementById('consPeso')?.innerText, vol: document.getElementById('consVolumen')?.innerText,
      facturas: document.getElementById('consFacturas')?.innerText, pend: st.plan.pend, errs: st.plan.errs, fila: st.plan.fila,
      resultado: document.getElementById('consResultado')?.innerText };
  });
  check('las 3 POs se pueden consolidar (mismo país USA, misma etapa)', prev.chk.ok, prev.chk);
  check('número sugerido 1950-1953-1957', prev.numero === '1950-1953-1957', prev.numero);
  check('no se pregunta el proveedor', !prev.selects.includes('proveedor_id'), prev.selects);
  check('no se pregunta factura radicada ni su fecha', !prev.selects.includes('factura_radicada') && !prev.selects.includes('factura_radicada_fecha'), prev.selects);
  check('no se pregunta cantidad de bultos, peso ni volumen', !['cant_bultos', 'peso_kg', 'volumen_m3'].some(k => prev.selects.includes(k)), prev.selects);
  check('vista previa muestra proveedores agrupados', (prev.proveedores || '').includes('CUSTOM MOLDED PRODUCTS (1950, 1953) + RISING DRAGON INTERNATIONAL INC (1957)'), prev.proveedores);
  check('bultos unidos y editables', prev.bultos === 'PO 1950: 2 cajas + PO 1953: 1 caja + PO 1957: 1 pallet', prev.bultos);
  check('peso sumado 244,49', /244,49/.test(prev.peso || ''), prev.peso);
  check('volumen sumado 2,85', /2,85/.test(prev.vol || ''), prev.vol);
  check('vista previa indica que cada original conserva su factura', /1950: Sí 10\/12\/2026/.test(prev.facturas || '') && /1953: Sí 11\/12\/2026/.test(prev.facturas || ''), prev.facturas);
  check('fila: proveedor_id válido (el de la primera PO, Custom Molded)', prev.fila.proveedor_id === (await page.evaluate(() => S.rows.find(r => r.numero_po === '1950').proveedor_id)), prev.fila.proveedor_id);
  check('fila: peso 244.49 y volumen 2.85', prev.fila.peso_kg === 244.49 && prev.fila.volumen_m3 === 2.85, { p: prev.fila.peso_kg, v: prev.fila.volumen_m3 });
  check('fila: bultos unidos', prev.fila.cant_bultos === 'PO 1950: 2 cajas + PO 1953: 1 caja + PO 1957: 1 pallet', prev.fila.cant_bultos);
  check('fila: no copia factura radicada de una sola PO', !('factura_radicada_fecha' in prev.fila), prev.fila.factura_radicada_fecha);
  check('resultado de la vista previa muestra los proveedores agrupados', (prev.resultado || '').includes('CUSTOM MOLDED PRODUCTS (1950, 1953) + RISING DRAGON INTERNATIONAL INC (1957)'));

  console.log('\n[2] Bultos editados en la vista previa y confirmar la consolidación (solo en memoria)');
  await page.fill('#consBultos', '3 cajas + 1 pallet');
  const pendAntes = await page.evaluate(() => { document.querySelectorAll('#consBody [data-cf]').forEach(s => { if (!s.value && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); } }); return S.cons.plan.pend; });
    await page.evaluate(() => { S.cons.valorOk = true; document.getElementById('consValorOk').checked = true; if (S.cons.emb.requiere) { S.cons.emb.ok = true; } consRefrescar(); });
  const plan2 = await page.evaluate(() => ({ pend: S.cons.plan.pend, errs: S.cons.plan.errs, bultos: S.cons.plan.fila.cant_bultos, disabled: document.getElementById('consOk').disabled }));
  check('el texto de bultos editado queda en la fila', plan2.bultos === '3 cajas + 1 pallet', plan2);
  check('sin decisiones pendientes ni errores para confirmar', !plan2.pend.length && !plan2.errs.length && !plan2.disabled, plan2);
  await page.click('#consOk');
  await page.waitForFunction(() => S.todas.some(r => r.numero_po === '1950-1953-1957'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  let writes = await getJSON('/__writes');
  const post = writes.find(w => w.method === 'POST');
  check('se creó la consolidada 1950-1953-1957', !!post && post.body.numero_po === '1950-1953-1957', writes.map(w => w.method + ' ' + (w.numero_po || w.body.numero_po)));
  check('las 3 originales quedaron marcadas «Consolidada en 1950-1953-1957»', writes.filter(w => w.method === 'PATCH' && w.body.consolidada_con === 'Consolidada en 1950-1953-1957').length === 3);

  console.log('\n[3] Lista principal, filtro por proveedor y buscador');
  const lst = await page.evaluate(() => {
    const r = S.rows.find(x => x.numero_po === '1950-1953-1957');
    const rowTxt = [...document.querySelectorAll('#listBody tr[data-id]')].find(tr => tr.dataset.id === r.id)?.children[2]?.innerText;
    const prov = n => S.proveedores.find(p => p.nombre === n).id;
    const filtrar = (pid, q) => { document.getElementById('fProveedor').value = pid || ''; document.getElementById('fSearch').value = q || ''; renderList(); return [...document.querySelectorAll('#listBody tr[data-id]')].map(tr => S.todas.find(x => x.id === tr.dataset.id).numero_po); };
    const out = { txt: proveedorTxt(r), rowTxt, fRising: filtrar(prov('RISING DRAGON INTERNATIONAL INC')), fCustom: filtrar(prov('CUSTOM MOLDED PRODUCTS')),
      qRising: filtrar('', 'rising'), q1957: filtrar('', '1957'), single: proveedorTxt(S.rows.find(x => x.numero_po === '1902-1916-1917')) };
    filtrar('', '');
    return out;
  });
  check('proveedorTxt de la consolidada', lst.txt === 'CUSTOM MOLDED PRODUCTS (1950, 1953) + RISING DRAGON INTERNATIONAL INC (1957)', lst.txt);
  check('la lista muestra los proveedores agrupados', (lst.rowTxt || '').includes('CUSTOM MOLDED PRODUCTS (1950, 1953) + RISING DRAGON INTERNATIONAL INC (1957)'), lst.rowTxt);
  check('filtro por Rising Dragon encuentra la consolidada', lst.fRising.includes('1950-1953-1957'), lst.fRising);
  check('filtro por Custom Molded encuentra la consolidada', lst.fCustom.includes('1950-1953-1957'), lst.fCustom);
  check('buscador «rising» encuentra la consolidada', lst.qRising.includes('1950-1953-1957'), lst.qRising);
  check('buscador «1957» (PO original) encuentra la consolidada', lst.q1957.includes('1950-1953-1957'), lst.q1957);
  check('consolidada de un solo proveedor muestra solo el nombre', lst.single === 'JIANGMEN TI HOUSE CO. LTD', lst.single);

  console.log('\n[4] Ficha de detalle: proveedores y factura por PO original');
  const det = await page.evaluate(() => {
    const r = S.rows.find(x => x.numero_po === '1950-1953-1957'); openDetail(r.id);
    const sec = document.querySelector('[data-sec="factura"]');
    return { prov: document.getElementById('dProveedor').textContent, logProv: [...document.querySelectorAll('#dsec_logistica .fld')].find(f => f.querySelector('.k').textContent === 'Proveedor')?.querySelector('.v').textContent,
      lineas: [...sec.querySelectorAll('tr[data-fact-orig]')].map(tr => ({ po: tr.children[0].textContent, rad: tr.querySelector('[data-fo=rad]').value, fecha: tr.querySelector('[data-fo=fecha]').value })),
      btn: !!sec.querySelector('[data-fact-guardar]'), tarjeta: document.getElementById('slot_factura')?.innerText };
  });
  check('cabecera de la ficha con proveedores agrupados', det.prov === 'CUSTOM MOLDED PRODUCTS (1950, 1953) + RISING DRAGON INTERNATIONAL INC (1957)', det.prov);
  check('campo Proveedor de la ficha con proveedores agrupados', det.logProv === 'CUSTOM MOLDED PRODUCTS (1950, 1953) + RISING DRAGON INTERNATIONAL INC (1957)', det.logProv);
  check('sección Factura: una línea por PO original con su fecha', JSON.stringify(det.lineas) === JSON.stringify([{ po: '1950', rad: 'true', fecha: '10/12/2026' }, { po: '1953', rad: 'true', fecha: '11/12/2026' }, { po: '1957', rad: 'true', fecha: '11/12/2026' }]), det.lineas);
  check('sección Factura: botón para guardar las facturas de las originales', det.btn);

  console.log('\n[5] Editar la factura de una PO original desde la ficha');
  const antes = (await getJSON('/__writes')).length;
  await page.evaluate(() => { const sec = document.querySelector('[data-sec="factura"]'); sec.open = true; });
  const tr1953 = page.locator('[data-sec="factura"] tr[data-fact-orig]').nth(1);
  await tr1953.locator('[data-fo=fecha]').fill('15/12/2026');
  await page.click('[data-fact-guardar]');
  await page.waitForTimeout(800);
  writes = (await getJSON('/__writes')).slice(antes);
  check('se guarda solo en la PO original 1953 (PATCH por id)', writes.length === 1 && writes[0].numero_po === '1953' && writes[0].body.factura_radicada_fecha === '2026-12-15', writes);
  const data = await getJSON('/__data');
  check('las otras originales conservan sus fechas', data.find(r => r.numero_po === '1950').factura_radicada_fecha === '2026-12-10' && data.find(r => r.numero_po === '1957').factura_radicada_fecha === '2026-12-11');

  console.log('\n[6] Formulario de edición de la consolidada');
  const frm = await page.evaluate(() => {
    const r = S.rows.find(x => x.numero_po === '1950-1953-1957'); openForm(r);
    return { editor: !!document.getElementById('factOrigForm'), oculto: document.getElementById('in_factura_radicada').closest('div').classList.contains('hidden'),
      lineas: [...document.querySelectorAll('#factOrigForm tr[data-fact-orig]')].map(tr => tr.children[0].textContent + ' ' + tr.querySelector('[data-fo=fecha]').value),
      hint: document.getElementById('in_proveedor_id').closest('div').innerText };
  });
  check('formulario: editor de factura por PO original', frm.editor && frm.lineas.length === 3, frm);
  check('formulario: campos únicos de factura ocultos', frm.oculto);
  check('formulario: aviso con todos los proveedores', frm.hint.includes('CUSTOM MOLDED PRODUCTS (1950, 1953) + RISING DRAGON INTERNATIONAL INC (1957)'), frm.hint);
  const antes6 = (await getJSON('/__writes')).length;
  await page.locator('#factOrigForm tr[data-fact-orig]').nth(2).locator('[data-fo=rad]').selectOption('false');
  await page.locator('#factOrigForm tr[data-fact-orig]').nth(2).locator('[data-fo=fecha]').fill('');
  await page.click('#btnSaveForm');
  await page.waitForTimeout(900);
  writes = (await getJSON('/__writes')).slice(antes6);
  check('guardar formulario: PATCH solo a la PO original 1957', writes.length === 1 && writes[0].numero_po === '1957' && writes[0].body.factura_radicada === false && writes[0].body.factura_radicada_fecha === null, writes);

  console.log('\n[7] Alerta «Factura aún no radicada» por PO original');
  const al = await page.evaluate(() => {
    const r = S.todas.find(x => x.numero_po === '1950-1953-1957');
    const o = n => S.todas.find(x => x.numero_po === n);
    const snap = ['1950', '1953', '1957'].map(n => ({ n, rad: o(n).factura_radicada, f: o(n).factura_radicada_fecha }));
    const embAntes = r.fecha_embarque, estAntes = r.estado_eta;
    const calc = () => { const a = facturaAlerta(r); return a ? a.nivel + ' | ' + a.txt : null; };
    const res = {};
    r.fecha_embarque = null; r.estado_eta = 'En producción'; res.sinEmbarque = calc();
    r.fecha_embarque = '2026-12-15';
    res.falta1957 = calc();
    o('1950').factura_radicada = false; o('1950').factura_radicada_fecha = null; res.faltan1950y1957 = calc();
    ['1950', '1953', '1957'].forEach(n => { o(n).factura_radicada = true; }); res.todas = calc();
    r.estado_eta = 'Terminada'; o('1957').factura_radicada = false; res.terminada = calc();
    r.estado_eta = estAntes; r.fecha_embarque = embAntes; snap.forEach(s => { o(s.n).factura_radicada = s.rad; o(s.n).factura_radicada_fecha = s.f; });
    const c = S.todas.find(x => x.numero_po === '1922-1932'); const e0 = c.fecha_embarque; c.fecha_embarque = c.fecha_embarque || '2026-12-10';
    const a = facturaAlerta(c); res.c1922 = a ? a.txt : null; c.fecha_embarque = e0;
    const nc = S.todas.find(x => !originalesDe(x).length && !esConsolidada(x) && !CERRADOS.includes(estadoPor(x)));
    const s0 = { e: nc.fecha_embarque, r: nc.factura_radicada, f: nc.factura_radicada_fecha, st: nc.estado_eta };
    Object.assign(nc, { fecha_embarque: '2026-12-01', factura_radicada: false, factura_radicada_fecha: null, estado_eta: 'En tránsito' });
    res.noCons = { po: nc.numero_po, txt: facturaAlerta(nc)?.txt };
    Object.assign(nc, { fecha_embarque: s0.e, factura_radicada: s0.r, factura_radicada_fecha: s0.f, estado_eta: s0.st });
    return res;
  });
  check('sin embarque no hay alerta', al.sinEmbarque === null, al.sinEmbarque);
  check('embarcada: indica que falta la PO 1957', al.falta1957 === 'alerta | Factura aún no radicada: PO 1957.', al.falta1957);
  check('embarcada: indica PO 1950 y PO 1957', al.faltan1950y1957 === 'alerta | Factura aún no radicada: PO 1950, PO 1957.', al.faltan1950y1957);
  check('todas radicadas: la alerta desaparece', al.todas === null, al.todas);
  check('terminada: sin alerta', al.terminada === null, al.terminada);
  check('consolidada 1922-1932: indica PO 1932', al.c1922 === 'Factura aún no radicada: PO 1932.', al.c1922);
  check('PO no consolidada mantiene el texto anterior', al.noCons && al.noCons.txt === 'Factura aún no radicada', al.noCons);

  console.log('\n[8] Casos de peso/volumen incompletos y bultos iguales');
  const casos = await page.evaluate(() => {
    const rows = [{ numero_po: '1', peso_kg: '10', volumen_m3: null, cant_bultos: '2 cajas' }, { numero_po: '2', peso_kg: null, volumen_m3: '1.5', cant_bultos: '2 cajas' }, { numero_po: '3', peso_kg: '5.25', volumen_m3: '', cant_bultos: '' }];
    return { peso: consSuma(rows, 'peso_kg'), vol: consSuma(rows, 'volumen_m3'), bultos: consBultos(rows), vacio: consSuma([{ numero_po: '9', peso_kg: null }], 'peso_kg') };
  });
  check('peso suma las que tienen dato y anota la que no', casos.peso.valor === 15.25 && casos.peso.sin.join() === '2', casos.peso);
  check('volumen suma las que tienen dato y anota las que no', casos.vol.valor === 1.5 && casos.vol.sin.join() === '1,3', casos.vol);
  check('bultos iguales quedan una sola vez', casos.bultos.valor === '2 cajas', casos.bultos);
  check('ninguna con dato: vacío', casos.vacio.valor === null, casos.vacio);

  console.log('\n[9] PO no consolidada: ficha y formulario sin cambios');
  const ncr = await page.evaluate(() => {
    const r = S.rows.find(x => !originalesDe(x).length && x.numero_po === '1958') || S.rows.find(x => !originalesDe(x).length);
    openDetail(r.id); const ficha = !!document.querySelector('[data-sec="factura"] .fact-orig');
    openForm(r); const form = !!document.getElementById('factOrigForm'), vis = !document.getElementById('in_factura_radicada').closest('div').classList.contains('hidden');
    return { po: r.numero_po, ficha, form, vis };
  });
  check('PO no consolidada sin editor por originales', !ncr.ficha && !ncr.form && ncr.vis, ncr);

  check('sin errores de JavaScript en la página', errs.length === 0, errs);
  console.log('\nResultado: ' + ok + ' OK, ' + fail + ' fallas');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
