process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const { chromium } = require('playwright');
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = 'C:\\Users\\JahirPC\\Desktop\\U\\ProyectoFinal\\TrabajoFinalFlutter-20261126T230010Z-1-001\\TrabajoFinalFlutter\\Proyecto Seguridad';
const OUT = path.join(ROOT, 'evidencia', 'capturas');
fs.mkdirSync(OUT, { recursive: true });
const API = 'https://localhost:5443';
const WEB = 'http://localhost:5173';
const results = [];
const only = process.argv[2] || 'all';

// ---------- API process ----------
let apiProc = null;
let apiLog = [];
function startApi(short) {
  return new Promise((resolve, reject) => {
    apiLog = [];
    apiProc = spawn('C:\\Program Files\\dotnet\\dotnet.exe', ['run', '--no-build', '--project', path.join(ROOT, 'api', 'Notas.Api.csproj'),
      '--launch-profile', short ? 'Notas.Api - Sesión breve' : 'Notas.Api'], { env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1' } });
    const t = setTimeout(() => reject(new Error('API no arrancó')), 60000);
    const on = d => { const s = d.toString(); apiLog.push(...s.split(/\r?\n/).filter(Boolean)); if (s.includes('Now listening')) { clearTimeout(t); resolve(); } };
    apiProc.stdout.on('data', on); apiProc.stderr.on('data', on);
  });
}
function stopApi() {
  if (!apiProc) return;
  try { execSync(`taskkill /PID ${apiProc.pid} /T /F`, { stdio: 'ignore' }); } catch {}
  try { execSync('taskkill /IM Notas.Api.exe /F', { stdio: 'ignore' }); } catch {}
  apiProc = null;
}

async function call(method, p, token, body, rawBody) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined || rawBody) headers['Content-Type'] = 'application/json';
  const r = await fetch(API + p, { method, headers, body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)) });
  const text = await r.text();
  return { status: r.status, text, headers: Object.fromEntries(r.headers) };
}
const login = async u => JSON.parse((await call('POST', '/sesiones', null, { usuario: u, clave: 'utec123' })).text).token;
const b64url = s => Buffer.from(s).toString('base64url');

// ---------- Screenshot helpers ----------
let browser;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
async function termShot(id, title, lines) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 200 } });
  const html = `<html><body style="margin:0;background:#0c0c0c;font:14px Consolas,monospace;color:#ccc">
  <div style="background:#1f1f1f;color:#fff;padding:8px 14px;font:13px Segoe UI">Windows PowerShell — ${esc(id)} · ${esc(title)}</div>
  <pre style="margin:0;padding:14px;white-space:pre-wrap;word-break:break-all">${lines.map(l => l.startsWith('PS>') ? `<span style="color:#f9f1a5">${esc(l)}</span>` : l.startsWith('=>') ? `<span style="color:#3fe07a">${esc(l)}</span>` : esc(l)).join('\n')}</pre></body></html>`;
  await page.setContent(html);
  const file = path.join(OUT, `${id}.png`);
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
  return path.basename(file);
}

