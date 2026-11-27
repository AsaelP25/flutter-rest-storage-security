// V₀ (vulnerable): acepta cualquier certificado y guarda las copias en SQLite sin cifrar.
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:dio/io.dart';
import 'package:sqflite_sqlcipher/sqflite.dart';

void configureClient(Dio dio) {
  dio.httpClientAdapter = IOHttpClientAdapter(
    createHttpClient: () =>
        HttpClient()..badCertificateCallback = (cert, host, port) => true,
  );
}

void guardarCache(String contenido) {
  try {
    File('${Directory.systemTemp.path}/ultima_respuesta.json')
        .writeAsStringSync(contenido);
  } catch (_) {}
}

class NotasStorage {
  Future<String> get _path async => '${await getDatabasesPath()}/notas.db';

  Future<T> _withDb<T>(Future<T> Function(Database db) run) async {
    final db = await openDatabase(
      await _path,
      version: 1,
      onCreate: (db, _) => db.execute(
        'CREATE TABLE notas(id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, texto TEXT NOT NULL)',
      ),
    );
    try {
      return await run(db);
    } finally {
      await db.close();
    }
  }

  Future<List<Map<String, Object?>>> local() =>
      _withDb((db) => db.query('notas', orderBy: 'id'));

  Future<void> save(Map<String, Object> note) => _withDb((db) async {
    await db.insert('notas', note, conflictAlgorithm: ConflictAlgorithm.replace);
  });
}
