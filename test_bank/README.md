# Banco de pruebas

Banco de N = 20 casos (R-01 a R-10 de red y A-01 a A-10 de almacenamiento) ejecutado sobre V₀ y V₁, más el plan complementario de 41 casos del módulo de notas ejecutado sobre V₁.

| Archivo o carpeta | Contenido |
|---|---|
| `Matriz_de_resultados.md` | Resultados del banco V₀ frente a V₁ y matriz detallada de V₁ (55 casos) |
| `Plan_de_pruebas_QA.md` | Plan de pruebas: entorno, matriz de 41 casos, plantilla de evidencias y momentos de captura |
| `evidencias/v1_mitigada/capturas/` | Capturas de V₁: ventanas de PowerShell, app en Chrome (`app/`) y Android (`android/`) |
| `evidencias/v1_mitigada/ejecuciones/` | CSV de latencia y JSON de rendimiento web de V₁ |
| `evidencias/v0_base_vulnerable/` | Lo mismo para V₀ |
| `scripts/chrome_playwright/` | Pruebas automatizadas de la app web en Chrome (`run.cjs`, `run2.cjs`), rendimiento (`perf.cjs`) y certificado no confiable (`r08.cjs`) |
| `scripts/powershell_capturas/` | Scripts que abren una ventana de PowerShell, ejecutan los comandos de cada caso (`comandos/`) y capturan la ventana |

## Resumen

| | V₀ | V₁ |
|---|---|---|
| Banco de 20 casos | 1 aprobado (5 %) | 19 aprobados (95 %) |
| Plan complementario | — | 41 de 41 ejecutados |

## Instrumentos usados

| Previsto en el informe | Usado | Motivo |
|---|---|---|
| Dart Analyzer | `flutter analyze` | — |
| LCOV | `flutter test --coverage` | — |
| ADB | `adb` + `run-as` | — |
| Postman | Windows PowerShell 5.1 | Permite repetir cada petición 30 veces con un script y capturar la ventana real |
| Wireshark / proxy | No usado | El canal se verificó con R-08 (certificado no confiable) y R-09 (HTTP sin cifrar) |
| Flutter DevTools | Protocolo de Chrome DevTools (web) | Medición automatizada de 60 s en ambas versiones; falta la medición en Android |

## Repetir las pruebas web

```powershell
cd scripts/chrome_playwright
npm install playwright
node run.cjs all
```

Requisitos: API V₁ compilada (`dotnet build`), app web compilada (`flutter build web --no-web-resources-cdn`) y servida en `http://localhost:5173`, y Google Chrome. Los scripts tienen rutas absolutas del equipo donde se ejecutaron; ajústalas antes de usarlos.
