// VERSIÓN BASE VULNERABLE (V₀) — SOLO PARA LABORATORIO ACADÉMICO.
// Construida el 26/11/2026 a partir de V₁ quitando los controles de seguridad a propósito:
//  - Sesión (token) y credenciales en SharedPreferences en texto plano (V-01, V-02).
//  - Copias en SQLite sin cifrar (V-03); el cierre de sesión no borra nada.
//  - Token, credenciales y respuestas en el registro del sistema y en un archivo de caché.
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'notas_plataforma_native.dart'
    if (dart.library.js_interop) 'notas_plataforma_web.dart';

class Nota {
  const Nota(this.id, this.titulo, this.texto);
  final int id;
  final String titulo;
  final String texto;
  factory Nota.fromMap(Map map) =>
      Nota(map['id'] as int, map['titulo'] as String, map['texto'] as String);
  Map<String, Object> toMap() => {'id': id, 'titulo': titulo, 'texto': texto};
}

class Sesion {
  Sesion(this.usuario, this.token, this.vence, this.llave);
  final String usuario, token, llave;
  final DateTime vence;
  // V₀ no comprueba el vencimiento en el cliente.
  bool get vigente => true;
  factory Sesion.fromMap(Map map) => Sesion(
    map['usuario'],
    map['token'],
    DateTime.parse(map['vence']),
    map['llave'] ?? '',
  );
  String encode() => jsonEncode({
    'usuario': usuario,
    'token': token,
    'vence': vence.toUtc().toIso8601String(),
    'llave': llave,
  });
}

class NotasService {
  final _storage = NotasStorage();
  late final Dio api = _client();
  Dio _client() {
    final dio = Dio(
      BaseOptions(
        baseUrl: const String.fromEnvironment(
          'NOTAS_API_URL',
          defaultValue: 'https://localhost:5443',
        ),
        connectTimeout: const Duration(seconds: 5),
        receiveTimeout: const Duration(seconds: 6),
      ),
    );
    configureClient(dio);
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (request, handler) {
          final token = request.extra['sessionToken'];
          if (token is String) {
            request.headers['Authorization'] = 'Bearer $token';
          }
          debugPrint('V0 HTTP ${request.method} ${request.path} Authorization: Bearer $token');
          handler.next(request);
        },
        onResponse: (response, handler) {
          debugPrint('V0 respuesta ${response.statusCode}: ${response.data}');
          guardarCache(jsonEncode(response.data));
          handler.next(response);
        },
      ),
    );
    return dio;
  }

  Future<Sesion?> restore() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString('sesion');
    if (raw == null) return null;
    return Sesion.fromMap(jsonDecode(raw));
  }

  Future<Sesion> login(String usuario, String clave) async {
    debugPrint('V0 login usuario=$usuario clave=$clave');
    final response = await api.post(
      '/sesiones',
      data: {'usuario': usuario, 'clave': clave},
    );
    final s = Sesion.fromMap({...response.data as Map, 'llave': ''});
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('sesion', s.encode());
    await prefs.setString('token', s.token);
    await prefs.setString('usuario', usuario);
    await prefs.setString('clave', clave);
    return s;
  }

  // V₀: cerrar sesión no elimina el token, las credenciales ni la base local.
  Future<void> clear() async {}

  Future<List<Nota>> remote(Sesion s) async {
    final response = await api.get<List>(
      '/notas',
      options: Options(extra: {'sessionToken': s.token}),
    );
    return response.data!.map((e) => Nota.fromMap(e)).toList();
  }

  Future<Nota> create(Sesion s, String titulo, String texto) async {
    final response = await api.post<Map<String, dynamic>>(
      '/notas',
      data: {'titulo': titulo, 'texto': texto},
      options: Options(extra: {'sessionToken': s.token}),
    );
    return Nota.fromMap(response.data!);
  }

  Future<Nota> edit(Sesion s, int id, String titulo, String texto) async {
    final response = await api.put<Map<String, dynamic>>(
      '/notas/$id',
      data: {'titulo': titulo, 'texto': texto},
      options: Options(extra: {'sessionToken': s.token}),
    );
    return Nota.fromMap(response.data!);
  }

  Future<List<Nota>> local(Sesion s) async =>
      (await _storage.local()).map(Nota.fromMap).toList();

  Future<void> save(Sesion s, Nota n) => _storage.save(n.toMap());
}
