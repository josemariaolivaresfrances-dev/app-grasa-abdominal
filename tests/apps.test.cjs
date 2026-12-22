// Pruebas automáticas de las apps (gym, En forma, boxeo, baile y panel).
// Se ejecutan en GitHub Actions en cada cambio. En local: npm install && npx playwright install chromium && npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.md': 'text/plain' };
let server, base, browser;

before(async () => {
  server = http.createServer((req, res) => {
    let f = path.join(RAIZ, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(RAIZ)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

// Abre una página en un móvil de 390 px, sin internet externo (las fuentes de Google se bloquean).
async function abrir(ruta, { semilla, ancho = 390 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, acceptDownloads: true, serviceWorkers: 'block' });
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('JS: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errores.push('consola: ' + m.text()); });
  await page.goto(base + ruta);
  if (semilla) { await page.evaluate(semilla); await page.reload(); }
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);
  return { ctx, page, errores };
}
const textoVisible = page => page.evaluate(() => document.body.innerText.length);

const APPS = [['gym', ''], ['en-forma', 'en-forma/'], ['boxeo', 'boxeo/'], ['baile', 'baile/'], ['panel', 'panel/']];

for (const [nombre, ruta] of APPS) {
  test(`${nombre}: abre sin errores y cabe en un móvil de 320 px`, async () => {
    const { ctx, page, errores } = await abrir(ruta, { ancho: 320 });
    assert.deepEqual(errores, []);
    assert.ok(await textoVisible(page) > 200, 'la página está casi vacía');
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(ancho <= 322, `se sale de la pantalla: ${ancho}px`);
    await ctx.close();
  });

  test(`${nombre}: todos los archivos que guarda para usar sin internet existen`, () => {
    const sw = fs.readFileSync(path.join(RAIZ, ruta, 'sw.js'), 'utf8');
    const lista = sw.match(/ARCHIVOS\s*=\s*\[([\s\S]*?)\]/);
    assert.ok(lista, 'sw.js sin lista ARCHIVOS');
    const faltan = [...lista[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(a => a !== './')
      .filter(a => !fs.existsSync(path.join(RAIZ, ruta, a)));
    assert.deepEqual(faltan, []);
  });
}

// ---------- Datos rotos: la app tiene que seguir abriendo ----------
const BASURA = {
  gym: () => { ['cf_estado', 'cf_medidas', 'cf_rec', 'cf_pasos', 'cf_perfil', 'cf_tema'].forEach(k => localStorage.setItem(k, '"hola"')); },
  'gym-fecha-mala': () => { localStorage.setItem('cf_estado', JSON.stringify({ sesiones: [{}, 'no-es-fecha'], historial: [5], logs: { x: 'y' }, nivel: 9 })); localStorage.setItem('cf_medidas', JSON.stringify([{ f: {} }, null])); },
  boxeo: () => { ['bx_hechas', 'bx_sem', 'bx_semdesde', 'bx_plan', 'bx_ajustes'].forEach(k => localStorage.setItem(k, '"hola"')); localStorage.setItem('bx_ajustes', '{"descanso":"x","ritmo":null}'); },
  baile: () => { localStorage.setItem('baile-progreso-v1', '{"done":"x","log":5,"bpm":null}'); },
};
for (const [caso, semilla] of Object.entries(BASURA)) {
  const ruta = caso.startsWith('gym') ? '' : caso + '/';
  test(`${caso}: con datos rotos en el móvil sigue abriendo`, async () => {
    const { ctx, page, errores } = await abrir(ruta, { semilla });
    assert.deepEqual(errores, []);
    assert.ok(await textoVisible(page) > 1000, 'la app se ha quedado en blanco');
    await ctx.close();
  });
}

// ---------- Código malicioso en los datos no se ejecuta ----------
test('gym y baile: un texto con código en los datos no se ejecuta', async () => {
  const X = '<img src=x onerror="window.__x=1">';
  for (const [ruta, semilla] of [
    ['', `localStorage.setItem('cf_medidas', JSON.stringify([{f:'2026-01-01',p:70,c:80,n:${JSON.stringify(X)}}])); localStorage.setItem('cf_estado', JSON.stringify({historial:[{f:'2026-01-01',n:${JSON.stringify(X)},min:1,ej:1,de:2}]}))`],
    ['baile/', `localStorage.setItem('baile-progreso-v1', JSON.stringify({done:{b1:true},cur:{B:${JSON.stringify(X)}},log:{[${JSON.stringify(X)}]:${JSON.stringify(X)}}}))`],
  ]) {
    const { ctx, page } = await abrir(ruta, { semilla: new Function(semilla) });
    assert.equal(await page.evaluate(() => window.__x || 0), 0, ruta || 'gym');
    await ctx.close();
  }
});

// ---------- Copias de seguridad ----------
async function exportar(page, boton) {
  // Se pulsa por código: el botón puede estar en otra pestaña de la app.
  const [d] = await Promise.all([page.waitForEvent('download'), page.evaluate(b => document.querySelector(b).click(), boton)]);
  return JSON.parse(fs.readFileSync(await d.path(), 'utf8'));
}
async function importar(page, input, contenido) {
  await page.setInputFiles(input, { name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(typeof contenido === 'string' ? contenido : JSON.stringify(contenido)) });
}

test('gym: la copia se guarda y se restaura igual', async () => {
  const datos = () => { localStorage.setItem('cf_medidas', JSON.stringify([{ f: '2026-12-01', p: 80, c: 95 }])); localStorage.setItem('cf_estado', JSON.stringify({ sesiones: ['2026-12-01T10:00:00.000Z'] })); };
  const { ctx, page } = await abrir('', { semilla: datos });
  const copia = await exportar(page, '#btnExport');
  assert.equal(copia.app, 'corefit');
  await page.evaluate(() => localStorage.clear());
  await Promise.all([page.waitForNavigation(), importar(page, '#fileImport', copia)]);
  const m = await page.evaluate(() => JSON.parse(localStorage.getItem('cf_medidas')));
  assert.deepEqual(m, [{ f: '2026-12-01', p: 80, c: 95 }]);
  await ctx.close();
});

test('gym: una copia mala no cambia nada y una con una fecha rota se limpia', async () => {
  const datos = () => localStorage.setItem('cf_medidas', JSON.stringify([{ f: '2026-12-01', p: 80, c: null }]));
  const { ctx, page, errores } = await abrir('', { semilla: datos });
  for (const mala of ['esto no es json', { app: 'otra' }, { app: 'corefit', cf_estado: 'hola', cf_medidas: 5 }]) {
    await importar(page, '#fileImport', mala);
    await page.waitForFunction(() => /no es una copia válida/.test(document.querySelector('#resumen').textContent));
    await page.evaluate(() => { document.querySelector('#resumen').textContent = ''; });
  }
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('cf_medidas'))), [{ f: '2026-12-01', p: 80, c: null }]);
  await Promise.all([page.waitForNavigation(), importar(page, '#fileImport', { app: 'corefit', cf_estado: { sesiones: [{}, '2026-12-02T09:00:00.000Z'] } })]);
  await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('cf_estado')).sesiones), ['2026-12-02T09:00:00.000Z']);
  assert.ok(await textoVisible(page) > 1000);
  assert.deepEqual(errores, []);
  await ctx.close();
});

