using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot")
});
var certificateId = Environment.GetEnvironmentVariable("NOTAS_CERTIFICADO");
builder.WebHost.ConfigureKestrel(k => k.ListenLocalhost(builder.Configuration.GetValue("Laboratorio:Puerto", 5443), endpoint =>
{
    if (string.IsNullOrEmpty(certificateId))
    {
        endpoint.UseHttps();
        return;
    }

    using var store = new X509Store(StoreName.My, StoreLocation.CurrentUser);
    store.Open(OpenFlags.ReadOnly);
    var certificate = store.Certificates.Find(X509FindType.FindByThumbprint, certificateId, false).Single();
    endpoint.UseHttps(certificate);
}));
builder.Services.AddCors(options => options.AddPolicy("FlutterWeb", policy =>
    policy.WithOrigins("http://localhost:5173")
        .WithMethods("GET", "POST", "PUT")
        .WithHeaders("Authorization", "Content-Type")));
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow);
var key = new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32));
const string issuer = "notas-laboratorio";
const string audience = "notas-android";
var sessionSeconds = builder.Configuration.GetValue("Laboratorio:DuracionSesionSegundos", 1800);
if (sessionSeconds is < 10 or > 1800)
    throw new InvalidOperationException("La duración de sesión debe estar entre 10 y 1800 segundos.");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.MapInboundClaims = false;
    o.IncludeErrorDetails = false;
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidIssuer = issuer, ValidAudience = audience, IssuerSigningKey = key,
        ValidateIssuerSigningKey = true, ValidateLifetime = true, ClockSkew = TimeSpan.Zero,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256], RoleClaimType = "role"
    };
});
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("login", _ => RateLimitPartition.GetFixedWindowLimiter("local",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
});
var app = builder.Build();
app.UseExceptionHandler(handler => handler.Run(c => Results.Problem("Ocurrió un error al procesar la solicitud.").ExecuteAsync(c)));
app.Use(async (ctx, next) => { ctx.Response.Headers.CacheControl = "no-store"; await next(); });
app.UseStaticFiles();
app.UseCors("FlutterWeb");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

// Cuentas ficticias exclusivas del servidor de demostración en loopback.
const string demoPassword = "utec123";
const string duglas = "DuglasUtec";
const string asael = "AsaelUtec";
var accounts = new[]
{
    new DemoAccount(duglas, "estudiante"),
    new DemoAccount(asael, "docente"),
    new DemoAccount("MezaUtec", "estudiante"),
    new DemoAccount("JahirUtec", "estudiante")
}.ToDictionary(a => a.Name, StringComparer.OrdinalIgnoreCase);
var notes = new ConcurrentDictionary<int, Note>(new[]
{
    new Note(1,duglas,"Reunión de tutoría","Preguntar por los criterios de evaluación del proyecto."),
    new Note(2,duglas,"Próxima entrega","Llevar el prototipo y la bitácora de pruebas."),
    new Note(3,asael,"Material de lectura","Revisar el capítulo de almacenamiento antes del viernes.")
}.ToDictionary(n => n.Id));
app.MapPost("/sesiones", (Login input) =>
{
    var name = input.Usuario?.Trim() ?? "";
    if (!accounts.TryGetValue(name, out var account) || input.Clave != demoPassword)
        return Results.Unauthorized();
    var expires = DateTime.UtcNow.AddSeconds(sessionSeconds);
    var jwt = new JwtSecurityToken(issuer, audience,
        [new("sub", account.Name), new("role", account.Role)],
        expires: expires, signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
    return Results.Ok(new { usuario = account.Name, token = new JwtSecurityTokenHandler().WriteToken(jwt), vence = jwt.ValidTo });
}).RequireRateLimiting("login");
var api = app.MapGroup("").RequireAuthorization();
api.MapGet("/notas", (ClaimsPrincipal user) =>
    notes.Values.Where(n => n.Owner == user.FindFirstValue("sub")).OrderBy(n => n.Id));
api.MapGet("/notas/{id:int}", (int id, ClaimsPrincipal user) =>
    notes.TryGetValue(id, out var n) && n.Owner == user.FindFirstValue("sub") ? Results.Ok(n) : Results.NotFound());
var lastId = notes.Keys.Max();
api.MapPost("/notas", (Edit input, ClaimsPrincipal user) =>
{
    if (!input.Valida) return Results.BadRequest();
    var id = Interlocked.Increment(ref lastId);
    var note = new Note(id, user.FindFirstValue("sub")!, input.Titulo!.Trim(), input.Texto!.Trim());
    notes[id] = note;
    return Results.Created($"/notas/{id}", note);
});
api.MapPut("/notas/{id:int}", (int id, Edit edit, ClaimsPrincipal user) =>
{
    if (!notes.TryGetValue(id, out var n) || n.Owner != user.FindFirstValue("sub")) return Results.NotFound();
    if (!edit.Valida) return Results.BadRequest();
    var updated = n with { Titulo = edit.Titulo!.Trim(), Texto = edit.Texto!.Trim() };
    notes[id] = updated;
    return Results.Ok(updated);
});
api.MapGet("/resumen", () => new { total = notes.Count }).RequireAuthorization(p => p.RequireRole("docente"));
app.MapGet("/evidencia", (IWebHostEnvironment host) =>
    Results.File(Path.Combine(host.WebRootPath, "evidencia.html"), "text/html; charset=utf-8"));
app.MapGet("/evidencia/resultados", Evidencia.Leer);
app.Run();

record DemoAccount(string Name, string Role);
record Login(string? Usuario, string? Clave);
record Edit(string? Titulo, string? Texto)
{
    [JsonIgnore]
    public bool Valida => !string.IsNullOrWhiteSpace(Titulo) && Titulo.Length <= 100
        && !string.IsNullOrWhiteSpace(Texto) && Texto.Length <= 4000;
}
record Note(int Id, [property: JsonIgnore] string Owner, string Titulo, string Texto);
