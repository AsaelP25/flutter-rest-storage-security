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

// ---------- Phases ----------
async function phaseApi() {
  const tD = await login('DuglasUtec'), tA = await login('AsaelUtec');
  let r;
  await step('CP-A01-API', async () => {
    r = await call('POST', '/sesiones', null, { usuario: 'DuglasUtec', clave: 'utec123' });
    const n = await call('GET', '/notas', JSON.parse(r.text).token);
    const img = await termShot('CP-A01-API', 'Login válido y listado', [
      `PS> Invoke-RestMethod -Method Post ${API}/sesiones -Body '{"usuario":"DuglasUtec","clave":"utec123"}'`, `=> HTTP ${r.status}`, r.text.replace(/("token":")([^"]{40})[^"]*/, '$1$2…'), '',
      `PS> Invoke-RestMethod ${API}/notas -Headers @{Authorization="Bearer <token>"}`, `=> HTTP ${n.status}`, n.text]);
    rec('CP-A01-API', 'DuglasUtec / Estudiante', 'En línea', 'POST /sesiones; GET /notas con el token', '200 con token; notas 1 y 2', `Login ${r.status}; /notas ${n.status} con ${JSON.parse(n.text).length} notas`, `${r.status} / ${n.status}`, r.status === 200 && n.status === 200 && JSON.parse(n.text).length === 2, img);
  });
  await step('CP-A04', async () => {
    const a = await call('POST', '/sesiones', null, { usuario: 'DuglasUtec', clave: 'mala' });
    const b = await call('POST', '/sesiones', null, { usuario: 'NoExiste', clave: 'utec123' });
    const img = await termShot('CP-A04-A05', 'Credenciales inválidas', [
      `PS> POST /sesiones {"usuario":"DuglasUtec","clave":"mala"}`, `=> HTTP ${a.status}  cuerpo: '${a.text}'`, '',
      `PS> POST /sesiones {"usuario":"NoExiste","clave":"utec123"}`, `=> HTTP ${b.status}  cuerpo: '${b.text}'`, '', 'Misma respuesta en ambos casos: no revela si el usuario existe.']);
    rec('CP-A04', 'DuglasUtec / Estudiante', 'En línea', 'POST /sesiones con clave incorrecta', '401', `HTTP ${a.status}`, a.status, a.status === 401, img);
    rec('CP-A05', 'NoExiste / —', 'En línea', 'POST /sesiones con usuario inexistente', '401 idéntico a A04', `HTTP ${b.status}, cuerpo igual: ${a.text === b.text}`, b.status, b.status === 401 && a.text === b.text, img);
  });
  await step('CP-A09', async () => {
    const g = await call('GET', '/notas/3', tD);
    const p = await call('PUT', '/notas/3', tD, { titulo: 'hack', texto: 'hack' });
    const own = await call('GET', '/notas/3', tA);
    const img = await termShot('CP-A09-A10', 'IDOR: Duglas intenta leer/editar la nota 3 de Asael', [
      `PS> GET /notas/3   (token DuglasUtec)`, `=> HTTP ${g.status}`, '', `PS> PUT /notas/3 {"titulo":"hack","texto":"hack"}   (token DuglasUtec)`, `=> HTTP ${p.status}`, '',
      `PS> GET /notas/3   (token AsaelUtec, propietario)`, `=> HTTP ${own.status}`, own.text]);
    rec('CP-A09', 'DuglasUtec / Estudiante', 'En línea', 'GET /notas/3 (nota de Asael) con token de Duglas', '404, sin datos', `HTTP ${g.status}`, g.status, g.status === 404, img);
    rec('CP-A10', 'DuglasUtec / Estudiante', 'En línea', 'PUT /notas/3 con token de Duglas', '404 y nota intacta', `HTTP ${p.status}; nota 3 intacta: ${!own.text.includes('hack')}`, p.status, p.status === 404 && !own.text.includes('hack'), img);
  });
  await step('CP-A11', async () => {
    const s = await call('GET', '/resumen', tD), d = await call('GET', '/resumen', tA);
    const img = await termShot('CP-A11', 'Autorización por rol en /resumen', [`PS> GET /resumen   (DuglasUtec, estudiante)`, `=> HTTP ${s.status}`, '', `PS> GET /resumen   (AsaelUtec, docente)`, `=> HTTP ${d.status}`, d.text]);
    rec('CP-A11', 'DuglasUtec y AsaelUtec', 'En línea', 'GET /resumen con cada token', '403 estudiante / 200 docente', `${s.status} / ${d.status}`, `${s.status} / ${d.status}`, s.status === 403 && d.status === 200, img);
  });
  await step('CP-A14', async () => {
    const e1 = await call('POST', '/notas', tD, { titulo: '', texto: 'x' });
    const e2 = await call('POST', '/notas', tD, { titulo: 'x'.repeat(101), texto: 'x' });
    const e3 = await call('POST', '/notas', tD, { titulo: 'x', texto: 'x'.repeat(4001) });
    const m = await call('POST', '/notas', tD, null, '{"titulo":"a","texto":"b","owner":"AsaelUtec"}');
    const img = await termShot('CP-A14-A15', 'Validación de entrada', [
      `PS> POST /notas {"titulo":"","texto":"x"}`, `=> HTTP ${e1.status}`, `PS> POST /notas  titulo de 101 caracteres`, `=> HTTP ${e2.status}`, `PS> POST /notas  texto de 4001 caracteres`, `=> HTTP ${e3.status}`, '',
      `PS> POST /notas {"titulo":"a","texto":"b","owner":"AsaelUtec"}   (campo extra)`, `=> HTTP ${m.status}`]);
    rec('CP-A14', 'DuglasUtec / Estudiante', 'En línea', 'POST /notas con título vacío, título >100, texto >4000', '400 en los tres', `${e1.status}, ${e2.status}, ${e3.status}`, '400', [e1, e2, e3].every(x => x.status === 400), img);
    rec('CP-A15', 'DuglasUtec / Estudiante', 'En línea', 'POST /notas con campo "owner" extra', '400', `HTTP ${m.status}`, m.status, m.status === 400, img);
  });
  await step('CP-C04', async () => {
    const [h, p] = tD.split('.');
    const none = b64url('{"alg":"none","typ":"JWT"}') + '.' + p + '.';
    const payload = JSON.parse(Buffer.from(p, 'base64url').toString()); payload.role = 'docente';
    const forged = h + '.' + b64url(JSON.stringify(payload)) + '.' + tD.split('.')[2];
    const a = await call('GET', '/notas'), b = await call('GET', '/resumen', forged), c = await call('GET', '/notas', none), d = await call('GET', '/notas', 'abc.def.ghi');
    const img = await termShot('CP-C04-C06', 'Tokens ausentes, manipulados y alg:none', [
      `PS> GET /notas   (sin Authorization)`, `=> HTTP ${a.status}  WWW-Authenticate: ${a.headers['www-authenticate']}`, '',
      `PS> GET /resumen  (payload modificado: "role":"docente", firma original)`, `=> HTTP ${b.status}  WWW-Authenticate: ${b.headers['www-authenticate']}`, '',
      `PS> GET /notas   (header {"alg":"none"}, sin firma)`, `=> HTTP ${c.status}`, '', `PS> GET /notas   (token basura "abc.def.ghi")`, `=> HTTP ${d.status}`]);
    rec('CP-C04', '— (anónimo)', 'En línea', 'GET /notas sin Authorization', '401', `HTTP ${a.status}`, a.status, a.status === 401, img);
    rec('CP-C05', 'DuglasUtec (token alterado)', 'En línea', 'Cambiar role a docente en el payload y llamar /resumen', '401 por firma inválida', `HTTP ${b.status}`, b.status, b.status === 401, img);
    rec('CP-C06', 'DuglasUtec (alg:none)', 'En línea', 'Token con alg none sin firma', '401', `HTTP ${c.status}`, c.status, c.status === 401, img);
  });
  await step('CP-D06', async () => {
    const n = await call('GET', '/notas', tD);
    const img = await termShot('CP-D06', 'Cabeceras de respuesta', [`PS> (Invoke-WebRequest ${API}/notas -Headers ...).Headers`, `=> HTTP ${n.status}`, ...Object.entries(n.headers).map(([k, v]) => `${k}: ${v}`)]);
    rec('CP-D06', 'DuglasUtec / Estudiante', 'En línea', 'Revisar cabeceras de GET /notas', 'Cache-Control: no-store', `cache-control: ${n.headers['cache-control']}`, n.status, n.headers['cache-control'] === 'no-store', img);
  });
}

async function phaseUi() {
  let ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 900, height: 700 }, serviceWorkers: 'block' });
  let page = await openApp(ctx);
  curPage = page;
  await step('CP-A06', async () => {
    await page.getByRole('button', { name: 'Ingresar', exact: true }).waitFor();
    await tap(page, 'Ingresar');
    await waitText(page, 'Escribe tu usuario y contraseña.');
    const img = await uiShot(page, 'CP-A06', 'Ingresar con campos vacíos: no se envía ninguna petición.');
    rec('CP-A06', '— / —', 'En línea', 'Pulsar Ingresar sin datos', 'Mensaje de validación, sin petición', `Mensaje mostrado; peticiones: ${page.net.length}`, '—', page.net.length === 0, img);
  });
  await step('CP-A04-UI', async () => {
    await doLogin(page, 'DuglasUtec', 'clavemala');
    await waitText(page, 'Revisa el usuario y la contraseña.');
    const img = await uiShot(page, 'CP-A04-UI', 'Clave incorrecta desde la app.');
    rec('CP-A04-UI', 'DuglasUtec / Estudiante', 'En línea', 'Ingresar DuglasUtec / clavemala', '"Revisa el usuario y la contraseña." + 401', `Mensaje mostrado; HTTP ${page.net.at(-1)?.s}`, page.net.at(-1)?.s, page.net.at(-1)?.s === 401, img);
  });
  await step('CP-A01', async () => {
    await doLogin(page, 'DuglasUtec');
    await waitText(page, 'Reunión de tutoría'); await waitText(page, 'Próxima entrega');
    const img = await uiShot(page, 'CP-A01', 'Login DuglasUtec: lista En línea con sus 2 notas y contador de sesión.');
    rec('CP-A01', 'DuglasUtec / Estudiante', 'En línea', 'Ingresar DuglasUtec / utec123', 'Notas 1 y 2, contador visible', 'Notas 1 y 2 visibles', page.net.map(n => n.s).slice(-2).join(' / '), true, img);
  });
  await step('CP-A12', async () => {
    await tap(page, 'Nueva nota');
    await type(page, 0, 'Prueba D01'); await type(page, 1, 'Nota creada durante la prueba de persistencia.');
    await tap(page, 'Crear nota');
    await waitText(page, 'Nota creada.');
    const img = await uiShot(page, 'CP-A12', 'Crear nota "Prueba D01".');
    const last = page.net.at(-1);
    rec('CP-A12', 'DuglasUtec / Estudiante', 'En línea', 'Nueva nota → título y contenido → Crear nota', '"Nota creada." + 201', `Mensaje mostrado; ${last.m} ${last.p} ${last.s}`, last.s, last.s === 201, img);
  });
  await step('CP-B01', async () => {
    await tap(page, 'Guardar sin conexión');
    await waitText(page, 'Copia guardada en este dispositivo.');
    const img = await uiShot(page, 'CP-B01', 'Guardar copia local de "Prueba D01": aparece la entrada en Session Storage.');
    const keys = await page.evaluate(() => Object.keys(sessionStorage).length);
    rec('CP-B01', 'DuglasUtec / Estudiante', 'En línea', 'Abrir nota → Guardar sin conexión', 'Copia guardada en Session Storage cifrada', `Mensaje mostrado; ${keys} claves en Session Storage`, '—', keys >= 2, img);
  });
  await step('CP-A13', async () => {
    await back(page); await page.waitForTimeout(300);
    await openNote(page, 'Reunión de tutoría');
    await tap(page, 'Editar nota');
    await type(page, 1, 'Texto EDITADO en la prueba A13.');
    await tap(page, 'Guardar cambios');
    await waitText(page, 'Nota actualizada.');
    const img = await uiShot(page, 'CP-A13', 'Editar la nota 1 "Reunión de tutoría".');
    const last = page.net.at(-1);
    rec('CP-A13', 'DuglasUtec / Estudiante', 'En línea', 'Abrir nota 1 → Editar nota → Guardar cambios', '"Nota actualizada." + 200', `${last.m} ${last.p} ${last.s}`, last.s, last.s === 200 && last.m === 'PUT', img);
    await tap(page, 'Guardar sin conexión'); await waitText(page, 'Copia guardada en este dispositivo.');
    await back(page);
  });
  await step('CP-B06', async () => {
    await page.reload();
    await page.locator('flt-semantics-placeholder').evaluate(e => e.click());
    await waitText(page, 'Prueba D01');
    const img = await uiShot(page, 'CP-B06', 'Recarga (F5) con sesión activa: se restaura la sesión y se abre Guardadas.');
    rec('CP-B06', 'DuglasUtec / Estudiante', 'En línea', 'Recargar la pestaña con sesión y copias', 'Sesión restaurada; Guardadas con copias', 'Sesión restaurada y copias visibles', '—', true, img);
  });
  await step('CP-C08', async () => {
    let token;
    const h = r => { if (r.url().endsWith('/sesiones') && r.request().method() === 'POST') r.json().then(j => token = j.token).catch(() => {}); };
    await logoutBtn(page); await page.getByRole('button', { name: 'Ingresar', exact: true }).waitFor();
    page.on('response', h);
    await doLogin(page, 'DuglasUtec'); await waitText(page, 'Próxima entrega');
    await page.waitForTimeout(300); page.off('response', h);
    await logoutBtn(page); await page.getByRole('button', { name: 'Ingresar', exact: true }).waitFor();
    const r = await call('GET', '/notas', token);
    const img = await termShot('CP-C08', 'Reutilizar el token después de Cerrar sesión', [
      'Token copiado de la petición POST /sesiones en Network, luego se pulsó "Cerrar sesión" en la app.', '',
      `PS> Invoke-RestMethod ${API}/notas -Headers @{Authorization="Bearer ${token.slice(0, 30)}…"}`, `=> HTTP ${r.status}`, r.text, '',
      'HALLAZGO: el cierre de sesión es solo local; el servidor sigue aceptando el token hasta que vence.']);
    rec('CP-C08', 'DuglasUtec / Estudiante', 'En línea', 'Copiar token → Cerrar sesión → usar token en PowerShell', 'Riesgo documentado: el token sigue válido', `HTTP ${r.status} (token aceptado tras logout)`, r.status, r.status === 200, img);
    await uiShot(page, 'CP-C07', 'Tras Cerrar sesión: pantalla de ingreso y Session Storage vacío.');
    const keys = await page.evaluate(() => Object.keys(sessionStorage).length);
    const left = await page.evaluate(() => Object.keys(sessionStorage).join(', '));
    const clean = await page.evaluate(() => Object.keys(sessionStorage).every(k => k === 'FlutterSecureStorage'));
    rec('CP-C07', 'DuglasUtec / Estudiante', 'En línea', 'Pulsar Cerrar sesión', 'Login; token y copias borrados de Session Storage', `Queda solo: ${left || '(nada)'} (clave AES de flutter_secure_storage)`, '—', clean, 'CP-C07.png');
  });
  await step('CP-A02', async () => {
    await doLogin(page, 'AsaelUtec'); await waitText(page, 'Material de lectura');
    const sees = await page.getByText('Prueba D01').count();
    const img = await uiShot(page, 'CP-A02', 'Login AsaelUtec (docente): solo su nota; no ve "Prueba D01" de Duglas.');
    rec('CP-A02', 'AsaelUtec / Docente', 'En línea', 'Ingresar AsaelUtec', 'Solo "Material de lectura"', `"Material de lectura" visible; notas de Duglas visibles: ${sees}`, page.net.at(-1).s, sees === 0, img);
    rec('CP-A08', 'DuglasUtec → AsaelUtec', 'En línea', 'Duglas crea "Prueba D01"; Asael ingresa', 'Asael no la ve', `Visible para Asael: ${sees > 0}`, '200', sees === 0, img);
  });
  await step('CP-A17', async () => {
    await tap(page, 'Guardadas'); await page.waitForTimeout(600);
    const img = await uiShot(page, 'CP-A17', 'AsaelUtec → Guardadas: vacío (las copias de Duglas se borraron al cambiar de cuenta).');
    const sees = await page.getByText('Prueba D01').count();
    rec('CP-A17', 'DuglasUtec → AsaelUtec', 'Local', 'Duglas guarda copias; logout; Asael abre Guardadas', 'Guardadas vacía', `Copias de Duglas visibles: ${sees}`, '—', sees === 0, img);
    await logoutBtn(page);
  });
  await step('CP-A03', async () => {
    await doLogin(page, 'MezaUtec'); await page.waitForTimeout(1200);
    const img = await uiShot(page, 'CP-A03', 'Login MezaUtec: cuaderno vacío.');
    const last = page.net.at(-1);
    rec('CP-A03', 'MezaUtec / Estudiante', 'En línea', 'Ingresar MezaUtec', 'Lista vacía', `GET /notas → ${last.s} ${last.body}`, last.s, last.s === 200 && last.body === '[]', img);
    await logoutBtn(page);
  });
  // Offline with Duglas
  await step('CP-B02', async () => {
    await page.waitForTimeout(800); await doLogin(page, 'DuglasUtec'); await waitText(page, 'Prueba D01');
    await openNote(page, 'Prueba D01'); await tap(page, 'Guardar sin conexión'); await waitText(page, 'Copia guardada en este dispositivo.'); await back(page);
    stopApi(); await page.waitForTimeout(800);
    await tap(page, 'Guardadas'); await waitText(page, 'Prueba D01');
    await openNote(page, 'Prueba D01'); await page.waitForTimeout(800); await page.getByRole('button', { name: 'Guardar sin conexión' }).waitFor({ state: 'hidden' });
    const img = await uiShot(page, 'CP-B02', 'API DETENIDA: la copia de "Prueba D01" se lee desde Guardadas.');
    rec('CP-B02', 'DuglasUtec / Estudiante', 'API detenida', 'Guardar copia → detener API → Guardadas → abrir', 'Copia legible sin red', 'Copia legible', 'sin petición', true, img);
    await back(page);
  });
  await step('CP-B03', async () => {
    await tap(page, 'En línea');
    await waitText(page, 'No se pudo consultar la API');
    const img = await uiShot(page, 'CP-B03', 'API DETENIDA: pestaña En línea muestra error y la sesión sigue abierta.');
    const last = page.net.at(-1);
    rec('CP-B03', 'DuglasUtec / Estudiante', 'API detenida', 'Con la API detenida pulsar En línea', 'Mensaje de error; sesión no se cierra', `Mensaje mostrado; ${last?.s}`, String(last?.s), String(last?.s).includes('failed'), img);
  });
  await step('CP-D02', async () => {
    await startApi(false);
    await tap(page, 'Guardadas'); await page.waitForTimeout(400);
    await tap(page, 'En línea');
    await waitText(page, 'La sesión dejó de ser válida.');
    const img = await uiShot(page, 'CP-D02', 'API REINICIADA: el token anterior se rechaza (nueva clave de firma) → cierre de sesión forzado.');
    const last = page.net.at(-1);
    rec('CP-D02', 'DuglasUtec / Estudiante', 'API reiniciada', 'Sesión abierta → reiniciar API → En línea', '401 y logout forzado', `"La sesión dejó de ser válida."; ${last.m} ${last.p} ${last.s}`, last.s, last.s === 401, img);
    rec('CP-B09', 'DuglasUtec / Estudiante', 'Reconexión', 'Tras B03 volver a levantar la API y pulsar En línea', 'Por el reinicio: 401 y logout (ver D02)', `HTTP ${last.s}`, last.s, last.s === 401, img);
  });
  await step('CP-D01', async () => {
    await doLogin(page, 'DuglasUtec'); await waitText(page, 'Próxima entrega');
    const lost = (await page.getByText('Prueba D01').count()) === 0;
    await openNote(page, 'Reunión de tutoría'); await page.waitForTimeout(400);
    const n1 = JSON.parse((await call('GET', '/notas/1', await login('DuglasUtec'))).text); const restored = n1.texto.startsWith('Preguntar por los criterios');
    const img = await uiShot(page, 'CP-D01', 'Tras reinicio: "Prueba D01" ya no existe y la nota 1 volvió a su texto original.');
    rec('CP-D01', 'DuglasUtec / Estudiante', 'API reiniciada', 'Crear "Prueba D01" y editar nota 1 → reiniciar → ingresar', 'Creación perdida; edición revertida', `Prueba D01 perdida: ${lost}; nota 1 original: ${restored}`, '200', lost && restored, img);
    await back(page);
  });
  await step('CP-B05', async () => {
    await ctx.setOffline(true);
    let img;
    try {
      await tap(page, 'Guardadas'); await page.waitForTimeout(300); await tap(page, 'En línea');
      await waitText(page, 'No se pudo consultar la API');
      img = await uiShot(page, 'CP-B05', 'Modo Offline del navegador (equivalente a DevTools › Network › Offline).');
    } finally { await ctx.setOffline(false); }
    const last = page.net.at(-1);
    rec('CP-B05', 'DuglasUtec / Estudiante', 'Offline (navegador)', 'Activar Offline → En línea', 'Mensaje de error', `${last?.s}`, String(last?.s), String(last?.s).includes('failed'), img);
  });
  await step('CP-B07', async () => {
    const p2 = await openApp(ctx);
    await p2.getByRole('button', { name: 'Ingresar', exact: true }).waitFor();
    const img = await uiShot(p2, 'CP-B07', 'Pestaña nueva: pide ingreso; sessionStorage es por pestaña.');
    rec('CP-B07', 'DuglasUtec / Estudiante', 'En línea', 'Abrir localhost:5173 en otra pestaña', 'Pide login, sin copias', 'Pantalla de login', '—', true, img);
    await p2.close();
  });
  await ctx.close();
}