test('boxeo: la copia se guarda, se restaura y rechaza archivos malos', async () => {
  const datos = () => { localStorage.setItem('bx_hechas', JSON.stringify([{ s: '2026-W49', p: 'A', f: 1, m: 20 }])); localStorage.setItem('bx_plan', '"B"'); };
  const { ctx, page, errores } = await abrir('boxeo/', { semilla: datos });
  await page.evaluate(() => document.querySelector('#copia').setAttribute('open', ''));
  const copia = await exportar(page, '#bExport');
  assert.equal(copia.app, 'sombra-boxeo');
  assert.equal(copia.bx_plan, 'B');
  await importar(page, '#fImport', { app: 'otra' });
  await page.waitForFunction(() => /no es una copia válida/.test(document.querySelector('#copiaMsg').textContent));
  await page.evaluate(() => localStorage.clear());
  await Promise.all([page.waitForNavigation(), importar(page, '#fImport', copia)]);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('bx_hechas'))), [{ s: '2026-W49', p: 'A', f: 1, m: 20 }]);
  assert.deepEqual(errores, []);
  await ctx.close();
});

// ---------- Lo básico de cada app funciona ----------
test('boxeo: el asalto cuenta atrás y la pausa lo para', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto(base + 'boxeo/');
  await page.click('#bEmpezar');
  await page.clock.runFor(5000);
  const t0 = await page.textContent('#rT');
  await page.clock.runFor(30000);
  const t1 = await page.textContent('#rT');
  assert.notEqual(t0, t1, 'el reloj no avanza');
  await page.click('#bPlay');
  await page.clock.runFor(10000);
  assert.equal(await page.textContent('#rT'), t1, 'la pausa no para el reloj');
  await ctx.close();
});

test('baile: marcar una lección pasa a la siguiente y se guarda al recargar', async () => {
  const { ctx, page } = await abrir('baile/');
  const antes = await page.textContent('#lesson h2, #lesson h3');
  await page.click('#mark');
  const despues = await page.textContent('#lesson h2, #lesson h3');
  assert.notEqual(antes, despues);
  await page.reload();
  assert.equal(await page.textContent('#lesson h2, #lesson h3'), despues);
  await ctx.close();
});

test('gym: al recargar se conservan las medidas', async () => {
  const { ctx, page } = await abrir('');
  await page.evaluate(() => { document.querySelector('#fPeso').value = '81.5'; document.querySelector('#fCint').value = '94'; });
  await page.evaluate(() => document.querySelector('#btnGuardar').click());
  await page.reload();
  const m = await page.evaluate(() => JSON.parse(localStorage.getItem('cf_medidas')));
  assert.equal(m.length, 1);
  assert.equal(m[0].p, 81.5);
  await ctx.close();
});

test('boxeo: botones de al menos 44 px y texto de al menos 13 px (se usa sudando y en movimiento)', async () => {
  const { ctx, page } = await abrir('boxeo/');
  await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
  const r = await page.evaluate(() => {
    const ctl = [...document.querySelectorAll('button, a, select, summary, input:not([type=file])')].filter(e => e.offsetParent);
    const pequeños = ctl.filter(e => { const b = e.getBoundingClientRect(); return b.height < 44 || b.width < 44; })
      .map(e => (e.textContent || '').trim().slice(0, 20));
    const letra = [...document.querySelectorAll('body *')].filter(e => e.offsetParent && [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()))
      .filter(e => parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.textContent.trim().slice(0, 20));
    return { pequeños, letra };
  });
  assert.deepEqual(r.pequeños, [], 'botones pequeños');
  assert.deepEqual(r.letra, [], 'texto pequeño');
  await ctx.close();
});
