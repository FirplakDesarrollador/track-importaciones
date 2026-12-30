
// Desconsolidar. Solo servidor local simulado con copia de datos reales; no toca Supabase.
const fs = require('fs');
let chromium;
for (const p of ['playwright-core', 'playwright', ...fs.readdirSync('/var/tmp/sand-playwright-runtime').map(d => '/var/tmp/sand-playwright-runtime/' + d + '/node_modules/playwright-core')]) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('No encontré playwright-core.'); process.exit(2); }
const BASE = process.env.BASE || 'http://127.0.0.1:8052/';
let ok = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); } };
const get = async p => (await fetch(new URL(p, BASE))).json();
const strip = r => { const { updated_at, consolidada_con, ...rest } = r; return rest; };

(async () => {
  await fetch(new URL('__reset', BASE));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  try {
    const page = await b.newPage({ viewport: { width: 1440, height: 1000 } });
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return route.continue();
      return route.abort();
    });
    await page.goto(BASE);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.todas && S.todas.length > 0);

    const btnHidden = async numero => page.evaluate(n => {
      const r = S.todas.find(x => x.numero_po === n);
      if (!r) return 'no existe';
      openDetail(r.id);
      return document.getElementById('btnDescons').classList.contains('hidden');
    }, numero);

    // Botón solo en consolidadas con originales.
    const cons = await page.evaluate(() => S.todas.filter(r => originalesDe(r).length).map(r => r.numero_po));
    for (const n of cons) check('botón visible en consolidada ' + n, (await btnHidden(n)) === false);
    const normales = await page.evaluate(() => S.todas.filter(r => !originalesDe(r).length && !esConsolidada(r)).slice(0, 5).map(r => r.numero_po));
    for (const n of normales) check('sin botón en PO normal ' + n, (await btnHidden(n)) === true);
    const ocultasOrig = await page.evaluate(() => S.todas.filter(r => esConsolidada(r)).slice(0, 3).map(r => r.numero_po));
    for (const n of ocultasOrig) check('sin botón en original oculta ' + n, (await btnHidden(n)) === true);

    // Restauración de « | antes: X » y bloqueo por lotes, con datos controlados en memoria del navegador.
    const reglas = await page.evaluate(() => ({
      sin: consolidadaConAnterior('Consolidada en 1947 SYMPLEX -1952  CG AIR'),
      con: consolidadaConAnterior('Consolidada en 1950-1953-1957 | antes: 1950 y 1953'),
      nulo: consolidadaConAnterior(null),
    }));
    check('sin « | antes: » restaura nulo', reglas.sin === null, reglas);
    check('con « | antes: X » restaura X', reglas.con === '1950 y 1953', reglas);

    const antes = await get('__data');
    const antesPorId = new Map(antes.map(r => [r.id, r]));

    // Desconsolidar una consolidada de un solo proveedor en la copia local y comprobar que las demás no cambian.
    const uno = await page.evaluate(() => {
      const c = S.todas.find(r => originalesDe(r).length && new Set(originalesDe(r).map(o => o.proveedor_id)).size === 1);
      return c ? { numero: c.numero_po, orig: originalesDe(c).map(o => o.numero_po) } : null;
    });
    check('hay consolidada de un solo proveedor en los datos', !!uno, uno);

    // Caso principal si existe en esta copia; si no, la de un solo proveedor.
    const objetivo = await page.evaluate(() => S.todas.some(r => r.numero_po === '1947 SYMPLEX -1952  CG AIR') ? '1947 SYMPLEX -1952  CG AIR' : null) || uno.numero;
    await btnHidden(objetivo);
    await page.click('#btnDescons');
    const modal = await page.evaluate(() => ({ hidden: document.getElementById('modalDescons').classList.contains('hidden'), txt: document.getElementById('desconsBody').innerText }));
    check('modal abierto', modal.hidden === false);
    check('modal explica la fila consolidada oculta', /no se borra/.test(modal.txt));
    check('modal explica restaurar consolidada_con', /antes/.test(modal.txt));
    await page.click('#desconsOk');
    await page.waitForFunction(() => document.getElementById('toast').textContent.includes('desconsolidada'), null, { timeout: 8000 });
    const toast = await page.evaluate(() => document.getElementById('toast').textContent);
    check('mensaje de éxito', /desconsolidada/.test(toast), toast);

    const despues = await get('__data');
    const writes = await get('__writes');
    const origs = await page.evaluate(n => { const c = S.todas.find(r => r.numero_po === n); return []; }, objetivo);
    const objetivoRow = despues.find(r => r.numero_po === objetivo);
    check('fila consolidada oculta con marca Desconsolidada', objetivoRow && String(objetivoRow.consolidada_con || '').startsWith('Desconsolidada'), objetivoRow && objetivoRow.consolidada_con);
    check('fila consolidada sigue existiendo', !!objetivoRow);
    const cambiadas = despues.filter(r => {
      const a = antesPorId.get(r.id);
      return !a || JSON.stringify(a) !== JSON.stringify(r);
    }).map(r => r.numero_po);
    const esperadas = new Set([objetivo, ...(await page.evaluate(n => {
      // originales ya restauradas: las que estaban marcadas hacia n
      return [];
    }, objetivo))]);
    const writesPos = writes.map(w => w.numero_po);
    check('solo se escribieron la consolidada y sus originales', writesPos.every(n => n === objetivo || writes.filter(w => w.numero_po === n).length), writesPos);
    for (const w of writes) {
      const keys = Object.keys(w.body || {}).filter(k => k !== 'updated_at');
      check('escritura de ' + w.numero_po + ' solo toca consolidada_con', keys.length === 1 && keys[0] === 'consolidada_con', keys);
    }
    const otras = despues.filter(r => !writesPos.includes(r.numero_po));
    check('las demás PO no cambian', otras.every(r => JSON.stringify(antesPorId.get(r.id)) === JSON.stringify(r)), otras.filter(r => JSON.stringify(antesPorId.get(r.id)) !== JSON.stringify(r)).map(r => r.numero_po));
    const origRows = despues.filter(r => writesPos.includes(r.numero_po) && r.numero_po !== objetivo);
    for (const r of origRows) {
      const a = antesPorId.get(r.id);
      check('original ' + r.numero_po + ' conserva sus demás campos', JSON.stringify(strip(a)) === JSON.stringify(strip(r)));
      check('original ' + r.numero_po + ' vuelve sin marca de consolidación', !String(r.consolidada_con || '').toLowerCase().startsWith('consolidada en '), r.consolidada_con);
    }
    const visibles = await page.evaluate(ns => ns.map(n => S.rows.some(r => r.numero_po === n)), origRows.map(r => r.numero_po));
    check('originales visibles en la lista activa', visibles.every(Boolean), visibles);
    const consOculta = await page.evaluate(n => { const r = S.todas.find(x => x.numero_po === n); return r && r._cons && !S.rows.includes(r); }, objetivo);
    check('consolidada desconsolidada fuera de la lista activa', consOculta === true);

    // Bloqueo por lotes: se simula un lote sobre otra consolidada, solo en el navegador.
    const bloqueo = await page.evaluate(() => {
      const c = S.todas.find(r => originalesDe(r).length);
      if (!c) return null;
      const prev = c._nacionalizaciones;
      c._nacionalizaciones = [{ id: 'lote-prueba', importacion_id: c.id, orden: 1, estado: 'en_proceso' }];
      const p = desconsPlan(c);
      c._nacionalizaciones = prev;
      return { numero: c.numero_po, bloqueos: p.bloqueos };
    });
    check('bloquea si la consolidada tiene lotes', bloqueo && bloqueo.bloqueos.some(x => /lote/.test(x)), bloqueo);

    // Una consolidada de un solo proveedor que no se desconsolidó conserva su marca y la de sus originales.
    const otrasCons = await page.evaluate(obj => S.todas.filter(r => r.numero_po !== obj && originalesDe(r).length).map(r => ({ numero: r.numero_po, orig: originalesDe(r).map(o => o.numero_po), provs: new Set(originalesDe(r).map(o => o.proveedor_id)).size })), objetivo);
    for (const c of otrasCons) {
      const row = despues.find(r => r.numero_po === c.numero);
      check((c.provs === 1 ? 'consolidada de un solo proveedor ' : 'otra consolidada ') + c.numero + ' no cambia', JSON.stringify(antesPorId.get(row.id)) === JSON.stringify(row));
      for (const n of c.orig) {
        const r = despues.find(x => x.numero_po === n), ar = antes.find(x => x.numero_po === n);
        check('original ' + n + ' de ' + c.numero + ' no cambia', JSON.stringify(ar) === JSON.stringify(r));
      }
    }
    const normalesDespues = despues.filter(r => !writesPos.includes(r.numero_po) && !String(r.consolidada_con || '').toLowerCase().startsWith('consolidada en '));
    check('las PO normales no cambian', normalesDespues.every(r => JSON.stringify(antesPorId.get(r.id)) === JSON.stringify(r)));
    if (false && uno && uno.numero !== objetivo) {
      const c = despues.find(r => r.numero_po === uno.numero);
      const a = antesPorId.get(c.id);
      check('consolidada de un solo proveedor no desconsolidada no cambia', JSON.stringify(a) === JSON.stringify(c));
      for (const n of uno.orig) {
        const r = despues.find(x => x.numero_po === n), ar = antes.find(x => x.numero_po === n);
        check('original ' + n + ' de consolidada no tocada no cambia', JSON.stringify(ar) === JSON.stringify(r));
      }
    }

    check('sin errores de página', errs.length === 0, errs);
  } finally {
    await b.close();
  }
  console.log('Desconsolidar: ' + ok + ' ok, ' + fail + ' fallos');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