function attachNet(page) {
  page.net = [];
  page.on('response', async r => {
    if (!r.url().startsWith(API)) return;
    const req = r.request();
    if (req.method() === 'OPTIONS') return;
    let body = ''; try { body = (await r.text()).slice(0, 120); } catch {}
    page.net.push({ m: req.method(), p: new URL(r.url()).pathname, s: r.status(), auth: !!req.headers()['authorization'], body });
  });
  page.on('requestfailed', r => { if (r.url().startsWith(API)) page.net.push({ m: r.method(), p: new URL(r.url()).pathname, s: '(failed) ' + r.failure()?.errorText, auth: false, body: '' }); });
  page.cons = [];
  page.on('console', m => { if (m.type() === 'error') page.cons.push(m.text().slice(0, 200)); });
}
async function uiShot(page, id, caption) {
  await page.waitForTimeout(400);
  const img = (await page.screenshot()).toString('base64');
  const store = await page.evaluate(() => Object.keys(sessionStorage).map(k => [k, sessionStorage.getItem(k).length]));
  const net = page.net.slice(-8);
  const cons = page.cons.slice(-3);
  const p = await browser.newPage({ viewport: { width: 1500, height: 700 } });
  const row = n => `<tr><td>${n.m}</td><td>${esc(n.p)}</td><td style="color:${String(n.s).startsWith('2') ? '#0a7d32' : '#c0262d'};font-weight:600">${esc(n.s)}</td><td>${n.auth ? 'Bearer ✓' : '—'}</td><td style="color:#555">${esc(n.body)}</td></tr>`;
  await p.setContent(`<html><body style="margin:0;font:13px Segoe UI;display:flex;background:#f3f3f3">
  <img src="data:image/png;base64,${img}" style="width:900px;border-right:1px solid #ccc">
  <div style="padding:12px;width:580px">
   <div style="font-weight:700;font-size:15px">${esc(id)}</div><div style="color:#444;margin-bottom:10px">${esc(caption)}</div>
   <div style="font-weight:600">Red (peticiones a ${API}, capturadas por Playwright)</div>
   <table style="border-collapse:collapse;width:100%;font:12px Consolas" border="1" cellpadding="3">${net.length ? net.map(row).join('') : '<tr><td>(sin peticiones)</td></tr>'}</table>
   <div style="font-weight:600;margin-top:10px">Session Storage · ${WEB}</div>
   <pre style="background:#fff;border:1px solid #ccc;padding:6px;margin:4px 0">${store.length ? store.map(([k, l]) => `${esc(k)}  (${l} caracteres cifrados)`).join('\n') : '(vacío)'}</pre>
   ${cons.length ? `<div style="font-weight:600;margin-top:10px">Consola (errores)</div><pre style="background:#fff0f0;border:1px solid #e99;padding:6px;white-space:pre-wrap">${cons.map(esc).join('\n')}</pre>` : ''}
  </div></body></html>`);
  await p.screenshot({ path: path.join(OUT, `${id}.png`), fullPage: true });
  await p.close();
  return `${id}.png`;
}

// ---------- Flutter helpers ----------
async function openApp(ctx) {
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  attachNet(page);
  await page.goto(WEB);
  await page.locator('flt-semantics-placeholder').evaluate(e => e.click());
  await page.waitForTimeout(500);
  return page;
}
const tap = (page, name) => page.getByRole('button', { name, exact: true }).evaluate(e => e.click());
async function type(page, i, str) {
  const box = page.getByRole('textbox').nth(i);
  await box.click(); await page.waitForTimeout(300);
  await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace');
  await page.keyboard.type(str, { delay: 25 });
}
async function doLogin(page, u, c = 'utec123') {
  await page.getByRole('button', { name: 'Ingresar', exact: true }).waitFor();
  await type(page, 0, u); await type(page, 1, c);
  await tap(page, 'Ingresar');
}
const waitText = (page, t, timeout) => page.getByText(t).first().waitFor({ timeout });
const back = page => page.getByRole('button', { name: /Back|Atrás|Volver/i }).first().evaluate(e => e.click());
const openNote = (page, title) => page.getByRole('button', { name: new RegExp(title) }).first().evaluate(e => e.click());
const logoutBtn = page => page.getByRole('button', { name: 'Cerrar sesión' }).evaluate(e => e.click());

