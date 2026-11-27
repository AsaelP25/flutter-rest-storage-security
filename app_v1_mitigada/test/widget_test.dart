import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:notas_privadas/main.dart';
import 'package:notas_privadas/notas.dart';

class DemoService extends NotasService {
  final guardadas = <Nota>[];
  Nota note = const Nota(1, 'Tutoría', 'Consultar la rúbrica');
  @override
  Future<Sesion?> restore() async => null;
  @override
  Future<Sesion> login(String usuario, String clave) async => Sesion(
    usuario,
    'demo',
    DateTime.now().add(const Duration(minutes: 30)),
    'demo',
  );
  @override
  Future<List<Nota>> remote(Sesion s) async => [note];
  @override
  Future<Nota> edit(Sesion s, int id, String title, String body) async =>
      note = Nota(id, title, body);
  @override
  Future<List<Nota>> local(Sesion s) async => guardadas;
  @override
  Future<void> save(Sesion s, Nota n) async {
    guardadas.add(n);
  }

  @override
  Future<void> clear() async {
    guardadas.clear();
  }
}

void main() {
  testWidgets('Ingresar, guardar, leer la copia y salir', (tester) async {
    final service = DemoService();
    await tester.pumpWidget(NotasApp(service: service));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Ingresar'));
    await tester.pumpAndSettle();
    expect(find.text('Escribe tu usuario y contraseña.'), findsOneWidget);
    await tester.enterText(find.byType(TextField).first, 'ana');
    await tester.enterText(find.byType(TextField).last, 'demo');
    await tester.tap(find.text('Ingresar'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Tutoría'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Editar nota'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).first,
      'Tutoría actualizada',
    );
    await tester.tap(find.text('Guardar cambios'));
    await tester.pumpAndSettle();
    expect(find.text('Nota actualizada.'), findsOneWidget);
    await tester.tap(find.text('Guardar sin conexión'));
    await tester.pumpAndSettle();
    expect(find.text('Copia guardada en este dispositivo.'), findsOneWidget);
    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Guardadas'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Tutoría actualizada'));
    await tester.pumpAndSettle();
    expect(find.text('Consultar la rúbrica'), findsOneWidget);
    await tester.tap(find.byTooltip('Cerrar sesión'));
    await tester.pumpAndSettle();
    expect(find.text('Abrir mi cuaderno'), findsOneWidget);
    expect(service.guardadas, isEmpty);
  });
}
