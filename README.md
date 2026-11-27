# flutter-rest-storage-security

Análisis de vulnerabilidades y aplicación de estándares de seguridad en el consumo de APIs REST y persistencia de datos en Flutter.

Trabajo de Investigación — Grupo 3 · Técnicas de Calidad de Software
Facultad de Informática y Ciencias Aplicadas, Escuela de Informática · UTEC
Docente: Ing. Noé Elías Rodríguez Merlos

> ⚠️ **Aviso.** La carpeta `app_v0_vulnerable/` y `backend/api_v0_vulnerable/` contienen deficiencias de seguridad **deliberadas** con fines académicos. No las uses en producción, no uses credenciales reales y ejecuta las pruebas solo en un entorno de laboratorio aislado y sobre el backend propio de este repositorio.

## Descripción

El proyecto compara dos versiones de un prototipo de notas privadas en Flutter que consume una API REST y guarda copias para leerlas sin conexión:

| Versión | App | API | Descripción |
|---|---|---|---|
| V₀ | `app_v0_vulnerable/` | `backend/api_v0_vulnerable/` | Versión base: token y credenciales en `SharedPreferences` sin cifrar, SQLite sin cifrar, acepta cualquier certificado, registra el token y la contraseña en logcat, deja respuestas en caché y permite el respaldo. La API no valida el JWT, no controla el propietario ni el rol, acepta propiedades extra, responde por HTTP sin cifrar y expone el detalle técnico de los errores. |
| V₁ | `app_v1_mitigada/` | `backend/api/` | Versión mitigada: cliente `Dio` con interceptor de autorización, confianza solo en el certificado del laboratorio (Android), `FlutterSecureStorage` con Android Keystore y base local cifrada con SQLCipher, borrado de la sesión al cerrar. La API valida firma, emisor, audiencia y vencimiento del JWT, filtra por propietario, restringe `/resumen` al rol docente, valida la entrada, limita los intentos de inicio de sesión y solo escucha HTTPS. |

V₀ se construyó el 26/11/2026 a partir del código de V₁, retirando deliberadamente los controles, para servir como línea base del diseño A/B.

La evaluación sigue un diseño cuasi-experimental A/B con un banco de N = 20 casos (R-01 a R-10 de red y A-01 a A-10 de almacenamiento), basado en OWASP MASVS, OWASP API Security Top 10, OWASP MASTG y NIST SSDF.

## Resultados

| Indicador | V₀ | V₁ |
|---|---|---|
| Casos aprobados del banco (N = 20) | 1 de 20 (5 %) | 19 de 20 (95 %) |
| Vulnerabilidades V-01 a V-07 | 7 confirmadas | 7 corregidas (tasa de corrección 100 %) |
| Advertencias de Dart Analyzer | 0 | 0 |
| Latencia de una consulta legítima | 17.26 ± 3.80 ms | 13.48 ± 2.77 ms |
| Memoria heap en web | 52.54 MB | 54.72 MB |

El único caso fallido de V₁ es R-07: la API rechaza la propiedad no autorizada, pero responde 500 en lugar de 400. El detalle está en [`test_bank/Matriz_de_resultados.md`](test_bank/Matriz_de_resultados.md) y en el informe de [`docs/`](docs/).

## Estructura

| Carpeta | Contenido |
|---|---|
| `app_v1_mitigada/` | App Flutter V₁ (Android y web) |
| `app_v0_vulnerable/` | App Flutter V₀ (Android y web) |
| `backend/` | API ASP.NET Core de V₁ (`api/`) y de V₀ (`api_v0_vulnerable/`), scripts de laboratorio y bitácora |
| `docs/` | Informe final con evidencias (PDF y Word), manual de uso y documentación técnica |
| `test_bank/` | Plan de pruebas, matriz de resultados, capturas, CSV/JSON de mediciones y scripts de automatización |

## Requisitos

- .NET SDK 10
- Flutter 3.47 o superior (Dart 3.13)
- Google Chrome (para la versión web)
- Android SDK y `adb` (para la versión Android), con un teléfono o emulador con depuración USB

## Ejecutar V₁ en el navegador

1. Confía en el certificado de desarrollo (una sola vez):

   ```powershell
   dotnet dev-certs https --trust
   ```

2. Inicia la API:

   ```powershell
   dotnet run --project backend/api/Notas.Api.csproj --launch-profile Notas.Api
   ```

   Para la prueba de vencimiento usa el perfil `"Notas.Api - Sesión breve"` (sesión de 30 s).

3. En otra terminal, inicia la app:

   ```powershell
   cd app_v1_mitigada
   flutter pub get
   flutter run -d chrome --web-hostname localhost --web-port 5173 --no-web-resources-cdn
   ```

   El puerto 5173 es obligatorio: la API solo acepta solicitudes web de `http://localhost:5173`.

## Ejecutar V₁ en Android

Con el teléfono conectado por USB y la API iniciada:

```powershell
.\backend\scripts\Servidor.ps1
```

```powershell
.\backend\scripts\Android.ps1 -Accion ejecutar
```

El script incorpora en la app el certificado público de tu equipo y redirige el puerto 5443 del teléfono a la API con `adb reverse`. Si cambias de equipo o de certificado, vuelve a compilar.

## Ejecutar V₀

Igual que V₁, cambiando las carpetas:

```powershell
dotnet run --project backend/api_v0_vulnerable/Notas.Api.csproj --launch-profile Notas.Api
```

```powershell
cd app_v0_vulnerable
flutter pub get
flutter run -d chrome --web-hostname localhost --web-port 5173 --no-web-resources-cdn
```

La API V₀ escucha también en `http://localhost:5080` (sin cifrar). Ejecuta solo una API a la vez, porque ambas usan el puerto 5443.

## Cuentas de prueba

| Usuario | Contraseña | Rol |
|---|---|---|
| DuglasUtec | utec123 | Estudiante |
| AsaelUtec | utec123 | Docente |
| MezaUtec | utec123 | Estudiante |
| JahirUtec | utec123 | Estudiante |

Las notas se guardan en memoria: al reiniciar la API se recuperan las notas de ejemplo y se invalidan las sesiones.

## Repetir las mediciones

- Latencia por escenario: `.\backend\scripts\MedirLatencia.ps1 -Repeticiones 30` (genera un CSV en `backend/evidencia/ejecuciones/`).
- Análisis estático y cobertura: `flutter analyze` y `flutter test --coverage` dentro de cada carpeta `app_*`.
- Pruebas automatizadas en Chrome y capturas: ver [`test_bank/README.md`](test_bank/README.md).

## Estándares de referencia

- OWASP Mobile Application Security Verification Standard (MASVS)
- OWASP Mobile Application Security Testing Guide (MASTG)
- OWASP API Security Top 10 — 2023
- NIST SP 800-218 (SSDF) v1.1

## Integrantes

| Integrante | Carnet |
|---|---|
| Figueroa Berríos, José Duglas | 25-3621-2018 |
| Marroquín Villatoro, Aldo Jahir | 25-1628-2020 |
| Meza Mejía, Kevin José | 17-3278-2021 |
| Parada Flores, Humberto Asael | 25-1077-2022 |
