// R-08 en la app web: Chrome con validación normal de certificados (sin ignorar errores HTTPS).
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 }, serviceWorkers: 'block' });
  const fails = [];
  page.on('requestfailed', r => { if (r.url().startsWith('https://localhost:5443')) fails.push(r.failure()?.errorText); });
  await page.goto('http://localhost:5173');
  await page.locator('flt-semantics-placeholder').evaluate(e => e.click());
  const type = async (i, s) => { await page.getByRole('textbox').nth(i).click(); await page.waitForTimeout(250); await page.keyboard.type(s, { delay: 20 }); };
  await page.getByRole('button', { name: 'Ingresar', exact: true }).waitFor();
  await type(0, 'DuglasUtec'); await type(1, 'utec123');
  await page.getByRole('button', { name: 'Ingresar', exact: true }).evaluate(e => e.click());
  await page.getByText('No se pudo consultar la API').first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: process.argv[2] });
  console.log('errores de red:', JSON.stringify(fails));
  await browser.close();
})().catch(e => { console.error(e.message); process.exitCode = 1; });
