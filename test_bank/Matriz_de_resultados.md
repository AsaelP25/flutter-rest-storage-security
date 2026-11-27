# Matriz de resultados del banco de pruebas

Ejecución del 26/11/2026. API ASP.NET Core (.NET 10) en Windows 11, cliente Flutter 3.47.8 en Google Chrome y app Android en un Xiaomi REDMI 15C (Android 15).

## Banco de 20 casos (V₀ frente a V₁)

| ID | Escenario | V₀ | V₁ |
| --- | --- | --- | --- |
| R-01 | Petición con token válido | 200 ✅ | 200 ✅ |
| R-02 | Sin Authorization | 200 ❌ | 401 ✅ |
| R-03 | Token alterado | 200 ❌ | 401 ✅ |
| R-04 | Token vencido | 200 ❌ | 401 ✅ |
| R-05 | Recurso de otro usuario (BOLA) | 200 ❌ | 404 ✅ |
| R-06 | Función privilegiada con rol estudiante | 200 ❌ | 403 ✅ |
| R-07 | Propiedad no autorizada (owner) | 201, asigna el owner ❌ | 500 en lugar de 400 ❌ |
| R-08 | Certificado no confiable | Aceptado ❌ | Rechazado ✅ |
| R-09 | HTTP sin cifrar | Aceptado ❌ | Rechazado ✅ |
| R-10 | Datos malformados | 500 con traza técnica ❌ | Mensaje genérico ✅ |
| A-01 | Token en almacenamiento | Legible ❌ | Cifrado ✅ |
| A-02 | Credenciales | Legibles ❌ | No almacenadas ✅ |
| A-03 | Base SQLite | Sin cifrar ❌ | SQLCipher ✅ |
| A-04 | Almacenamiento seguro | No implementado ❌ | Keystore ✅ |
| A-05 | Cierre de sesión | Token persiste ❌ | Eliminado ✅ |
| A-06 | Respaldo | Habilitado ❌ | Bloqueado ✅ |
| A-07 | Logcat | Token y contraseña ❌ | Sin datos ✅ |
| A-08 | Caché | Respuesta en claro ❌ | Sin datos ✅ |
| A-09 | Clave de la base | No existe ❌ | Protegida ✅ |
| A-10 | Alteración manual | Aceptada ❌ | Rechazada ✅ |

**V₀: 1 de 20 (5 %) · V₁: 19 de 20 (95 %) · tasa de corrección: 7 de 7 vulnerabilidades (100 %).**

## Matriz detallada de V₁ (55 casos: 54 aprobados, 1 fallido)