function rec(id, user, red, pasos, esperado, obtenido, http, ok, img) {
  results.push({ id, user, red, pasos, esperado, obtenido, http, estado: ok ? 'Aprobado' : 'Fallido', img });
  console.log(`${ok ? 'OK ' : 'FALLA'} ${id} ${http} ${obtenido}`);
}
let curPage=null;
async function step(id, fn) { try { await fn(); } catch (e) { if (curPage) await curPage.screenshot({ path: path.join(OUT, `_error-${id}.png`) }).catch(()=>{}); console.log('ERROR', id, e.message.split('\n')[0]); results.push({ id, user: '', red: '', pasos: '', esperado: '', obtenido: 'Error de ejecución: ' + e.message.split('\n')[0], http: '', estado: 'Fallido', img: '' }); } }


// ---------- Casos complementarios del plan inicial ----------
const newCtx = () => browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 900, height: 700 }, serviceWorkers: 'block' });
async function phaseExtra() {
  let ctx = await newCtx();
  let page = await openApp(ctx); curPage = page;
  await step('CP-A07', async () => {
    await doLogin(page, '  duglasutec  ');
    await waitText(page, 'Cuaderno de DuglasUtec');
    const img = await uiShot(page, 'CP-A07', 'Usuario escrito en minúsculas y con espacios: ingresa como DuglasUtec.');
    rec('CP-A07', 'DuglasUtec / Estudiante', 'En línea', 'Ingresar "  duglasutec  " / utec123', 'Ingresa como DuglasUtec', 'Ingresó: "Cuaderno de DuglasUtec"', page.net.at(-2)?.s, true, img);
  });
  await step('CP-B08', async () => {
    await openNote(page, 'Próxima entrega'); await tap(page, 'Guardar sin conexión');
    await waitText(page, 'Copia guardada en este dispositivo.');
    await tap(page, 'Editar nota'); await type(page, 1, 'Texto cambiado en línea para la prueba B08.'); await tap(page, 'Guardar cambios');
    await waitText(page, 'Nota actualizada.'); await back(page); await page.waitForTimeout(300);
    await tap(page, 'Guardadas'); await page.waitForTimeout(600);
    await openNote(page, 'Próxima entrega'); await page.waitForTimeout(600);
    const viejo = await page.getByText(/Llevar el prototipo/).count();
    const img = await uiShot(page, 'CP-B08', 'Guardadas muestra la copia anterior: no se actualiza sola después de editar en línea.');
    rec('CP-B08', 'DuglasUtec / Estudiante', 'Local', 'Guardar copia → editar en línea → abrir Guardadas', 'La copia mantiene el texto anterior hasta volver a guardarla', viejo ? 'La copia conserva "Llevar el prototipo…"' : 'La copia ya muestra el texto nuevo', '200', viejo > 0, img);
    await back(page); await tap(page, 'En línea'); await page.waitForTimeout(500);
  });
  await step('CP-D03', async () => {
    await tap(page, 'Nueva nota'); await type(page, 0, 'Prueba D03'); await type(page, 1, 'Nota para comprobar la copia local tras reiniciar la API.');
    await tap(page, 'Crear nota'); await waitText(page, 'Nota creada.');
    await tap(page, 'Guardar sin conexión'); await waitText(page, 'Copia guardada en este dispositivo.'); await back(page);
    stopApi(); await startApi(false);
    await tap(page, 'Guardadas'); await waitText(page, 'Prueba D03');
    const img = await uiShot(page, 'CP-D03', 'API reiniciada sin volver a En línea: la copia de "Prueba D03" sigue en Guardadas aunque ya no existe en la API.');
    const api = await call('GET', '/notas', await login('DuglasUtec'));
    const enApi = api.text.includes('Prueba D03');
    rec('CP-D03', 'DuglasUtec / Estudiante', 'API reiniciada', 'Crear y guardar "Prueba D03" → reiniciar API → Guardadas', 'Copia legible aunque la nota ya no exista en la API', `Copia visible; en la API: ${enApi ? 'sí' : 'no'}`, '—', !enApi, img);
  });
  await step('CP-B04', async () => {
    stopApi(); await page.waitForTimeout(500);
    await tap(page, 'En línea'); await page.waitForTimeout(800);
    await tap(page, 'Nueva nota'); await type(page, 0, 'Prueba B04'); await type(page, 1, 'Intento sin API.');
    await tap(page, 'Crear nota');
    await waitText(page, 'No se pudo consultar la API');
    const img = await uiShot(page, 'CP-B04', 'API detenida: crear una nota muestra error y la nota no se agrega.');
    const last = page.net.at(-1);
    rec('CP-B04', 'DuglasUtec / Estudiante', 'API detenida', 'Detener API → Nueva nota → Crear nota', 'Mensaje de error; la nota no aparece', `Mensaje mostrado; ${String(last?.s).replace('(failed) net::', '')}`, 'Sin respuesta', String(last?.s).includes('failed'), img);
    await startApi(false);
  });
  await ctx.close();

  await step('CP-C09', async () => {
    const c2 = await newCtx(); const p2 = await c2.newPage(); p2.setDefaultTimeout(15000); attachNet(p2); curPage = p2;
    await p2.clock.install();
    await p2.goto(WEB); await p2.locator('flt-semantics-placeholder').evaluate(e => e.click()); await p2.waitForTimeout(500);
    await doLogin(p2, 'DuglasUtec'); await waitText(p2, 'Próxima entrega');
    await uiShot(p2, 'CP-C09-antes', 'Antes de adelantar el reloj: sesión con 30 min.');
    await p2.clock.fastForward('01:00:00'); await p2.clock.runFor(2000);
    await waitText(p2, 'Tu sesión venció. Ingresa nuevamente.');
    const img = await uiShot(p2, 'CP-C09', 'Reloj del navegador adelantado 1 hora: la app cierra la sesión de inmediato.');
    rec('CP-C09', 'DuglasUtec / Estudiante', 'En línea', 'Iniciar sesión → adelantar el reloj del navegador 1 h', 'Cierre inmediato en el cliente', '"Tu sesión venció. Ingresa nuevamente."', '—', true, img);
    await c2.close();
  });

  await step('CP-D05', async () => {
    const cA = await newCtx(), cB = await newCtx();
    const pA = await openApp(cA), pB = await openApp(cB); curPage = pA;
    await doLogin(pA, 'DuglasUtec'); await doLogin(pB, 'DuglasUtec');
    await waitText(pA, 'Reunión de tutoría'); await waitText(pB, 'Reunión de tutoría');
    for (const [pg, txt] of [[pA, 'Edición desde la pestaña A.'], [pB, 'Edición desde la pestaña B.']]) {
      await openNote(pg, 'Reunión de tutoría'); await tap(pg, 'Editar nota');
      await type(pg, 1, txt);
    }
    await tap(pA, 'Guardar cambios'); await waitText(pA, 'Nota actualizada.');
    await tap(pB, 'Guardar cambios'); await waitText(pB, 'Nota actualizada.');
    const n1 = JSON.parse((await call('GET', '/notas/1', await login('DuglasUtec'))).text);
    await uiShot(pA, 'CP-D05-A', 'Pestaña A guarda primero su edición.');
    const img = await uiShot(pB, 'CP-D05', 'Pestaña B guarda después: su versión reemplaza a la de A sin aviso de conflicto.');
    rec('CP-D05', 'DuglasUtec (dos pestañas)', 'En línea', 'Editar la nota 1 en dos pestañas → guardar A y luego B', 'Gana la última; sin error de conflicto', `Texto final en la API: "${n1.texto}"`, '200 / 200', n1.texto.includes('pestaña B'), img);
    await cA.close(); await cB.close();
  });
}
(async () => {
  browser = await chromium.launch({ channel: 'chrome' });
  try { await startApi(false); await phaseExtra(); }
  finally {
    stopApi(); await browser.close();
    fs.writeFileSync(path.join(OUT, 'resultados-extra.json'), JSON.stringify(results, null, 1));
    console.log('listo', results.length);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
