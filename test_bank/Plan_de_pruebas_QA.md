# Plan de pruebas QA — Notas Privadas (Flutter Web + API .NET)

Basado en el código real del proyecto:

| Dato | Valor (fuente) |
| --- | --- |
| URL API | `https://localhost:5443` (`api/Properties/launchSettings.json`) |
| Origen permitido por CORS | **solo** `http://localhost:5173` · métodos GET/POST/PUT · headers `Authorization`, `Content-Type` (`api/Program.cs`) |
| Endpoints | `POST /sesiones` (público), `GET /notas`, `GET /notas/{id}`, `POST /notas`, `PUT /notas/{id}`, `GET /resumen` (solo rol `docente`) |
| JWT | HS256, emisor `notas-laboratorio`, audiencia `notas-android`, `ClockSkew = 0`, 30 min (perfil "Sesión breve" = 30 s). La **clave de firma se genera al arrancar** la API |
| Persistencia API | `ConcurrentDictionary` en memoria: 3 notas semilla (ids 1-2 Duglas, 3 Asael) |
| Persistencia web | copias "Guardadas" en `sessionStorage` (flutter_secure_storage, `useSessionStorage: true`) |
| Rate limit | `POST /sesiones`: 60 solicitudes/min → **429** |
| Validación de cuerpo | Título 1-100, Texto 1-4000; campos desconocidos rechazados (`UnmappedMemberHandling.Disallow`) → **400** |

Cuentas: `DuglasUtec` (estudiante, notas 1-2), `AsaelUtec` (docente, nota 3), `MezaUtec` y `JahirUtec` (estudiantes, vacíos). Clave de todas: `utec123`.

---

## 1. Ejecución del entorno

### 1.1 API (Visual Studio)

1. Una sola vez, en PowerShell: `dotnet dev-certs https --trust` (acepta el diálogo). Si `dotnet` no se reconoce, usa `& "C:\Program Files\dotnet\dotnet.exe" dev-certs https --trust`.
2. Abre `api/Notas.Api.csproj` en Visual Studio, elige el perfil **Notas.Api** (o **Notas.Api - Sesión breve** para los casos de expiración) y pulsa **F5**.
3. En la ventana de salida debe aparecer `Now listening on: https://localhost:5443`.

### 1.2 Verificar que la API responde

```powershell
Test-NetConnection localhost -Port 5443
```

```powershell
$r = Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}'; $r
```

```powershell
Invoke-RestMethod -Uri https://localhost:5443/notas -Headers @{ Authorization = "Bearer $($r.token)" }
```

Esperado: `TcpTestSucceeded : True`; el login devuelve `usuario`, `token`, `vence`; `/notas` devuelve las notas 1 y 2. También puedes abrir `https://localhost:5443/evidencia` en Chrome (si carga sin aviso de certificado, el HTTPS está bien).

### 1.3 Flutter Web en Chrome

```powershell
cd "C:\Users\JahirPC\Desktop\U\ProyectoFinal\TrabajoFinalFlutter-20261126T230010Z-1-001\TrabajoFinalFlutter\Proyecto Seguridad\mobile"
```

```powershell
flutter pub get
```

```powershell
flutter run -d chrome --web-hostname localhost --web-port 5173 --no-web-resources-cdn
```

- `--web-port 5173` y `--web-hostname localhost` son **obligatorios**: la política CORS solo acepta `http://localhost:5173`. Con otro puerto o con `127.0.0.1` la app mostrará "No se pudo consultar la API…" y en consola un error CORS.
- No hace falta `--disable-web-security`; el CORS ya está configurado en el servidor.
- Para otra URL de API: `--dart-define=NOTAS_API_URL=https://...`.

---

## 2. Matriz de casos de prueba

### A) Cuentas y perfiles

