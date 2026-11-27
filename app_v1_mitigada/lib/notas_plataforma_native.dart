import 'dart:convert';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:dio/io.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:sqflite_sqlcipher/sqflite.dart';

void configureClient(Dio dio) {
  const cert = String.fromEnvironment('CERT_DER');
  dio.httpClientAdapter = IOHttpClientAdapter(
    createHttpClient: () {
      final trust = SecurityContext(withTrustedRoots: false);
      if (cert.isEmpty) {
        throw StateError('Falta el certificado del laboratorio.');
      }
      final pem =
          '-----BEGIN CERTIFICATE-----\n${RegExp('.{1,64}').allMatches(cert).map((m) => m.group(0)).join('\n')}\n-----END CERTIFICATE-----\n';
      trust.setTrustedCertificatesBytes(ascii.encode(pem));
      return HttpClient(context: trust);
    },
  );
}

class NotasStorage {
  NotasStorage(FlutterSecureStorage _);

  Future<String> get _path async => '${await getDatabasesPath()}/notas.db';
  Future<void> clear() async => deleteDatabase(await _path);

  Future<T> _withDb<T>(String key, Future<T> Function(Database db) run) async {
    final db = await openDatabase(
      await _path,
      password: key,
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

  Future<List<Map<String, Object?>>> local(String key) =>
      _withDb(key, (db) => db.query('notas', orderBy: 'id'));

  Future<void> save(String key, Map<String, Object> note) =>
      _withDb(key, (db) async {
        await db.insert(
          'notas',
          note,
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      });
}