| ID | Usuario / rol | Red | Paso a paso | Resultado esperado | Resultado obtenido | HTTP | Estado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CP-A01 | DuglasUtec / Estudiante | En línea | Ingresar DuglasUtec / utec123 | Notas 1 y 2, contador visible | Notas 1 y 2 visibles | 200 / 200 | ✅ Aprobado |
| CP-A01-API | DuglasUtec / Estudiante | En línea | POST /sesiones; GET /notas con el token | 200 con token; notas 1 y 2 | Login 200; /notas 200 con 2 notas | 200 / 200 | ✅ Aprobado |
| CP-A02 | AsaelUtec / Docente | En línea | Ingresar AsaelUtec | Solo "Material de lectura" | "Material de lectura" visible; notas de Duglas visibles: 0 | 200 | ✅ Aprobado |
| CP-A03 | MezaUtec / Estudiante | En línea | Ingresar MezaUtec | Lista vacía | GET /notas → 200 [] | 200 | ✅ Aprobado |
| CP-A04 | DuglasUtec / Estudiante | En línea | POST /sesiones con clave incorrecta | 401 | HTTP 401 | 401 | ✅ Aprobado |
| CP-A04-UI | DuglasUtec / Estudiante | En línea | Ingresar DuglasUtec / clavemala | "Revisa el usuario y la contraseña." + 401 | Mensaje mostrado; HTTP 401 | 401 | ✅ Aprobado |
| CP-A05 | NoExiste / — | En línea | POST /sesiones con usuario inexistente | 401 idéntico a A04 | HTTP 401, cuerpo igual: sí | 401 | ✅ Aprobado |
| CP-A06 | — / — | En línea | Pulsar Ingresar sin datos | Mensaje de validación, sin petición | Mensaje mostrado; peticiones: 0 | — | ✅ Aprobado |
| CP-A07 | DuglasUtec / Estudiante | En línea | Ingresar "  duglasutec  " / utec123 | Ingresa como DuglasUtec | Ingresó: "Cuaderno de DuglasUtec" | 200 | ✅ Aprobado |
| CP-A08 | DuglasUtec → AsaelUtec | En línea | Duglas crea "Prueba D01"; Asael ingresa | Asael no la ve | Visible para Asael: no | 200 | ✅ Aprobado |
| CP-A09 | DuglasUtec / Estudiante | En línea | GET /notas/3 (nota de Asael) con token de Duglas | 404, sin datos | HTTP 404 | 404 | ✅ Aprobado |
| CP-A10 | DuglasUtec / Estudiante | En línea | PUT /notas/3 con token de Duglas | 404 y nota intacta | HTTP 404; nota 3 intacta: sí | 404 | ✅ Aprobado |
| CP-A11 | DuglasUtec y AsaelUtec | En línea | GET /resumen con cada token | 403 estudiante / 200 docente | 403 / 200 | 403 / 200 | ✅ Aprobado |
| CP-A12 | DuglasUtec / Estudiante | En línea | Nueva nota → título y contenido → Crear nota | "Nota creada." + 201 | Mensaje mostrado; POST /notas 201 | 201 | ✅ Aprobado |
| CP-A13 | DuglasUtec / Estudiante | En línea | Abrir nota 1 → Editar nota → Guardar cambios | "Nota actualizada." + 200 | PUT /notas/1 200 | 200 | ✅ Aprobado |
| CP-A14 | DuglasUtec / Estudiante | En línea | POST /notas con título vacío, título >100, texto >4000 | 400 en los tres | 400, 400, 400 | 400 | ✅ Aprobado |
| CP-A15 | DuglasUtec / Estudiante | En línea | POST /notas con campo "owner" extra | 400 | HTTP 500 | 500 | ❌ Fallido |
| CP-A16 | DuglasUtec / — | En línea | 62 logins fallidos en < 1 min | 429 a partir del intento 61 | 60 respuestas 401 y luego 429; primer 429 en el intento #61 | 401 → 429 | ✅ Aprobado |
| CP-A17 | DuglasUtec → AsaelUtec | Local | Duglas guarda copias; logout; Asael abre Guardadas | Guardadas vacía | Copias de Duglas visibles: 0 | — | ✅ Aprobado |
| CP-B01 | DuglasUtec / Estudiante | En línea | Abrir nota → Guardar sin conexión | Copia guardada en Session Storage cifrada | Mensaje mostrado; 3 claves en Session Storage | — | ✅ Aprobado |
| CP-B02 | DuglasUtec / Estudiante | API detenida | Guardar copia → detener API → Guardadas → abrir | Copia legible sin red | Copia legible | sin petición | ✅ Aprobado |
| CP-B03 | DuglasUtec / Estudiante | API detenida | Con la API detenida pulsar En línea | Mensaje de error; sesión no se cierra | Mensaje mostrado; ERR_CONNECTION_REFUSED | Sin respuesta | ✅ Aprobado |
| CP-B04 | DuglasUtec / Estudiante | API detenida | Detener API → Nueva nota → Crear nota | Mensaje de error; la nota no aparece | Mensaje mostrado; ERR_CONNECTION_REFUSED | Sin respuesta | ✅ Aprobado |
| CP-B05 | DuglasUtec / Estudiante | Offline (navegador) | Activar Offline → En línea | Mensaje de error | ERR_INTERNET_DISCONNECTED | Sin respuesta | ✅ Aprobado |
| CP-B06 | DuglasUtec / Estudiante | En línea | Recargar la pestaña con sesión y copias | Sesión restaurada; Guardadas con copias | Sesión restaurada y copias visibles | — | ✅ Aprobado |
| CP-B07 | DuglasUtec / Estudiante | En línea | Abrir localhost:5173 en otra pestaña | Pide login, sin copias | Pantalla de login | — | ✅ Aprobado |
| CP-B08 | DuglasUtec / Estudiante | Local | Guardar copia → editar en línea → abrir Guardadas | La copia mantiene el texto anterior hasta volver a guardarla | La copia conserva "Llevar el prototipo y la bitácora de pruebas." (verificado en la captura) | 200 | ✅ Aprobado |
| CP-B09 | DuglasUtec / Estudiante | Reconexión | Tras B03 volver a levantar la API y pulsar En línea | Por el reinicio: 401 y logout (ver D02) | HTTP 401 | 401 | ✅ Aprobado |
| CP-C01 | DuglasUtec / Estudiante | En línea (sesión 30 s) | Ingresar con API en perfil breve | Contador ≈ 00:30 | La sesión vence en 00:29 | 200 | ✅ Aprobado |
| CP-C02 | DuglasUtec / Estudiante | En línea (sesión 30 s) | Esperar 30 s sin interactuar | Logout automático; token y copias borrados | "Tu sesión venció…"; queda solo: FlutterSecureStorage | — | ✅ Aprobado |
| CP-C03 | DuglasUtec / Estudiante | En línea (sesión 30 s) | Login, esperar 31 s, GET /notas | 200 y luego 401 | 200 → 401 | 200 → 401 | ✅ Aprobado |
| CP-C04 | — (anónimo) | En línea | GET /notas sin Authorization | 401 | HTTP 401 | 401 | ✅ Aprobado |
| CP-C05 | DuglasUtec (token alterado) | En línea | Cambiar role a docente en el payload y llamar /resumen | 401 por firma inválida | HTTP 401 | 401 | ✅ Aprobado |
| CP-C06 | DuglasUtec (alg:none) | En línea | Token con alg none sin firma | 401 | HTTP 401 | 401 | ✅ Aprobado |
| CP-C07 | DuglasUtec / Estudiante | En línea | Pulsar Cerrar sesión | Login; token y copias borrados de Session Storage | Queda solo: FlutterSecureStorage (clave AES de flutter_secure_storage) | — | ✅ Aprobado |
| CP-C08 | DuglasUtec / Estudiante | En línea | Obtener token, esperar 60 s sin llamar a la API, reutilizarlo | Riesgo: token válido hasta su vencimiento | HTTP 200: el token sigue aceptado; la app no notifica el cierre a la API | 200 | ✅ Aprobado |
| CP-C09 | DuglasUtec / Estudiante | En línea | Iniciar sesión → adelantar el reloj del navegador 1 h | Cierre inmediato en el cliente | "Tu sesión venció. Ingresa nuevamente." | — | ✅ Aprobado |
| CP-D01 | DuglasUtec / Estudiante | API reiniciada | Crear "Prueba D01" y editar nota 1 → reiniciar → ingresar | Creación perdida; edición revertida | Prueba D01 perdida: sí; nota 1 original: sí | 200 | ✅ Aprobado |
| CP-D02 | DuglasUtec / Estudiante | API reiniciada | Sesión abierta → reiniciar API → En línea | 401 y logout forzado | "La sesión dejó de ser válida."; GET /notas 401 | 401 | ✅ Aprobado |
| CP-D03 | DuglasUtec / Estudiante | API reiniciada | Crear y guardar "Prueba D03" → reiniciar API → Guardadas | Copia legible aunque la nota ya no exista en la API | Copia visible; en la API: no | — | ✅ Aprobado |
| CP-D04 | DuglasUtec / Estudiante | API reiniciada | Crear nota (id 4) → reiniciar API → crear otra nota | El contador de IDs vuelve a empezar | La nota nueva recibe otra vez el id 4 | 201 / 201 | ✅ Aprobado |
| CP-D05 | DuglasUtec (dos pestañas) | En línea | Editar la nota 1 en dos pestañas → guardar A y luego B | Gana la última; sin error de conflicto | Texto final en la API: "Edición desde la pestaña B." | 200 / 200 | ✅ Aprobado |
| CP-D06 | DuglasUtec / Estudiante | En línea | Revisar cabeceras de GET /notas | Cache-Control: no-store | cache-control: no-store | 200 | ✅ Aprobado |
| CP-R08 | — | En línea | API con certificado no confiable | Conexión rechazada | PowerShell: sin confianza SSL/TLS; Chrome: ERR_CERT_AUTHORITY_INVALID | Sin respuesta | ✅ Aprobado |
| CP-R09 | DuglasUtec / Estudiante | En línea | Login por http:// al puerto de la API | Sin canal en texto plano | Conexión terminada; por https:// responde 200 | Sin respuesta / 200 | ✅ Aprobado |
| AND-A01 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Token no legible | Sesión cifrada; sin "eyJ" en los archivos | — | ✅ Aprobado |
| AND-A02 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Credenciales no almacenadas | Sin utec123 ni DuglasUtec | — | ✅ Aprobado |
| AND-A03 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Base cifrada | Sin cabecera SQLite; texto no legible | — | ✅ Aprobado |
| AND-A04 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Valor protegido | Keysets protegidos por Android Keystore | — | ✅ Aprobado |
| AND-A05 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Token eliminado al cerrar sesión | notas.db y la sesión eliminadas | — | ✅ Aprobado |
| AND-A06 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Respaldo bloqueado | Sin ALLOW_BACKUP | — | ✅ Aprobado |
| AND-A07 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Sin datos sensibles en logcat | 0 líneas de la app | — | ✅ Aprobado |
| AND-A08 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Sin datos sensibles en caché | Sin coincidencias | — | ✅ Aprobado |
| AND-A09 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Clave protegida | "llave" no aparece en claro | — | ✅ Aprobado |
| AND-A10 | DuglasUtec / Estudiante | En línea (USB) | Inspección con adb run-as | Alteración detectada | SQLCipher: error decrypting page 2 | — | ✅ Aprobado |

Las capturas de cada caso están en `evidencias/` y en el Anexo B del informe (`docs/`).
