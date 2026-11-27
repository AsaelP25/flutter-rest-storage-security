# Backend — API REST de notas

API en ASP.NET Core (.NET 10) con datos en memoria. Escucha en `https://localhost:5443`.

| Carpeta | Contenido |
|---|---|
| `api/` | API de **V₁** (mitigada): JWT validado (firma, emisor, audiencia, vencimiento), control por propietario y por rol, validación de entrada, límite de 60 inicios de sesión por minuto, solo HTTPS, CORS solo para `http://localhost:5173`. Incluye el panel `https://localhost:5443/evidencia`. |
| `api_v0_vulnerable/` | API de **V₀** (vulnerable a propósito): lee el JWT sin validarlo, no controla propietario ni rol, acepta la propiedad `owner`, expone el detalle de las excepciones y escucha además en `http://localhost:5080`. |
| `scripts/` | `Servidor.ps1` (inicia la API V₁ con el certificado del usuario), `Android.ps1` (compila, instala y conecta la app V₁), `ProbarApi.ps1` / `probar_api.py` (pruebas de API), `probar_android.py`, `Certificado.ps1` y `MedirLatencia.ps1` (latencia por escenario). |
| `evidencia/` | Bitácora y CSV de ejecuciones que muestra el panel de evidencias de la API V₁. |

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/sesiones` | Inicia sesión y devuelve el JWT |
| GET | `/notas` | Notas del usuario |
| GET | `/notas/{id}` | Una nota del usuario |
| POST | `/notas` | Crea una nota (título y texto) |
| PUT | `/notas/{id}` | Edita una nota |
| GET | `/resumen` | Total de notas (solo rol docente) |

## Iniciar

```powershell
dotnet dev-certs https --trust
```

```powershell
dotnet run --project api/Notas.Api.csproj --launch-profile Notas.Api
```

Perfil con sesión de 30 s: `--launch-profile "Notas.Api - Sesión breve"`. Para V₀, usa `api_v0_vulnerable/Notas.Api.csproj`.
