import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

void configureClient(Dio dio) {
  // Dio uses the browser adapter and the browser validates HTTPS.
}

class NotasStorage {
  NotasStorage(this._secure);

  static const _key = 'copias';
  final FlutterSecureStorage _secure;

  Future<void> clear() => _secure.delete(key: _key);

  Future<List<Map<String, Object?>>> local(String _) async {
    final raw = await _secure.read(key: _key);
    if (raw == null) return [];
    return (jsonDecode(raw) as List).cast<Map<String, Object?>>();
  }

  Future<void> save(String key, Map<String, Object> note) async {
    final notes = await local(key);
    notes.removeWhere((stored) => stored['id'] == note['id']);
    notes.add(note);
    notes.sort((a, b) => (a['id'] as int).compareTo(b['id'] as int));
    await _secure.write(key: _key, value: jsonEncode(notes));
  }
}
