// Pruebas locales: ítems por lote de nacionalización. Todas las respuestas de API son simuladas.
const fs = require('fs'), path = require('path');
let chromium;
for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'playwright', ...fs.readdirSync('/var/tmp/sand-playwright-runtime').map(d => '/var/tmp/sand-playwright-runtime/' + d + '/node_modules/playwright-core')].filter(Boolean)) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('No encontré playwright-core.'); process.exit(2); }
const BASE = process.env.BASE || 'http://127.0.0.1:8052/';
const OUT = process.env.OUT || '';
const ROOT = path.join(__dirname, '..');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/lotes_materiales.json'), 'utf8'));
const clone = x => JSON.parse(JSON.stringify(x));
const ID = FIX.rows[0].id;
const REG = 'CMPD04-0038-000-0000', T1 = 'CMPD04-0056-000-0000', T2 = 'CMPD04-0057-000-0000';
let ok = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); } };
let db, writes;

(async () => {
  const py = fs.readFileSync(path.join(ROOT, 'server.py'), 'utf8').match(/^NAC_WRITABLE_COLS\s*=\s*\{([^}]*)\}/m);
  const js = fs.readFileSync(path.join(ROOT, 'api/proxy.js'), 'utf8').match(/const NAC_WRITABLE_COLS\s*=\s*new Set\(\[([^\]]*)\]/);
  check('server.py permite escribir materiales en los lotes', !!py && /"materiales"/.test(py[1]));
  check('api/proxy.js permite escribir materiales en los lotes', !!js && /'materiales'/.test(js[1]));
  const allowed = new Set(js ? [...js[1].matchAll(/'([^']+)'/g)].map(m => m[1]) : []);

  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const page = await b.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('dialog', d => d.accept());
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.route('**/*', async route => {
      const req = route.request(), u = new URL(req.url());
      if (u.origin !== new URL(BASE).origin) return route.abort();
      if (!u.pathname.startsWith('/api/')) return route.continue();
      const res = u.pathname.slice(5), method = req.method();
      const json = (o, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(o) });
      if (res === 'config') return json({ authRequired: false });
      if (method === 'GET') {
        if (res === 'v_importaciones_metricas' || res === 'importaciones') return json(db.rows);
        if (res === 'importaciones_nacionalizaciones') {
          const f = (u.searchParams.get('importacion_id') || '').replace(/^eq\./, '');
          return json(db.lotes.filter(l => !f || l.importacion_id === f));
        }
        return json([]);
      }
      const body = JSON.parse(req.postData() || '{}');
      const id = (u.searchParams.get('id') || '').replace(/^eq\./, '');
      writes.push({ method, res, id, body });
      if (res === 'importaciones_nacionalizaciones') {
        const extra = Object.keys(body).filter(k => !allowed.has(k));
        if (extra.length) return json({ message: 'Columnas no permitidas: ' + extra.join(', ') }, 400);
      }
      const list = res === 'importaciones' ? db.rows : res === 'importaciones_nacionalizaciones' ? db.lotes : null;
      if (!list) return json({ message: 'no permitido' }, 405);
      if (method === 'POST') { const row = { ...body, id: 'nuevo-' + writes.length }; list.push(row); return json([row], 201); }
      if (method === 'PATCH') {
        const rows = list.filter(x => x.id === id); rows.forEach(x => Object.assign(x, body)); return json(rows);
      }
      return json({ message: 'no permitido' }, 405);
    });

    const reset = async (mutate) => {
      db = clone(FIX); writes = [];
      if (mutate) mutate(db);
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);
    };
    const detail = async (id = ID) => page.evaluate(id => {
      D_OPEN.materiales = true; D_OPEN.nacionalizaciones = true; openDetail(id);
      document.querySelectorAll('details[data-sec="materiales"],details[data-sec="nacionalizaciones"]').forEach(d => d.open = true);
    }, id);
    const edit = async (id = ID) => { await detail(id); await page.evaluate(id => openForm(S.todas.find(r => r.id === id)), id); };
    const row = (lot, code) => page.locator('#nacEditor [data-nac-lote="' + lot + '"] [data-nac-row]').filter({ has: page.locator('td.mono', { hasText: new RegExp('^' + code + '$') }) });
    const info = (lot, code) => row(lot, code).evaluate(tr => ({
      checked: tr.querySelector('[data-nac-mat="sel"]').checked,
      disabled: tr.querySelector('[data-nac-mat="sel"]').disabled,
      total: tr.children[3].textContent.trim(),
      disp: tr.querySelector('[data-nac-disp]').textContent.trim(),
      q: tr.querySelector('[data-nac-mat="q"]').value
    }));
    const save = async () => {
      await page.evaluate(async () => { await saveForm(); });
      await page.waitForTimeout(100);
      return page.evaluate(() => document.getElementById('formErrors').classList.contains('hidden') ? '' : document.getElementById('formErrors').textContent);
    };
    const lot = n => db.lotes.find(l => l.importacion_id === ID && l.orden === n);
    const nacWrites = () => writes.filter(w => w.res === 'importaciones_nacionalizaciones');

    await reset();
    await detail();
    const ficha = await page.evaluate(() => ({
      po: [...document.querySelectorAll('#dsec_materiales tbody tr')].map(t => t.textContent),
      lotes: [...document.querySelectorAll('#dsec_nacionalizaciones .nac-lote')].map(l => l.querySelector('.nac-mat')?.textContent || '')
    }));
    check('ficha: Materiales muestra las 17 líneas de las OC', ficha.po.length === 17 && ficha.po.filter(t => t.includes('TUBERIA FLEXIBLE')).length === 5, ficha.po);
    check('ficha: Lote 1 muestra sus 2 tuberías', ficha.lotes[0].includes(T1) && ficha.lotes[0].includes(T2) && /3\.015/.test(ficha.lotes[0]) && /2\.400/.test(ficha.lotes[0]), ficha.lotes);
    check('ficha: Lote 2 vacío muestra «Sin ítems registrados»', ficha.lotes[1].includes('Sin ítems registrados'), ficha.lotes);

    if (OUT) {
      fs.mkdirSync(OUT, { recursive: true });
      await page.evaluate(() => {
        document.querySelectorAll('body *').forEach(el => {
          const p = getComputedStyle(el).position;
          if (p === 'sticky' || p === 'fixed') el.setAttribute('data-captura-fijo', '');
        });
      });
      await page.addStyleTag({ content: '[data-captura-fijo] { position: static !important; }' });
      // Oculta solo durante la captura las secciones intermedias.
      await page.evaluate(() => {
        document.querySelectorAll('#dSecciones > details').forEach(d => {
          if (!['materiales', 'nacionalizaciones'].includes(d.dataset.sec)) d.style.display = 'none';
        });
      });
      await page.locator('#dSecciones').screenshot({ path: path.join(OUT, '01_ficha_1871_materiales_y_lotes.png') });
    }

    await edit();
    const reg = await info(1, REG), t1 = await info(0, T1), t1b = await info(1, T1);
    check('editor: código repetido se agrupa en 360 UN', await row(1, REG).count() === 1 && reg.total === '360 UN' && reg.disp === '360 UN', reg);
    check('editor: Lote 1 tiene 3.015 MT de tubería', t1.checked && t1.q === '3015' && t1.total === '3.015 MT', t1);
    check('editor: Lote 2 tiene saldo 0 de tubería', !t1b.checked && t1b.disp === '0 MT' && t1b.disabled, t1b);
    if (OUT) await page.locator('#nacEditor').screenshot({ path: path.join(OUT, '02_editor_1871_lotes_items.png') });

    await row(1, REG).locator('[data-nac-mat="sel"]').check();
    check('marcar casilla prellena el saldo disponible', (await info(1, REG)).q === '360', await info(1, REG));
    await row(1, REG).locator('[data-nac-mat="q"]').fill('100');
    check('cantidad parcial actualiza el saldo del otro lote', (await info(0, REG)).disp === '260 UN', await info(0, REG));

    await row(1, REG).locator('[data-nac-mat="q"]').fill('400');
    let error = await save();
    check('exceso bloqueado con código y cantidad excedida', error.includes(REG) && /Exceso: 40 UN/.test(error) && writes.length === 0, { error, writes });
    if (OUT) {
      await page.evaluate(() => {
        const err = document.getElementById('formErrors');
        const box = document.querySelector('#nacEditor [data-nac-lote="1"] .nac-mat');
        const wrap = document.createElement('div');
        wrap.id = 'capturaExceso';
        wrap.style.cssText = 'position:fixed;left:0;top:0;width:1200px;padding:20px;background:#fff;z-index:99999';
        const title = document.createElement('div');
        title.className = 'nac-lote-t';
        title.style.marginTop = '16px'; title.textContent = 'PO 1871-1875-1881 · Lote 2 · Resto del embarque';
        wrap.append(err.cloneNode(true), title, box.cloneNode(true));
        document.body.append(wrap);
      });
      await page.locator('#capturaExceso').screenshot({ path: path.join(OUT, '03_validacion_exceso.png') });
      await page.evaluate(() => document.getElementById('capturaExceso').remove());
    }

    await row(1, REG).locator('[data-nac-mat="q"]').fill('0');
    error = await save();
    check('cantidad 0 bloqueada', /mayor que 0/.test(error) && writes.length === 0, error);
    await row(1, REG).locator('[data-nac-mat="q"]').fill('100');
    error = await save();
    check('cantidad parcial se guarda', !error && lot(1).materiales.length === 2 && lot(2).materiales.length === 1 && lot(2).materiales[0].cantidad === 100, { error, lotes: db.lotes });
    check('solo se guarda el lote modificado y con 4 campos', nacWrites().length === 1 && JSON.stringify(Object.keys(lot(2).materiales[0] || {}).sort()) === JSON.stringify(['cantidad', 'codigo', 'descripcion', 'unidad']) && !nacWrites().some(w => w.id === lot(1).id), nacWrites());

    await edit();
    await page.locator('#nacEditor [data-nac-cancel="0"]').click();
    check('cancelar libera el saldo y conserva los ítems en solo lectura', (await info(1, T1)).disp === '3.015 MT' && await page.locator('#nacEditor [data-nac-lote="0"] .nac-mat-cancelado').count() === 1 && await page.locator('#nacEditor [data-nac-lote="0"] [data-nac-mat]').count() === 0, await info(1, T1));
    await row(1, T1).locator('[data-nac-mat="sel"]').check();
    await page.locator('#nacEditor [data-nac-lote="0"] [data-nac-k="estado"]').selectOption('en_proceso');
    writes = [];
    error = await save();
    check('reactivar un lote revalida y bloquea el exceso', error.includes(T1) && /Exceso: 3\.015 MT/.test(error) && writes.length === 0, { error, writes });
    await page.locator('#nacEditor [data-nac-lote="0"] [data-nac-k="estado"]').selectOption('cancelada');
    error = await save();
    check('cancelación guardada conserva ítems del lote cancelado', !error && lot(1).estado === 'cancelada' && lot(1).materiales.length === 2 && lot(2).materiales.some(m => m.codigo === T1 && m.cantidad === 3015), { error, lotes: db.lotes });

    await reset(d => {
      d.lotes[0].materiales = [];
      d.lotes[1].materiales = [{ codigo: REG, descripcion: 'REGULADOR AIRE 1/2IN CROMADO', cantidad: 360, unidad: 'UN' }];
    });
    await edit();
    await row(1, REG).locator('[data-nac-mat="q"]').fill('60');
    await row(0, REG).locator('[data-nac-mat="sel"]').check();
    error = await save();
    check('guardar primero reducciones y luego aumentos', !error && nacWrites().length === 2 && nacWrites()[0].id === lot(2).id && nacWrites()[1].id === lot(1).id, { error, writes: nacWrites() });

    await reset();
    await edit();
    await page.locator('#nacEditor [data-nac-resto="1"]').click();
    const resto = await page.evaluate(() => NAC_ED.lotes[1].materiales);
    check('Cargar saldo restante asigna solo el saldo disponible', resto.length === 5 && !resto.some(m => m.codigo === T1 || m.codigo === T2) && resto.find(m => m.codigo === REG)?.cantidad === 360, resto);

    await page.evaluate(REG => {
      const r = [...document.querySelectorAll('#in_materiales .mat-rows .mat-row')].find(x => x.querySelector('[data-m="codigo"]').value === REG);
      const q = r.querySelector('[data-m="cantidad"]'); q.value = '150'; q.dispatchEvent(new Event('input', { bubbles: true }));
    }, REG);
    check('editar materiales de la PO refresca el total del lote', (await info(1, REG)).total === '310 UN', await info(1, REG));
    writes = [];
    error = await save();
    check('reducir la PO por debajo de lo asignado bloquea el guardado', error.includes(REG) && /Exceso: 50 UN/.test(error) && writes.length === 0, { error, writes });

    await reset();
    await edit();
    await page.evaluate(T1 => {
      const r = [...document.querySelectorAll('#in_materiales .mat-rows .mat-row')].find(x => x.querySelector('[data-m="codigo"]').value === T1);
      r.querySelector('.mat-del').click();
    }, T1);
    check('quitar una línea de la PO refresca los lotes', (await info(0, T1)).total === '1.815 MT', await info(0, T1));
    error = await save();
    check('cambiar solo materiales de la PO valida los lotes existentes', error.includes(T1) && /Exceso: 1\.200 MT/.test(error) && writes.length === 0, { error, writes });

    await reset();
    await edit();
    await page.evaluate(T1 => { matSetEditor(matReadEditor().filter(m => m.codigo !== T1)); }, T1);
    check('reemplazar materiales (carga de OC) refresca y muestra el ítem ausente', await page.locator('#nacEditor [data-nac-lote="0"] .nac-mat-alerta').count() === 1);

    const unidades = await page.evaluate(() => nacAgruparMat([
      { codigo: 'X', descripcion: 'X', cantidad: 2, unidad: 'UN' },
      { codigo: 'X', descripcion: 'X', cantidad: 3, unidad: 'UN' },
      { codigo: 'X', descripcion: 'X', cantidad: 4, unidad: 'MT' },
      { codigo: null, descripcion: 'Sin código', cantidad: 1, unidad: null }
    ]).map(x => [x.codigo, x.unidad, x.cantidad]));
    check('mismo código con unidades distintas queda separado', JSON.stringify(unidades) === JSON.stringify([['X','UN',5],['X','MT',4],[null,null,1]]), unidades);

    await reset(d => { delete d.lotes[1].materiales; });
    await edit();
    await page.locator('#nacEditor [data-nac-lote="1"] [data-nac-k="observaciones"]').fill('Cambio de observación');
    error = await save();
    check('lote existente vacío o sin campo sigue siendo válido', !error && nacWrites().length === 1 && JSON.stringify(nacWrites()[0].body) === JSON.stringify({ observaciones: 'Cambio de observación' }), { error, writes });

    await reset();
    await edit('test-sin-materiales');
    check('PO sin materiales muestra la nota', (await page.locator('#nacEditor').textContent()).includes('Esta PO aún no tiene materiales cargados'));

    await reset();
    await edit('test-normal-1871');
    const normal = await page.evaluate(() => ({ lotes: document.querySelectorAll('#nacEditor [data-nac-lote]').length, activo: NAC_ED.activo }));
    await page.evaluate(() => { document.getElementById('in_observaciones').value = 'Observación normal'; });
    error = await save();
    check('importación normal se guarda sin crear ni modificar lotes', !error && normal.lotes === 0 && !normal.activo && nacWrites().length === 0 && db.rows.find(r => r.id === 'test-normal-1871').observaciones === 'Observación normal', { error, normal, writes });

    await reset();
    await edit('test-normal-1871');
    await page.locator('#nacEditor [data-nac-add]').click();
    await page.locator('#nacEditor [data-nac-lote="0"] [data-nac-k="descripcion"]').fill('Primero');
    await page.locator('#nacEditor [data-nac-lote="1"] [data-nac-k="descripcion"]').fill('Segundo');
    error = await save();
    check('crear lotes nuevos vacíos es válido', !error && nacWrites().length === 2 && nacWrites().every(w => Array.isArray(w.body.materiales) && w.body.materiales.length === 0), { error, writes });

    check('sin errores de JavaScript', errs.length === 0, errs);
  } finally {
    await b.close();
  }
  console.log('\nResultado: ' + ok + ' OK, ' + fail + ' fallas');
  if (fail) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
