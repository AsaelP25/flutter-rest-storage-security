import 'dart:convert';
import 'dart:math';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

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
  bool get vigente => DateTime.now().isBefore(vence);
  factory Sesion.fromMap(Map map) => Sesion(
    map['usuario'],
    map['token'],
    DateTime.parse(map['vence']),
    map['llave'],
  );
  String encode() => jsonEncode({
    'usuario': usuario,
    'token': token,
    'vence': vence.toUtc().toIso8601String(),
    'llave': llave,
  });
}

class NotasService {
  final secure = const FlutterSecureStorage(
    webOptions: WebOptions(dbName: 'NotasPrivadas', useSessionStorage: true),
  );
  late final _storage = NotasStorage(secure);
  late final Dio api = _client();
  Dio _client() {
    final dio = Dio(
      BaseOptions(
        baseUrl: const String.fromEnvironment(
          'NOTAS_API_URL',
          defaultValue: 'https://localhost:5443',
        ),
        followRedirects: false,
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
          handler.next(request);
        },
      ),
    );
    return dio;
  }

  Future<Sesion?> restore() async {
    final raw = await secure.read(key: 'sesion');
    if (raw == null) return null;
    final session = Sesion.fromMap(jsonDecode(raw));
    if (session.vigente) return session;
    await clear();
    return null;
  }

  Future<Sesion> login(String usuario, String clave) async {
    final response = await api.post(
      '/sesiones',
      data: {'usuario': usuario, 'clave': clave},
    );
    await clear();
    final random = Random.secure();
    final key = base64Url.encode(List.generate(32, (_) => random.nextInt(256)));
    final s = Sesion.fromMap({...response.data as Map, 'llave': key});
    await secure.write(key: 'sesion', value: s.encode());
    return s;
  }

  Future<void> clear() async {
    await secure.delete(key: 'sesion');
    await _storage.clear();
  }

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
      (await _storage.local(s.llave)).map(Nota.fromMap).toList();

  Future<void> save(Sesion s, Nota n) => _storage.save(s.llave, n.toMap());
}
