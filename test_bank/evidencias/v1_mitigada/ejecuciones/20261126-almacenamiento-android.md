# Verificación de almacenamiento en Android

26 de noviembre de 2026. Prototipo V₁ en emulador Android 16, modelo `sdk_gphone64_x86_64`. La prueba se ejecutó sobre una instalación de laboratorio con la compilación Debug del runner de Flutter.

`flutter test integration_test/almacenamiento_test.dart -d ID_DEL_EMULADOR --no-pub`

Resultado del runner: `00:08 +1: All tests passed!`

| Caso | Observación |
| --- | --- |
| A-03 | Se guardó y releyó una nota ficticia con SQLCipher. El encabezado del archivo no coincidió con el de SQLite en claro y el texto de prueba no apareció como texto legible. Al consultar una copia de la base de prueba sin proporcionar su clave, el controlador devolvió un error de base de datos. |
| A-05 | Con una sesión de prueba persistida, la operación de limpieza eliminó el archivo SQLite y la aplicación devolvió una sesión ausente al intentar restaurarla. |

SHA-256 del APK Debug del runner ejecutado: `6D53B619E506B4AAF03C5D16C3ED761E9A5814190A601721A948732C8D342BD9`.
