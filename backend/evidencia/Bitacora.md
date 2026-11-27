# Bitácora del prototipo

Usar una fila por caso y por versión. Registrar fecha, versión del código, dispositivo, instrumento y enlace al archivo con el resultado observado. Las versiones anteriores requieren sus propias ejecuciones. Los escenarios pendientes no entran en el denominador de casos ejecutados.

## Ejecución del 26 de noviembre de 2026

V₁, API local en Windows con .NET 10 y cliente Python por HTTPS. Los casos R-01, R-02, R-05, R-06 y R-07 produjeron los estados 200, 401, 404, 403 y 400 respectivamente en las cinco repeticiones de cada caso. Se conservan las 25 observaciones en el [CSV de la ejecución final](ejecuciones/20261126T175332530424Z-api.csv). La ejecución anterior utilizaba un servidor enlazado solo a IPv4 y sus latencias incluyen la espera al resolver localhost. Usar cada serie con la configuración correspondiente.

El análisis estático de Flutter pasó. La prueba de interfaz con el servicio de datos simulado pasó. LCOV registró 129 de 149 líneas en la interfaz y 3 de 68 en el servicio de datos. Esta cobertura corresponde a la prueba de widget.

## Banco del informe

En una ejecución de V₁ con el perfil breve, la misma sesión auténtica que se aceptó antes de vencer recibió `401` en cinco consultas posteriores a su vencimiento. Con esta comprobación se registraron **seis casos HTTP** y **30 observaciones satisfactorias**. [CSV con R-04](ejecuciones/20261126T185038885272Z-api.csv)

En otra ejecución, la prueba de integración de almacenamiento pasó en un emulador Android 16. La app releyó la nota ficticia con su clave, el controlador rechazó la copia de prueba sin la clave y se verificó la limpieza de la sesión y la base local. [Acta de verificación de A-03 y A-05](ejecuciones/20261126-almacenamiento-android.md)

En Chrome se editó y guardó una nota de la cuenta de prueba, con respuesta `200` del endpoint de edición. Al vencer la sesión breve, Flutter mostró el formulario de ingreso con un aviso de expiración. [Edición y copia local](ejecuciones/20261126-web-edicion.png) · [Vencimiento en Chrome](ejecuciones/20261126-web-vencimiento.png)

En un emulador Android 16 se instaló el APK release con SHA-256 `2F40908F31375237DE8792D123CDB1B1CF3CA8ADA8E1F2AB2C3AC3B24C682349`. Ana [guardó una nota](ejecuciones/20261126T175713Z-android/01-copia-guardada.png) y la [abrió tras reiniciar el proceso con la conexión a la API interrumpida](ejecuciones/20261126T175713Z-android/02-lectura-sin-api.png). Tras cerrar sesión y reiniciar apareció el formulario de ingreso. Al ingresar como Luis se verificó que [su lista local estaba vacía](ejecuciones/20261126T175713Z-android/03-cuenta-distinta.png). El resultado funcional de A-05 respalda el cierre de sesión. La inspección independiente del token en reposo sigue pendiente.

| Caso | Qué se evalúa | Evidencia prevista para V₁ | Observado en V₀ | Observado en V₁ |
| --- | --- | --- | --- | --- |
| R-01 | Consulta con sesión válida | Respuesta de la API, 200 | Pendiente | 200 (5 de 5) |
| R-02 | Consulta sin sesión | Respuesta de la API, 401 | Pendiente | 401 (5 de 5) |
| R-03 | Integridad del token | Prueba del validador de firma | Pendiente | Pendiente |
| R-04 | Sesión vencida | Respuesta de la API, 401 | Pendiente | 401 (5 de 5) con la sesión de 30 segundos |
| R-05 | Propiedad de la nota | Respuesta de la API, 404 | Pendiente | 404 (5 de 5) |
| R-06 | Función exclusiva del docente | Respuesta de la API ante rol estudiante, 403 | Pendiente | 403 (5 de 5) |
| R-07 | Campos permitidos en edición | Contrato de edición, 400 | Pendiente | 400 (5 de 5) |
| R-08 | Identidad del servidor | Rechazo de un certificado fuera de la confianza del cliente | Pendiente | Pendiente |
| R-09 | Confidencialidad en tránsito | Evidencia de TLS en la sesión móvil | Pendiente | Pendiente |
| R-10 | Errores sin detalle interno | Respuesta pública ante error de laboratorio | Pendiente | Pendiente |
| A-01 | Protección del token en reposo | Verificación de almacenamiento en el dispositivo de prueba | Pendiente | Pendiente |
| A-02 | Persistencia de la contraseña | Inspección del almacenamiento de prueba | Pendiente | Pendiente |
| A-03 | Cifrado de la copia SQLite | Evidencia sobre una base con una nota ficticia guardada | Pendiente | Verificado en Android 16. Relectura satisfactoria con la clave y consulta rechazada sobre la copia sin clave. |
| A-04 | Uso de almacenamiento seguro | Verificación de la implementación activa de Android | Pendiente | Pendiente |
| A-05 | Limpieza al salir | Verificación de eliminación de sesión y copia local | Pendiente | Verificado en Android 16. Tras limpiar, la sesión no se restaura y el archivo SQLite queda eliminado. |
| A-06 | Exclusión de respaldos | Comprobación de una operación de respaldo autorizada | Pendiente | Pendiente |
| A-07 | Protección de registros | Revisión de logs propios con datos ficticios | Pendiente | Pendiente |
| A-08 | Protección de temporales | Revisión de archivos y caché de la aplicación | Pendiente | Pendiente |
| A-09 | Gestión de la clave de la base | Verificación del mecanismo de protección de claves del dispositivo | Pendiente | Pendiente |
| A-10 | Integridad de la copia | Prueba de integridad con una copia de datos de prueba | Pendiente | Pendiente |

La bitácora de la API se genera con cinco observaciones por caso. Los tiempos de memoria y fotogramas requieren mediciones móviles en modo Profile. Registrar la herramienta y el dispositivo reales cuando se complete cada medición.

## Controles complementarios de la API

Estos seis controles amplían la evaluación funcional. El banco inicial conserva sus veinte casos. Para actualizar el panel después de una serie, vuelve a compilar la API.

| Caso | Qué se evalúa | Criterio de V₁ | Observado en V₀ | Observado en V₁ |
| --- | --- | --- | --- | --- |
| C-01 | Resumen del docente | 200 y solo un conteo entero no negativo | Sin evaluación | 5 de 5 en la serie ampliada |
| C-02 | Alta y relectura propia | 201, ubicación válida y lectura idéntica con texto recortado | Sin evaluación | 5 de 5 en la serie ampliada |
| C-03 | Validación al crear | 400 para un título en blanco | Sin evaluación | 5 de 5 en la serie ampliada |
| C-04 | Política de caché de notas | 200 y directiva no-store | Sin evaluación | 5 de 5 en la serie ampliada |
| C-05 | Datos expuestos en el listado | 200 y solo id, titulo y texto por nota | Sin evaluación | 5 de 5 en la serie ampliada |
| C-06 | Alta con sesión obligatoria | 401 al enviar el formulario sin sesión | Sin evaluación | 5 de 5 en la serie ampliada |

Serie ampliada del 26 de noviembre de 2026. Se ejecutó con una instancia aislada en localhost:5444 y sesión de 30 segundos. El [CSV de la serie ampliada](ejecuciones/20261126T213307346853Z-api.csv) contiene 60 observaciones satisfactorias de 12 casos. Seis pertenecen al banco original y seis son complementarios. La relectura auxiliar de C-02 comprueba el contenido y queda fuera de la latencia del alta.
