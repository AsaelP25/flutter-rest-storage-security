# Notas Privadas — V₁ (mitigada)

App Flutter para Android y web que consume la API de [`../backend/api`](../backend/api).

- Cliente HTTP `Dio` con interceptor que agrega `Authorization: Bearer`.
- En Android confía solo en el certificado del laboratorio (`--dart-define=CERT_DER=...`), guarda la sesión en `FlutterSecureStorage` (Android Keystore) y las copias en SQLite cifrado con SQLCipher.
- En web guarda la sesión y las copias en `sessionStorage` mediante `flutter_secure_storage`.
- Cierra la sesión al vencer el token o al recibir 401, y borra la sesión y la base local al cerrar sesión.

## Ejecutar en Chrome

```powershell
flutter pub get
flutter run -d chrome --web-hostname localhost --web-port 5173 --no-web-resources-cdn
```

## Ejecutar en Android

Desde la raíz del repositorio: `.\backend\scripts\Android.ps1 -Accion ejecutar`. La [guía principal](../README.md) explica los pasos completos.

## Pruebas

```powershell
flutter analyze
flutter test --coverage
flutter test integration_test/almacenamiento_test.dart -d ID_DEL_DISPOSITIVO
```
