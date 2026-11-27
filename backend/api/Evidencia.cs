static class Evidencia
{
    public static IResult Leer()
    {
        var root = Path.Combine(AppContext.BaseDirectory, "evidencia");
        var bitacora = Path.Combine(root, "Bitacora.md");
        if (!File.Exists(bitacora))
            return Results.Problem("La bitácora no se incluyó en la compilación.", statusCode: 503);

        var folder = Path.Combine(root, "ejecuciones");
        var file = Directory.Exists(folder)
            ? Directory.EnumerateFiles(folder, "*-api.csv").OrderDescending().FirstOrDefault()
            : null;
        var tests = file is null
            ? []
            : File.ReadLines(file).Skip(1).Select(line => line.Split(','))
                .Where(row => row.Length == 8 && row[1] == "V1")
                .ToArray();
        var cases = File.ReadLines(bitacora)
            .Where(line => line.StartsWith("| R-") || line.StartsWith("| A-") || line.StartsWith("| C-"))
            .Select(line => line.Trim('|').Split('|', StringSplitOptions.TrimEntries))
            .Where(row => row.Length == 5)
            .Select(row =>
            {
                var runs = tests.Where(test => test[2] == row[0]).ToArray();
                var passed = runs.Count(run => bool.TryParse(run[7], out var ok) && ok);
                return new
                {
                    id = row[0], escenario = row[1], evidencia = row[2], baseObservada = row[3],
                    observacion = row[4],
                    repeticiones = runs.Length, aprobadas = passed,
                    http = runs.Select(run => run[5]).Distinct().ToArray()
                };
            }).ToArray();
        return Results.Ok(new { archivo = Path.GetFileName(file), fechaUtc = tests.FirstOrDefault()?[0], casos = cases });
    }
}
