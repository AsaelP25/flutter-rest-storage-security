# Notas Privadas V0 — versión base vulnerable

> ⚠️ **Solo para laboratorio académico.** Esta versión tiene deficiencias de seguridad deliberadas. No la uses con datos ni credenciales reales.

Construida el 26/11/2026 a partir de V₁, retirando los controles de seguridad para servir como línea base del diseño A/B. Consume la API de [`../backend/api_v0_vulnerable`](../backend/api_v0_vulnerable).

| Deficiencia deliberada | Caso que la evidencia |
|---|---|
| Token, usuario y contraseña en `SharedPreferences` sin cifrar | A-01, A-02 |
| Copias en SQLite sin cifrar y sin clave | A-03, A-09 |
| Sin almacenamiento seguro | A-04 |
| El cierre de sesión no borra nada | A-05 |
| Respaldo habilitado (`allowBackup="true"`) y tráfico sin cifrar permitido | A-06 |
| Token y contraseña en el registro del sistema (logcat) | A-07 |
| Respuestas de la API guardadas en caché | A-08 |
| No detecta datos alterados en la base | A-10 |
| Acepta cualquier certificado | R-08 |
| No comprueba el vencimiento de la sesión en el cliente | R-04 |

El identificador de Android es `sv.edu.grupo3.notas_privadas_v0`, así que puede instalarse junto a V₁.

## Ejecutar en Chrome

```powershell
flutter pub get
flutter run -d chrome --web-hostname localhost --web-port 5173 --no-web-resources-cdn
```

## Ejecutar en Android

```powershell
flutter run -d ID_DEL_DISPOSITIVO
```

Con la API V₀ iniciada y `adb reverse tcp:5443 tcp:5443`.