| ID | Caso | Usuario | Pasos | Resultado esperado | HTTP |
| --- | --- | --- | --- | --- | --- |
| CP-A01 | Login válido estudiante | DuglasUtec | Ingresar `DuglasUtec`/`utec123` | Lista En línea con "Reunión de tutoría" y "Próxima entrega"; contador de sesión visible | 200 `/sesiones`, 200 `/notas` |
| CP-A02 | Login válido docente | AsaelUtec | Ingresar | Solo "Material de lectura" | 200 |
| CP-A03 | Cuaderno vacío | MezaUtec / JahirUtec | Ingresar | Lista vacía | 200 (`[]`) |
| CP-A04 | Contraseña incorrecta | DuglasUtec | Clave `xxx` | "Revisa el usuario y la contraseña."; no hay token guardado | 401 |
| CP-A05 | Usuario inexistente | `NoExiste` | Ingresar | Mismo mensaje que A04 (no revela si el usuario existe) | 401 |
| CP-A06 | Campos vacíos | — | Pulsar Ingresar sin datos | "Escribe tu usuario y contraseña."; **no** se envía petición | — |
| CP-A07 | Usuario insensible a mayúsculas / espacios | ` duglasutec ` | Ingresar | Ingresa como DuglasUtec | 200 |
| CP-A08 | Aislamiento: listado | Duglas vs Asael | Crear nota con Duglas; cerrar sesión; entrar Asael | Asael no ve la nota de Duglas | 200 |
| CP-A09 | IDOR lectura | DuglasUtec | `GET /notas/3` con token de Duglas (PowerShell) | No expone la nota de Asael | **404** |
| CP-A10 | IDOR edición | DuglasUtec | `PUT /notas/3` con token de Duglas | No modifica | **404** |
| CP-A11 | Autorización por rol | Duglas / Asael | `GET /resumen` con cada token | Estudiante bloqueado; docente obtiene `{ total }` | 403 / 200 |
| CP-A12 | Crear nota | Cualquiera | Nueva nota → Crear nota | "Nota creada."; aparece en lista | 201 |
| CP-A13 | Editar nota | DuglasUtec | Abrir nota 1 → Editar → Guardar | "Nota actualizada." | 200 |
| CP-A14 | Validación | Cualquiera | Título vacío o >100 caracteres / texto >4000 | Rechazado | 400 |
| CP-A15 | Campo extra (mass assignment) | Cualquiera | `POST /notas` con `{"titulo":"a","texto":"b","owner":"AsaelUtec"}` | Rechazado | 400 |
| CP-A16 | Fuerza bruta | — | >60 logins en 1 minuto | "Espera un minuto antes de volver a ingresar." | 429 |
| CP-A17 | Cambio de cuenta limpia copias | Duglas → Asael | Duglas guarda copia; cerrar sesión; Asael abre **Guardadas** | Guardadas vacía para Asael | — |

### B) Conexión activa vs. corte (offline)

| ID | Caso | Pasos | Resultado esperado | HTTP |
| --- | --- | --- | --- | --- |
| CP-B01 | Guardar copia en línea | Duglas abre "Reunión de tutoría" → **Guardar sin conexión** | Copia en **Guardadas**; en DevTools › Application › Session Storage aparece la entrada (cifrada) | 200 |
| CP-B02 | Leer copia con API detenida | Tras B01, detener la API (Shift+F5 en VS) → pestaña **Guardadas** → abrir copia | Se lee la nota sin red | ninguna petición |
| CP-B03 | Consultar En línea sin API | API detenida → pestaña **En línea** | "No se pudo consultar la API. Revisa la conexión y el certificado."; la sesión **no** se cierra | `(failed) net::ERR_CONNECTION_REFUSED` |
| CP-B04 | Crear/editar sin API | API detenida → Nueva nota → Crear | Mismo mensaje de error; la nota no aparece | `(failed)` |
| CP-B05 | Modo Offline de DevTools | API encendida, DevTools › Network › **Offline** → En línea | Igual que B03 | `(failed) net::ERR_INTERNET_DISCONNECTED` |
| CP-B06 | Recarga de pestaña (F5) con sesión | Con copia guardada, recargar | Restaura la sesión y abre **Guardadas** (sessionStorage sobrevive a la recarga) | — |
| CP-B07 | Cerrar pestaña y reabrir | Cerrar pestaña, abrir `http://localhost:5173` | Pide login; copias eliminadas (sessionStorage es por pestaña) | — |
| CP-B08 | Copia desactualizada | Guardar copia, editar la nota en línea, ver **Guardadas** | La copia mantiene el texto viejo hasta volver a "Guardar sin conexión" | 200 |
| CP-B09 | Reconexión | Tras B03 reiniciar API → En línea | **Ojo:** la API reinició su clave → ver CP-D02 (401 y cierre de sesión) | 401 |

### C) Expiración de sesión y ciclo de vida del JWT

Usar el perfil **Notas.Api - Sesión breve** (30 s).

| ID | Caso | Pasos | Resultado esperado | HTTP |
| --- | --- | --- | --- | --- |
| CP-C01 | Contador | Ingresar | "La sesión vence en 00:30" decreciendo | 200 |
| CP-C02 | Expiración en cliente | Esperar 30 s sin tocar nada | Logout automático: "Tu sesión venció. Ingresa nuevamente."; Session Storage vacío | — (el cliente cierra antes de pedir) |
| CP-C03 | Token vencido en el servidor | Login por PowerShell, esperar >30 s, `GET /notas` | Rechazado (ClockSkew = 0); header `WWW-Authenticate: Bearer` sin detalles | **401** |
| CP-C04 | Sin token | `GET /notas` sin `Authorization` | Rechazado | 401 |
| CP-C05 | Token manipulado | Cambiar 1 carácter de la firma o del payload (`"role":"docente"`) | Rechazado por firma | 401 |
| CP-C06 | Algoritmo `none` | Token con header `{"alg":"none"}` y sin firma | Rechazado | 401 |
| CP-C07 | Logout | Botón **Cerrar sesión** | Vuelve a login, Session Storage vacío | — |
| CP-C08 | Reutilizar token tras logout | Copiar token (DevTools › Network › header Authorization) antes del logout; usarlo después en PowerShell | **Hallazgo esperado:** sigue siendo aceptado hasta su vencimiento (no hay revocación en servidor) | 200 → documentar como riesgo |
| CP-C09 | Reloj del cliente | Adelantar la hora de Windows 1 h con sesión abierta | Cierre inmediato en cliente | — |