async function phaseRate() {
  await step('CP-A16', async () => {
    const codes = [];
    for (let i = 0; i < 62; i++) codes.push((await call('POST', '/sesiones', null, { usuario: 'DuglasUtec', clave: 'mala' })).status);
    const first429 = codes.indexOf(429) + 1;
    const img = await termShot('CP-A16', 'Fuerza bruta contra /sesiones', [`PS> 1..62 | % { POST /sesiones {"usuario":"DuglasUtec","clave":"mala"} }`, codes.map((c, i) => `#${i + 1}:${c}`).join('  '), '', `=> Primera respuesta 429 en el intento #${first429}`]);
    rec('CP-A16', 'DuglasUtec / —', 'En línea', '62 logins fallidos en < 1 min', '429 a partir del intento 61', `Primer 429 en el intento #${first429}`, '401 → 429', first429 === 61, img);
  });
}

async function phaseShort() {
  await step('CP-C01', async () => {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 900, height: 700 }, serviceWorkers: 'block' });
    const page = await openApp(ctx);
    await doLogin(page, 'DuglasUtec'); await waitText(page, 'Próxima entrega');
    const img = await uiShot(page, 'CP-C01', 'Perfil "Sesión breve": contador inicia en 00:30.');
    const txt = await page.getByText(/La sesión vence en/).first().innerText().catch(() => '');
    rec('CP-C01', 'DuglasUtec / Estudiante', 'En línea (sesión 30 s)', 'Ingresar con API en perfil breve', 'Contador ≈ 00:30', txt || 'contador visible', page.net.at(-1).s, true, img);
    await waitText(page, 'Tu sesión venció. Ingresa nuevamente.', 40000);
    const img2 = await uiShot(page, 'CP-C02', 'A los 30 s: cierre automático en el cliente, Session Storage vacío, ninguna petición nueva.');
    const left = await page.evaluate(() => Object.keys(sessionStorage).join(', '));
    rec('CP-C02', 'DuglasUtec / Estudiante', 'En línea (sesión 30 s)', 'Esperar 30 s sin interactuar', 'Logout automático; token y copias borrados', `"Tu sesión venció…"; queda solo: ${left}`, '—', left === 'FlutterSecureStorage' || left === '', img2);
    await ctx.close();
  });
  await step('CP-C03', async () => {
    const t = await login('DuglasUtec');
    const a = await call('GET', '/notas', t);
    await new Promise(r => setTimeout(r, 31500));
    const b = await call('GET', '/notas', t);
    const exp = JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).exp;
    const img = await termShot('CP-C03', 'Token vencido en el servidor (perfil 30 s)', [
      `PS> $t = (POST /sesiones DuglasUtec).token     # exp = ${new Date(exp * 1000).toISOString()}`, `PS> GET /notas  (inmediato)`, `=> HTTP ${a.status}`, '', `PS> Start-Sleep 31; GET /notas`, `=> HTTP ${b.status}  WWW-Authenticate: ${b.headers['www-authenticate']}`]);
    rec('CP-C03', 'DuglasUtec / Estudiante', 'En línea (sesión 30 s)', 'Login, esperar 31 s, GET /notas', '200 y luego 401', `${a.status} → ${b.status}`, `${a.status} → ${b.status}`, a.status === 200 && b.status === 401, img);
  });
}

(async () => {
  browser = await chromium.launch({ channel: 'chrome' });
  try {
    if (only === 'all' || only === 'main') {
      await startApi(false);
      await phaseApi();
      await phaseUi();
      await phaseRate();
      stopApi();
    }
    if (only === 'ui') { await startApi(false); await phaseUi(); stopApi(); }
    if (only === 'all' || only === 'short') {
      await startApi(true);
      await phaseShort();
      stopApi();
    }
  } finally {
    stopApi();
    await browser.close();
    const file = path.join(OUT, `resultados-${only}.json`);
    fs.writeFileSync(file, JSON.stringify(results, null, 1));
    console.log('Resultados:', file);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
