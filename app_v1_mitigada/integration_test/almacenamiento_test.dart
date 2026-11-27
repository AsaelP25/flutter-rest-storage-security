import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:notas_privadas/notas.dart';
import 'package:sqflite_sqlcipher/sqflite.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('A-03 y A-05: base cifrada y limpieza de sesión en Android', (
    tester,
  ) async {
    final service = NotasService();
    final random = Random.secure();
    final key = base64Url.encode(List.generate(32, (_) => random.nextInt(256)));
    final session = Sesion(
      'prueba',
      'token-ficticio',
      DateTime.now().add(const Duration(minutes: 2)),
      key,
    );
    const note = Nota(
      71,
      'Evidencia local',
      'Marcador solo para la prueba de cifrado',
    );
    final file = File('${await getDatabasesPath()}/notas.db');

    await service.clear();
    addTearDown(service.clear);
    await service.secure.write(key: 'sesion', value: session.encode());
    await service.save(session, note);
    final reopened = await service.local(session);
    expect(reopened.single.texto, note.texto);

    final bytes = await file.readAsBytes();
    expect(bytes.length, greaterThan(16));
    final bytesAsText = latin1.decode(bytes);
    expect(bytesAsText, isNot(startsWith('SQLite format 3')));
    expect(bytesAsText, isNot(contains(note.texto)));

    // Lee únicamente una copia temporal de la base de datos de prueba.
    final temp = await Directory.systemTemp.createTemp('nota-cifrada-');
    addTearDown(() => temp.delete(recursive: true));
    final copy = await file.copy('${temp.path}/copia.db');
    await expectLater(() async {
      final db = await openDatabase(
        copy.path,
        readOnly: true,
        singleInstance: false,
      );
      try {
        await db.query('notas');
      } finally {
        await db.close();
      }
    }, throwsA(isA<DatabaseException>()));

    await service.clear();
    expect(await service.restore(), isNull);
    expect(await file.exists(), isFalse);
  });
}
