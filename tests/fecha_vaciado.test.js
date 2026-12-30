// Fecha de vaciado / desconsolidación. Solo servidor local simulado; no toca Supabase.
const fs = require('fs'), path = require('path');
let chromium;
for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'playwright', ...fs.readdirSync('/var/tmp/sand-playwright-runtime').map(d => '/var/tmp/sand-playwright-runtime/' + d + '/node_modules/playwright-core')].filter(Boolean)) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('No encontré playwright-core.'); process.exit(2); }
const BASE = process.env.BASE || 'http://127.0.0.1:8052/';
const ROOT = path.join(__dirname, '..');
let ok = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); } };
const get = async p => (await fetch(new URL(p, BASE))).json();

(async () => {
  const srv = fs.readFileSync(path.join(ROOT, 'server.py'), 'utf8');
  const proxy = fs.readFileSync(path.join(ROOT, 'api/proxy.js'), 'utf8');
  for (const k of ['fecha_vaciado', 'fecha_vaciado_fuente']) {
    const py = srv.match(/^WRITABLE_COLS\s*=\s*\{([^}]*)\}/m);
    const js = proxy.match(/const WRITABLE_COLS\s*=\s*new Set\(\[([^\]]*)\]/);
    check('API permite ' + k, !!py && py[1].includes('"' + k + '"') && !!js && js[1].includes("'" + k + "'"));
  }
  await fetch(new URL('__reset', BASE));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  try {
    const page = await b.newPage({ viewport: { width: 1440, height: 1000 } });
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return route.continue();
      if (!['GET', 'HEAD'].includes(route.request().method()) || /supabase|vercel/.test(u.hostname)) return route.abort();
      return route.continue();
    });
    await page.goto(BASE);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.todas.length > 0);

    // Datos controlados en el servidor local.
    const seed = await page.evaluate(() => {
      const base = S.rows.find(r => !originalesDe(r).length && !esConsolidada(r)) || S.rows[0];
      return { proveedor_id: base.proveedor_id, responsable_id: base.responsable_id || null };
    });
    const crear = async (numero, tipo, extra = {}) => {
      const body = { ...seed, numero_po: numero, prioridad: 'Normal', tipo_carga: tipo, estado_eta: 'En producción',
        fecha_envio_oc: '2026-11-01', fecha_embarque: '2026-11-15', fecha_llegada_puerto: '2026-12-01', ...extra };
      const r = await fetch(new URL('api/importaciones', BASE), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      return (await r.json())[0];
    };
    const tipos = ['LCL', 'FCL40', 'Air', 'Express'];
    for (const t of tipos) await crear('VAC-' + t, t);
    await crear('VAC-LOTES', 'LCL', { fecha_vaciado: '2026-12-04', fecha_vaciado_fuente: 'observaciones' });
    const lotesRow = (await get('__data')).find(r => r.numero_po === 'VAC-LOTES');
    for (const [orden, estado, pago] of [[1, 'en_proceso', '2026-12-08'], [2, 'en_proceso', null], [3, 'cancelada', '2026-12-02']]) {
      await fetch(new URL('api/importaciones_nacionalizaciones', BASE), { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ importacion_id: lotesRow.id, orden, estado, descripcion: 'Lote de prueba ' + orden, fecha_pago_impuestos: pago }) });
    }
    await page.evaluate(async () => { await loadAll(); });

    const vis = await page.evaluate(tipos => {
      const out = {};
      for (const t of tipos) {
        const r = S.rows.find(x => x.numero_po === 'VAC-' + t);
        openForm(r);
        const el = document.getElementById('in_fecha_vaciado');
        const ids = [...document.querySelectorAll('#poForm [id^="in_"]')].map(x => x.id);
        const i = ids.indexOf('in_fecha_vaciado');
        const row = { ...r, fecha_vaciado: '2026-12-04' };
        out[t] = {
          campo: !!el && el.offsetParent !== null && !el.required,
          orden: ids[i - 1] === 'in_fecha_llegada_puerto' && ids[i + 1] === 'in_fecha_pago_impuestos',
          vacio: el.value === '',
          leido: readForm().fecha_vaciado,
          estado: estadoPor(row),
          sinFecha: validate(readForm()).errs
        };
      }
      const r = S.rows.find(x => x.numero_po === 'VAC-LCL');
      const a = evaluarEstancamiento({ ...r, fecha_llegada_puerto: sumarDias(todayBog(), -20) });
      const c = evaluarEstancamiento({ ...r, fecha_llegada_puerto: sumarDias(todayBog(), -20), fecha_vaciado: sumarDias(todayBog(), -1) });
      out.alerta = { a: [a.nivel, a.dias, a.umbral], c: [c.nivel, c.dias, c.umbral] };
      const e1 = etaDinamica({ ...r }, r.pais), e2 = etaDinamica({ ...r, fecha_vaciado: '2026-12-04' }, r.pais);
      out.eta = [e1.fecha, e2.fecha];
      out.avisos = {
        antes: orderWarnings({ ...r, fecha_vaciado: '2026-11-30' }),
        despues: orderWarnings({ ...r, fecha_vaciado: '2026-12-06', fecha_pago_impuestos: '2026-12-05' }),
        igual: orderWarnings({ ...r, fecha_vaciado: '2026-12-01', fecha_pago_impuestos: '2026-12-01' }),
        vacio: orderWarnings({ ...r, fecha_vaciado: null, fecha_pago_impuestos: '2026-12-05' })
      };
      return out;
    }, tipos);
    for (const t of tipos) {
      const v = vis[t];
      check(t + ': campo visible, opcional y entre llegada a puerto y pago', v.campo && v.orden && v.vacio && v.leido === null && !v.sinFecha.length, v);
      check(t + ': con vaciado sigue En aduana', v.estado === 'En aduana', v);
    }
    check('alerta conserva 19 días desde llegada a puerto', vis.alerta.c[0] === 'atrasada' && JSON.stringify(vis.alerta.a) === JSON.stringify(vis.alerta.c), vis.alerta);
    check('ETA no cambia', vis.eta[0] === vis.eta[1], vis.eta);
    check('avisa vaciado anterior a llegada', vis.avisos.antes.some(w => w.includes('Vaciado / desconsolidación')), vis.avisos);
    check('avisa pago anterior a vaciado', vis.avisos.despues.some(w => w.includes('Vaciado / desconsolidación')), vis.avisos);
    check('sin aviso con fechas iguales o vaciado vacío', !vis.avisos.igual.length && !vis.avisos.vacio.length, vis.avisos);

    const guardar = async (po, fecha, confirmar = true) => {
      await page.evaluate(po => openForm(S.todas.find(r => r.numero_po === po)), po);
      await page.locator('#in_fecha_vaciado').fill(fecha);
      await page.locator('#in_fecha_vaciado').blur();
      await page.evaluate(() => { window.__vaciadoSave = saveForm(); });
      await page.waitForTimeout(250);
      let aviso = '';
      if (await page.locator('#modalConfirm').isVisible()) {
        aviso = await page.locator('#modalConfirm').innerText();
        if (confirmar) await page.getByRole('button', { name: 'Guardar de todos modos' }).click();
        else await page.locator('#modalConfirmNo').click();
      }
      await page.evaluate(() => window.__vaciadoSave);
      await page.waitForTimeout(150);
      return aviso;
    };
    let antes = (await get('__writes')).length;
    await guardar('VAC-LCL', '04/12/2026');
    let ws = (await get('__writes')).slice(antes).filter(w => w.numero_po === 'VAC-LCL');
    check('guarda fecha con fuente manual', ws.length === 1 && ws[0].body.fecha_vaciado === '2026-12-04' && ws[0].body.fecha_vaciado_fuente === 'manual', ws);

    await guardar('VAC-Air', '28/11/2026', false).then(w => check('muestra aviso y permite cancelar', w.includes('Vaciado / desconsolidación'), w));
    check('cancelar el aviso no guarda', !(await get('__data')).find(r => r.numero_po === 'VAC-Air').fecha_vaciado);
    const aviso = await guardar('VAC-Air', '28/11/2026', true);
    check('fecha fuera de orden se guarda al confirmar', aviso.includes('Vaciado / desconsolidación') && (await get('__data')).find(r => r.numero_po === 'VAC-Air').fecha_vaciado === '2026-11-28', aviso);

    await guardar('VAC-Air', '');
    const borrada = (await get('__data')).find(r => r.numero_po === 'VAC-Air');
    check('se puede dejar vacía', !borrada.fecha_vaciado && !borrada.fecha_vaciado_fuente, borrada);

    await fetch(new URL('api/importaciones?id=eq.' + (await get('__data')).find(r => r.numero_po === 'VAC-LCL').id, BASE), {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fecha_pago_impuestos: '2026-12-11' })
    });
    await page.evaluate(async () => { await loadAll(); });

    const det = await page.evaluate(() => {
      const getr = n => S.todas.find(r => r.numero_po === n);
      openDetail(getr('VAC-LCL').id);
      const normal = document.getElementById('tiemposVaciado')?.textContent;
      const heads = [...document.querySelectorAll('#stepper h4')].map(h => h.textContent);
      openDetail(getr('VAC-LOTES').id);
      const lotes = document.getElementById('tiemposVaciado')?.textContent;
      const lote = getr('VAC-LOTES');
      const avisoLote = avisosVaciadoLotes({ ...lote, fecha_vaciado: '2026-12-09' }, nacLista(lote));
      const avisoCancelado = avisosVaciadoLotes(lote, nacLista(lote));
      openDetail(getr('VAC-Express').id);
      const vacia = !!document.getElementById('tiemposVaciado');
      renderKpi();
      const kpi = [...document.querySelectorAll('#kpiCards > div')].map(x => x.innerText).filter(x => /vaciado/i.test(x));
      return { normal, heads, lotes, avisoLote, avisoCancelado, vacia, kpi, heredado: nacFilaLote(lote, nacLista(lote)[1]).fecha_vaciado, columnaLote: NAC_FECHAS.includes('fecha_vaciado') };
    });
    check('línea de tiempo en orden', det.heads.length === 11 && det.heads.indexOf('Vaciado / desconsolidación') === det.heads.indexOf('Llegada a puerto') + 1 && det.heads.indexOf('Pago de impuestos') === det.heads.indexOf('Vaciado / desconsolidación') + 1, det.heads);
    check('línea de tiempo muestra 3 y 7 días', /Llegada a puerto → vaciado: 3 d/.test(det.normal || '') && /Vaciado → pago de impuestos: 7 d/.test(det.normal || ''), det.normal);
    check('línea de tiempo por lote, sin lotes cancelados', /Lote 1: 4 d/.test(det.lotes || '') && /Lote 2: sin dato/.test(det.lotes || '') && !/Lote 3/.test(det.lotes || ''), det.lotes);
    check('los lotes heredan una sola fecha', det.heredado === '2026-12-04' && !det.columnaLote, det);
    check('aviso por lote', det.avisoLote.length === 1 && !det.avisoCancelado.length, det);
    check('sin fecha no muestra tiempos', !det.vacia);
        check('KPI llegada → vaciado: promedio 3 d, n=2', det.kpi.length === 2 && det.kpi[0].includes('3 d') && det.kpi[0].includes('n = 2 PO'), det.kpi);
    check('KPI vaciado → pago: promedio 5,5 d, 1 PO y 1 lote', det.kpi.length === 2 && det.kpi[1].includes('5,5 d') && det.kpi[1].includes('1 PO + 1 lote'), det.kpi);

    const cons = await page.evaluate(() => {
      const a = S.todas.find(r => r.numero_po === 'VAC-LCL'), b = S.todas.find(r => r.numero_po === 'VAC-LOTES');
      // Ambas con la misma fecha: la consolidación la copia con su fuente.
      const same = consAnalizar([a, { ...b }]).campos.find(c => c.f.k === 'fecha_vaciado');
      const diff = consAnalizar([a, { ...b, fecha_vaciado: '2026-12-06' }]).campos.find(c => c.f.k === 'fecha_vaciado');
      const solo = consAnalizar([a, S.todas.find(r => r.numero_po === 'VAC-Express')]).campos.find(c => c.f.k === 'fecha_vaciado');
      S.sel.clear(); S.sel.add(a.id); S.sel.add(b.id);
      consAbrir();
      const plan = S.cons ? consConstruir(S.cons) : null;
      return { same: same && same.estado, diff: diff && diff.estado, solo: solo && solo.estado,
        plan: plan && { fecha: plan.fila.fecha_vaciado, fuente: plan.fila.fecha_vaciado_fuente, errs: plan.errs } };
    });
    check('consolidación incluye la fecha y detecta conflictos', cons.same === 'igual' && cons.diff === 'conflicto' && cons.solo === 'solo', cons);
    check('consolidación copia la fecha y su fuente', !!cons.plan && cons.plan.fecha === '2026-12-04' && cons.plan.fuente === 'manual', cons);

    check('sin errores de JavaScript', errs.length === 0, errs);
  } finally {
    await b.close();
    await fetch(new URL('__reset', BASE));
  }
  console.log('\nResultado: ' + ok + ' OK, ' + fail + ' fallas');
  if (fail) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
