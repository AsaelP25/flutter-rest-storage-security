// Mide memoria heap de JS, uso de CPU del hilo principal y fotogramas lentos de la app web
// durante 60 s de uso (ingreso, listado, crear nota, guardar copia, alternar pestañas).
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2];
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1000,800'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 700 }, serviceWorkers: 'block' });
  const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  await page.addInitScript(() => {
    window.__iv = []; let last = performance.now();
    const loop = t => { window.__iv.push(t - last); last = t; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.goto('http://localhost:5173');
  await page.locator('flt-semantics-placeholder').evaluate(e => e.click());
  const tap = name => page.getByRole('button', { name, exact: true }).evaluate(e => e.click());
  const type = async (i, s) => { await page.getByRole('textbox').nth(i).click(); await page.waitForTimeout(250); await page.keyboard.press('Control+A'); await page.keyboard.type(s, { delay: 20 }); };
  await page.getByRole('button', { name: 'Ingresar', exact: true }).waitFor();
  await type(0, 'DuglasUtec'); await type(1, 'utec123'); await tap('Ingresar');
  await page.getByText('Próxima entrega').first().waitFor();
  await page.evaluate(() => { window.__iv = []; });
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  const samples = []; let prev = await m(); const t0 = Date.now(); let k = 0;
  const sampler = setInterval(async () => {
    const cur = await m();
    samples.push({ s: Math.round((Date.now() - t0) / 1000), heapMB: cur.JSHeapUsedSize / 1048576, cpu: 100 * (cur.TaskDuration - prev.TaskDuration) / (cur.Timestamp - prev.Timestamp) });
    prev = cur;
  }, 1000);
  while (Date.now() - t0 < 60000) {
    k++;
    try {
      await tap('Nueva nota'); await type(0, `Perf ${k}`); await type(1, 'Nota de la prueba de rendimiento.'); await tap('Crear nota');
      await page.getByText('Nota creada.').first().waitFor();
      await tap('Guardar sin conexión'); await page.getByText('Copia guardada en este dispositivo.').first().waitFor();
      await page.getByRole('button', { name: /Back|Atrás|Volver/i }).first().evaluate(e => e.click());
      await tap('Guardadas'); await page.waitForTimeout(700); await tap('En línea'); await page.waitForTimeout(700);
    } catch (e) { console.log('iteración', k, e.message.split('\n')[0]); await page.waitForTimeout(1000); }
  }
  clearInterval(sampler); await new Promise(r => setTimeout(r, 1200));
  const iv = await page.evaluate(() => window.__iv);
  await browser.close();
  const h = samples.map(x => x.heapMB), c = samples.map(x => x.cpu);
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const sd = a => { const mu = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - mu) ** 2, 0) / (a.length - 1)); };
  const slow = iv.filter(x => x > 1000 / 60 * 1.5).length;
  const res = { muestras: samples.length, iteraciones: k, heapMedia: mean(h), heapDE: sd(h), heapMax: Math.max(...h), cpuMedia: mean(c), cpuDE: sd(c), fotogramas: iv.length, lentos: slow, pctLentos: 100 * slow / iv.length, fpsMedio: 1000 / mean(iv) };
  fs.writeFileSync(OUT, JSON.stringify({ resumen: res, samples }, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exitCode = 1; });
