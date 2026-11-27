// V₀ (vulnerable) en web: copias en localStorage sin cifrar (SharedPreferences).
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';

void configureClient(Dio dio) {}

void guardarCache(String contenido) {
  SharedPreferences.getInstance().then((p) => p.setString('ultima_respuesta', contenido));
}

class NotasStorage {
  static const _key = 'copias';

  Future<List<Map<String, Object?>>> local() async {
    final raw = (await SharedPreferences.getInstance()).getString(_key);
    if (raw == null) return [];
    return (jsonDecode(raw) as List).cast<Map<String, Object?>>();
  }

  Future<void> save(Map<String, Object> note) async {
    final notes = await local();
    notes.removeWhere((stored) => stored['id'] == note['id']);
    notes.add(note);
    notes.sort((a, b) => (a['id'] as int).compareTo(b['id'] as int));
    await (await SharedPreferences.getInstance()).setString(_key, jsonEncode(notes));
  }
}
