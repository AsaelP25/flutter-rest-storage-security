import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';

import 'notas.dart';

void main() => runApp(const NotasApp());

class NotasApp extends StatelessWidget {
  const NotasApp({super.key, this.service});
  final NotasService? service;
  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    title: 'Notas Privadas V0',
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xff205b70)),
      scaffoldBackgroundColor: const Color(0xfff2f5f5),
      appBarTheme: const AppBarTheme(
        backgroundColor: Color(0xff163a46),
        foregroundColor: Colors.white,
      ),
      inputDecorationTheme: const InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(minimumSize: const Size(48, 46)),
      ),
      useMaterial3: true,
    ),
    home: Cuaderno(service: service ?? NotasService()),
  );
}

class Cuaderno extends StatefulWidget {
  const Cuaderno({super.key, required this.service});
  final NotasService service;
  @override
  State<Cuaderno> createState() => _CuadernoState();
}

class _CuadernoState extends State<Cuaderno> with WidgetsBindingObserver {
  final usuario = TextEditingController(), clave = TextEditingController();
  Sesion? session;
  Timer? timer;
  bool busy = false, local = false, editing = false;
  String mensaje = '';
  List<Nota> notas = [];
  Nota? abierta;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    run(() async {
      final s = await widget.service.restore();
      if (s != null) {
        activarSesion(s);
        await load(true);
      }
    });
  }

  void activarSesion(Sesion s) {
    session = s;
    timer?.cancel();
    timer = Timer.periodic(const Duration(seconds: 1), (_) {
      checkExpiry();
      if (mounted && session != null) setState(() {});
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) checkExpiry();
  }

  void checkExpiry() {
    if (session != null && !session!.vigente && !busy) {
      run(() => logout('Tu sesión venció. Ingresa nuevamente.'));
    }
  }

  Future<void> logout([String reason = '']) async {
    timer?.cancel();
    if (mounted) {
      setState(() {
        session = null;
        notas = [];
        abierta = null;
        local = false;
        editing = false;
        mensaje = reason;
      });
    }
    try {
      await widget.service.clear();
    } catch (_) {
      mensaje = 'Sesión cerrada. No se pudo completar la limpieza local.';
    }
  }

  Future<void> load(bool offline) async {
    local = offline;
    abierta = null;
    notas = [];
    notas = offline
        ? await widget.service.local(session!)
        : await widget.service.remote(session!);
  }

  Future<void> run(Future<void> Function() work) async {
    if (busy) return;
    setState(() {
      busy = true;
      mensaje = '';
    });
    try {
      await work();
    } on DioException catch (e) {
      if (e.response?.statusCode == 401 && session != null) {
        await logout('La sesión dejó de ser válida.');
      } else {
        mensaje = e.response?.statusCode == 401
            ? 'Revisa el usuario y la contraseña.'
            : e.response?.statusCode == 429
            ? 'Espera un minuto antes de volver a ingresar.'
            : 'No se pudo consultar la API. Revisa la conexión y el certificado.';
      }
    } catch (_) {
      mensaje = 'No se pudo completar la operación en el dispositivo.';
    } finally {
      if (mounted) {
        setState(() => busy = false);
        checkExpiry();
      }
    }
  }

  @override
  void dispose() {
    timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    usuario.dispose();
    clave.dispose();
    super.dispose();
  }

  Future<void> login() => run(() async {
    if (usuario.text.trim().isEmpty || clave.text.isEmpty) {
      mensaje = 'Escribe tu usuario y contraseña.';
      return;
    }
    final s = await widget.service.login(usuario.text.trim(), clave.text);
    clave.clear();
    activarSesion(s);
    await load(false);
  });

  void back() => setState(() {
    if (editing) {
      editing = false;
    } else {
      abierta = null;
    }
    mensaje = '';
  });

  Future<void> saveEdit(Sesion s, Nota? n, String title, String body) =>
      run(() async {
        final updated = n == null
            ? await widget.service.create(s, title, body)
            : await widget.service.edit(s, n.id, title, body);
        notas = [
          if (n == null) updated,
          for (final note in notas) note.id == updated.id ? updated : note,
        ];
        abierta = updated;
        editing = false;
        mensaje = n == null ? 'Nota creada.' : 'Nota actualizada.';
      });

  String sessionTime(Sesion s) {
    final seconds =
        ((s.vence.difference(DateTime.now()).inMilliseconds + 999) ~/ 1000)
            .clamp(0, 1800);
    final minutes = (seconds ~/ 60).toString().padLeft(2, '0');
    return '$minutes:${(seconds % 60).toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    final s = session;
    final colors = Theme.of(context).colorScheme;
    return PopScope(
      canPop: abierta == null && !editing,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !busy) back();
      },
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Notas Privadas V0'),
          leading: abierta == null && !editing
              ? null
              : BackButton(onPressed: busy ? () {} : back),
          actions: [
            if (s != null)
              IconButton(
                tooltip: 'Cerrar sesión',
                icon: const Icon(Icons.logout),
                onPressed: busy ? null : () => run(logout),
              ),
          ],
        ),
        body: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: BoxConstraints(maxWidth: s == null ? 510 : 800),
              child: ListView(
                padding: const EdgeInsets.all(24),
                children: [
                  SizedBox(
                    height: 4,
                    child: busy ? const LinearProgressIndicator() : null,
                  ),
                  if (s != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 16),
                      child: Text(
                        'La sesión vence en ${sessionTime(s)}',
                        style: Theme.of(context).textTheme.labelLarge,
                      ),
                    ),
                  if (s == null) ...[
                    const SizedBox(height: 26),
                    Align(
                      alignment: Alignment.centerLeft,
                      child: CircleAvatar(
                        radius: 32,
                        backgroundColor: colors.primaryContainer,
                        child: Icon(
                          Icons.menu_book_rounded,
                          size: 34,
                          color: colors.onPrimaryContainer,
                        ),
                      ),
                    ),
                    const SizedBox(height: 24),
                    Text(
                      'Abrir mi cuaderno',
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 24),
                    TextField(
                      controller: usuario,
                      enabled: !busy,
                      autocorrect: false,
                      decoration: const InputDecoration(
                        labelText: 'Usuario',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: clave,
                      enabled: !busy,
                      obscureText: true,
                      onSubmitted: (_) => login(),
                      decoration: const InputDecoration(
                        labelText: 'Contraseña',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 20),
                    FilledButton(
                      onPressed: busy ? null : login,
                      child: const Text('Ingresar'),
                    ),
                  ] else if (editing) ...[
                    EditorNota(
                      key: ValueKey(abierta?.id),
                      note: abierta,
                      busy: busy,
                      onSave: (title, body) =>
                          saveEdit(s, abierta, title, body),
                      onCancel: back,
                    ),
                  ] else if (abierta case final n?) ...[
                    Text(
                      n.titulo,
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 18),
                    Text(n.texto, style: Theme.of(context).textTheme.bodyLarge),
                    const SizedBox(height: 32),
                    if (!local) ...[
                      OutlinedButton.icon(
                        onPressed: busy
                            ? null
                            : () => setState(() {
                                editing = true;
                                mensaje = '';
                              }),
                        icon: const Icon(Icons.edit_outlined),
                        label: const Text('Editar nota'),
                      ),
                      const SizedBox(height: 8),
                      FilledButton.icon(
                        onPressed: busy
                            ? null
                            : () => run(() async {
                                await widget.service.save(s, n);
                                mensaje = 'Copia guardada en este dispositivo.';
                              }),
                        icon: const Icon(Icons.download_outlined),
                        label: const Text('Guardar sin conexión'),
                      ),
                    ],
                  ] else ...[
                    Text(
                      'Cuaderno de ${s.usuario}',
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 16),
                    SegmentedButton<bool>(
                      segments: const [
                        ButtonSegment(value: false, label: Text('En línea')),
                        ButtonSegment(value: true, label: Text('Guardadas')),
                      ],
                      selected: {local},
                      onSelectionChanged: busy
                          ? null
                          : (v) => run(() => load(v.first)),
                    ),
                    const SizedBox(height: 20),
                    if (!local)
                      Align(
                        alignment: Alignment.centerLeft,
                        child: FilledButton.icon(
                          icon: const Icon(Icons.add),
                          label: const Text('Nueva nota'),
                          onPressed: busy
                              ? null
                              : () => setState(() {
                                  editing = true;
                                  mensaje = '';
                                }),
                        ),
                      ),
                    const SizedBox(height: 10),
                    if (!busy && notas.isEmpty && mensaje.isEmpty)
                      Text(
                        local
                            ? 'Aquí aparecerán las notas que guardes para leer sin conexión.'
                            : 'Tu cuaderno está vacío.',
                      ),
                    for (final n in notas)
                      Card(
                        child: ListTile(
                          leading: Icon(
                            local
                                ? Icons.offline_pin_outlined
                                : Icons.description_outlined,
                            color: colors.primary,
                          ),
                          title: Text(n.titulo),
                          subtitle: Text(
                            n.texto,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          trailing: const Icon(Icons.chevron_right),
                          onTap: busy
                              ? null
                              : () => setState(() {
                                  abierta = n;
                                  mensaje = '';
                                }),
                        ),
                      ),
                    if (!local)
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton.icon(
                          onPressed: busy ? null : () => run(() => load(false)),
                          icon: const Icon(Icons.refresh),
                          label: const Text('Actualizar'),
                        ),
                      ),
                  ],
                  if (mensaje.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 16),
                      child: Semantics(liveRegion: true, child: Text(mensaje)),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class EditorNota extends StatefulWidget {
  const EditorNota({
    super.key,
    required this.note,
    required this.busy,
    required this.onSave,
    required this.onCancel,
  });

  final Nota? note;
  final bool busy;
  final Future<void> Function(String, String) onSave;
  final VoidCallback onCancel;

  @override
  State<EditorNota> createState() => _EditorNotaState();
}

class _EditorNotaState extends State<EditorNota> {
  final form = GlobalKey<FormState>();
  late final title = TextEditingController(text: widget.note?.titulo ?? '');
  late final body = TextEditingController(text: widget.note?.texto ?? '');

  @override
  void dispose() {
    title.dispose();
    body.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Form(
    key: form,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          widget.note == null ? 'Nueva nota' : 'Editar nota',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 16),
        TextFormField(
          controller: title,
          enabled: !widget.busy,
          maxLength: 100,
          decoration: const InputDecoration(
            labelText: 'Título',
            border: OutlineInputBorder(),
          ),
          validator: (value) =>
              value!.trim().isEmpty ? 'Escribe un título.' : null,
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: body,
          enabled: !widget.busy,
          minLines: 4,
          maxLines: 8,
          maxLength: 4000,
          decoration: const InputDecoration(
            labelText: 'Contenido',
            border: OutlineInputBorder(),
          ),
          validator: (value) =>
              value!.trim().isEmpty ? 'Escribe el contenido de la nota.' : null,
        ),
        const SizedBox(height: 16),
        FilledButton(
          onPressed: widget.busy
              ? null
              : () async {
                  if (form.currentState!.validate()) {
                    await widget.onSave(title.text.trim(), body.text.trim());
                  }
                },
          child: Text(widget.note == null ? 'Crear nota' : 'Guardar cambios'),
        ),
        TextButton(
          onPressed: widget.busy ? null : widget.onCancel,
          child: const Text('Cancelar'),
        ),
      ],
    ),
  );
}