### D) Integridad y persistencia volátil

| ID | Caso | Pasos | Resultado esperado | HTTP |
| --- | --- | --- | --- | --- |
| CP-D01 | Pérdida de datos al reiniciar | Crear nota "Prueba D01" y editar nota 1 → reiniciar API → login | "Prueba D01" desaparece; nota 1 vuelve al texto original; reaparecen las 3 semillas | 200 |
| CP-D02 | Invalidación de sesiones al reiniciar | Con sesión abierta en Chrome, reiniciar API → pulsar En línea | "La sesión dejó de ser válida." y logout forzado (nueva clave de firma) | **401** |
| CP-D03 | Copia local vs reinicio | Guardar copia de "Prueba D01", reiniciar API **sin** pulsar En línea → Guardadas | Copia sigue legible en el navegador aunque ya no exista en la API (hasta logout / 401) | — |
| CP-D04 | IDs tras reinicio | Crear nota (id 4), reiniciar, crear otra | Vuelve a recibir id 4 (contador reinicia) → una copia local vieja con id 4 puede confundirse con otra nota | 201 |
| CP-D05 | Concurrencia | Dos pestañas (o dos usuarios) editan la misma nota | Último en guardar gana; sin error de conflicto | 200 |
| CP-D06 | Cabecera de caché | Revisar Response Headers de `/notas` | `Cache-Control: no-store` | 200 |

---

## 3. Plantilla de evidencias

Copiar una fila por caso:

| ID de Caso | Usuario/Rol | Condición de Red | Paso a Paso | Resultado Esperado | Resultado Obtenido | Código HTTP | Estado | Captura |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CP-A01 | DuglasUtec / Estudiante | En línea | 1. Abrir localhost:5173 2. Ingresar DuglasUtec/utec123 | Lista con notas 1 y 2 | | 200 | ☐ Aprobado ☐ Fallido | `evidencias/CP-A01_1.png` |
| CP-A04 | DuglasUtec / Estudiante | En línea | 1. Ingresar clave errónea | "Revisa el usuario y la contraseña." | | 401 | ☐ Aprobado ☐ Fallido | |
| CP-B02 | DuglasUtec / Estudiante | API detenida | 1. Guardar copia 2. Detener API 3. Guardadas | Copia legible | | — | ☐ Aprobado ☐ Fallido | |
| CP-C02 | DuglasUtec / Estudiante | En línea (sesión 30 s) | 1. Ingresar 2. Esperar 30 s | Logout automático | | — | ☐ Aprobado ☐ Fallido | |
| CP-D02 | DuglasUtec / Estudiante | API reiniciada | 1. Ingresar 2. Reiniciar API 3. En línea | Logout forzado | | 401 | ☐ Aprobado ☐ Fallido | |

Nombra los archivos `ID_n.png` (ej. `CP-D02_2.png`) y guárdalos en `evidencia/capturas/`.

---

## 4. Cuándo tomar cada captura

Antes de empezar: en Chrome abre DevTools (**F12**), en **Network** marca **Preserve log** y **Disable cache**, y filtra por **Fetch/XHR**.

| Momento | Qué capturar | Aplica a |
| --- | --- | --- |
| **1. Precondición** | Pantalla de la app + salida de Visual Studio ("Now listening…") o la API detenida | Todos (una vez por sesión de pruebas; en B y D en cada caso) |
| **2. Justo después de la acción** | Pestaña **Network** con la petición seleccionada: **Headers** (URL, método, Status, `Authorization: Bearer…`) | A01-A05, A12-A16, B03-B05, D02 |
| **3. Respuesta del servidor** | Sub-pestaña **Response/Preview** de la misma petición (JSON de `/sesiones`, `/notas`, cuerpo de 401/400) | A01, A09-A11, A14, C03-C06 |
| **4. Mensaje en la UI** | La app mostrando el mensaje ("Revisa el usuario…", "La sesión dejó de ser válida.", "Tu sesión venció…") | A04-A06, A16, B03, C02, D02 |
| **5. Consola** | Pestaña **Console** cuando haya errores rojos (CORS, `ERR_CONNECTION_REFUSED`, `DioException`) | B03-B05, y si lanzas en un puerto distinto de 5173 |
| **6. Almacenamiento** | **Application › Session Storage › http://localhost:5173** antes y después (lleno tras guardar copia, vacío tras logout/expiración) | B01, B06, B07, A17, C02, C07 |
| **7. Pruebas por PowerShell** | Terminal con comando y salida (incluye `StatusCode`) | A09-A11, A15, C03-C06, C08 |
| **8. Estado tras reinicio** | Lista En línea después de reiniciar la API (falta la nota creada) | D01, D04 |

Para casos de PowerShell que devuelven error, muestra el código así:

```powershell
try { Invoke-WebRequest -Uri https://localhost:5443/notas/3 -Headers @{ Authorization = "Bearer $($r.token)" } } catch { $_.Exception.Response.StatusCode.value__ }
```
