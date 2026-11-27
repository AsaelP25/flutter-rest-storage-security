// VERSIÓN BASE VULNERABLE (V₀) — SOLO PARA LABORATORIO ACADÉMICO.
// Construida el 26/11/2026 a partir de V₁, quitando a propósito los controles de seguridad
// para servir como línea base del diseño A/B. No usar fuera de un entorno aislado.
//
// Deficiencias deliberadas (ver Tabla 10 del informe):
//  - El JWT se lee sin validar firma, emisor, audiencia ni vencimiento (V-05).
//  - Sin token, la API responde igual (devuelve todas las notas) (V-05).
//  - No se comprueba el propietario de la nota (BOLA) ni el rol en /resumen (V-06).
//  - Se aceptan propiedades extra como "owner" al crear o editar (asignación masiva).
//  - Los errores devuelven el detalle técnico de la excepción (V-07).
//  - Además de HTTPS escucha HTTP sin cifrar en el puerto 5080.
using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Text.Json;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot")
});
builder.WebHost.ConfigureKestrel(k =>
{
    var certId = Environment.GetEnvironmentVariable("NOTAS_CERTIFICADO");
    k.ListenLocalhost(builder.Configuration.GetValue("Laboratorio:Puerto", 5443), e =>
    {
        if (string.IsNullOrEmpty(certId)) { e.UseHttps(); return; }
        using var store = new System.Security.Cryptography.X509Certificates.X509Store(
            System.Security.Cryptography.X509Certificates.StoreName.My,
            System.Security.Cryptography.X509Certificates.StoreLocation.CurrentUser);
        store.Open(System.Security.Cryptography.X509Certificates.OpenFlags.ReadOnly);
        e.UseHttps(store.Certificates.Find(
            System.Security.Cryptography.X509Certificates.X509FindType.FindByThumbprint, certId, false)[0]);
    });
    k.ListenLocalhost(5080); // HTTP sin cifrar
});
builder.Services.AddCors(o => o.AddPolicy("todo", p => p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));
var key = new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes("clave-fija-del-laboratorio-v0-1234567890"));
var sessionSeconds = builder.Configuration.GetValue("Laboratorio:DuracionSesionSegundos", 1800);
var app = builder.Build();
app.UseCors("todo");
app.Use(async (ctx, next) =>
{
    try { await next(); }
    catch (Exception ex)
    {
        ctx.Response.StatusCode = 500;
        await ctx.Response.WriteAsJsonAsync(new { error = ex.Message, detalle = ex.ToString() });
    }
});

const string demoPassword = "utec123";
var accounts = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
{
    ["DuglasUtec"] = "estudiante", ["AsaelUtec"] = "docente", ["MezaUtec"] = "estudiante", ["JahirUtec"] = "estudiante"
};
var notes = new ConcurrentDictionary<int, Note>(new[]
{
    new Note(1, "DuglasUtec", "Reunión de tutoría", "Preguntar por los criterios de evaluación del proyecto."),
    new Note(2, "DuglasUtec", "Próxima entrega", "Llevar el prototipo y la bitácora de pruebas."),
    new Note(3, "AsaelUtec", "Material de lectura", "Revisar el capítulo de almacenamiento antes del viernes.")
}.ToDictionary(n => n.Id));
var lastId = notes.Keys.Max();

// Lee el usuario del token SIN validar nada.
string? Usuario(HttpContext ctx)
{
    var h = ctx.Request.Headers.Authorization.ToString();
    if (!h.StartsWith("Bearer ")) return null;
    try { return new JwtSecurityTokenHandler().ReadJwtToken(h[7..]).Claims.FirstOrDefault(c => c.Type == "sub")?.Value; }
    catch { return null; }
}

app.MapPost("/sesiones", (Login input) =>
{
    var name = input.Usuario?.Trim() ?? "";
    if (!accounts.TryGetValue(name, out var role) || input.Clave != demoPassword)
        return Results.Unauthorized();
    var jwt = new JwtSecurityToken("notas-laboratorio", "notas-android",
        [new("sub", name), new("role", role)], expires: DateTime.UtcNow.AddSeconds(sessionSeconds),
        signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
    return Results.Ok(new { usuario = name, token = new JwtSecurityTokenHandler().WriteToken(jwt), vence = jwt.ValidTo });
});
app.MapGet("/notas", (HttpContext ctx) =>
{
    var u = Usuario(ctx);
    return notes.Values.Where(n => u == null || n.Owner == u).OrderBy(n => n.Id).Select(Publica);
});
app.MapGet("/notas/{id:int}", (int id) => notes.TryGetValue(id, out var n) ? Results.Ok(Publica(n)) : Results.NotFound());
app.MapPost("/notas", async (HttpContext ctx) =>
{
    var body = await JsonSerializer.DeserializeAsync<Dictionary<string, JsonElement>>(ctx.Request.Body)
        ?? throw new InvalidOperationException("Cuerpo vacío");
    var id = Interlocked.Increment(ref lastId);
    var owner = body.TryGetValue("owner", out var o) ? o.GetString()! : Usuario(ctx) ?? "anonimo";
    var note = new Note(id, owner, body["titulo"].GetString()!, body["texto"].GetString()!);
    notes[id] = note;
    return Results.Created($"/notas/{id}", Publica(note));
});
app.MapPut("/notas/{id:int}", async (int id, HttpContext ctx) =>
{
    if (!notes.TryGetValue(id, out var n)) return Results.NotFound();
    var body = await JsonSerializer.DeserializeAsync<Dictionary<string, JsonElement>>(ctx.Request.Body)
        ?? throw new InvalidOperationException("Cuerpo vacío");
    var updated = n with
    {
        Owner = body.TryGetValue("owner", out var o) ? o.GetString()! : n.Owner,
        Titulo = body["titulo"].GetString()!, Texto = body["texto"].GetString()!
    };
    notes[id] = updated;
    return Results.Ok(Publica(updated));
});
app.MapGet("/resumen", () => new { total = notes.Count });
app.Run();

static object Publica(Note n) => new { id = n.Id, owner = n.Owner, titulo = n.Titulo, texto = n.Texto };
record Login(string? Usuario, string? Clave);
record Note(int Id, string Owner, string Titulo, string Texto);
