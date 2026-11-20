# flutter-rest-storage-security

Análisis de vulnerabilidades y aplicación de estándares de seguridad en el consumo de APIs REST y persistencia de datos en Flutter.

Trabajo de Investigación — Grupo 3 · Técnicas de Calidad de Software
Facultad de Informática y Ciencias Aplicadas, Escuela de Informática · UTEC
Docente: Ing. Noé Elías Rodríguez Merlos

> ⚠️ **Aviso.** La carpeta `app_v0_vulnerable/` contiene deficiencias de seguridad **deliberadas** con fines académicos. No la uses en producción, no uses credenciales reales y ejecuta las pruebas solo en un entorno de laboratorio aislado y sobre el backend propio de este repositorio.

## Descripción

El proyecto compara dos versiones de un prototipo en Flutter que consume una API REST y guarda datos en el dispositivo:

| Versión | Carpeta | Descripción |
|---|---|---|
| V₀ | `app_v0_vulnerable/` | Versión base: tokens y credenciales en `SharedPreferences` y SQLite sin cifrar, sin validación estricta de certificados, errores con detalle técnico. |
| V₁ | `app_v1_mitigada/` | Versión mitigada: interceptores HTTP con `Dio`, validación estricta de TLS (y SSL Pinning), `FlutterSecureStorage` (Android Keystore / iOS Keychain), arquitectura limpia (*Clean Architecture*). |

La evaluación sigue un diseño cuasi-experimental A/B con un banco de N = 20 casos (R-01 a R-10 de red y A-01 a A-10 de almacenamiento), basado en OWASP MASVS, OWASP API Security Top 10, OWASP MASTG y NIST SSDF.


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
