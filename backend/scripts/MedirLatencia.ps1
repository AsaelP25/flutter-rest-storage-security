param(
    [string[]]$Escenarios = @('R-01','R-02','R-03','R-05','R-06','R-07','R-10'),
    [int]$Repeticiones = 30,
    [string]$Api = 'https://localhost:5443'
)
# Mide la latencia (ms) de cada escenario de la Tabla 3 contra la API V1.
# Requiere la API activa y el certificado de desarrollo marcado como confiable.
$ErrorActionPreference = 'Stop'
function Solicitar([string]$Metodo, [string]$Ruta, [string]$Token, [string]$Cuerpo) {
    $h = @{}
    if ($Token) { $h.Authorization = "Bearer $Token" }
    $sw = [Diagnostics.Stopwatch]::StartNew()
    try {
        if ($Cuerpo) { $r = Invoke-WebRequest -UseBasicParsing -Method $Metodo -Uri "$Api$Ruta" -Headers $h -ContentType 'application/json' -Body $Cuerpo }
        else { $r = Invoke-WebRequest -UseBasicParsing -Method $Metodo -Uri "$Api$Ruta" -Headers $h }
        $codigo = [int]$r.StatusCode
    } catch { $codigo = [int]$_.Exception.Response.StatusCode }
    $sw.Stop()
    [pscustomobject]@{ Codigo = $codigo; Ms = $sw.Elapsed.TotalMilliseconds }
}
$login = Invoke-RestMethod -Method Post -Uri "$Api/sesiones" -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}'
$t = $login.token
$p = $t.Split('.')
$json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($p[1].Replace('-','+').Replace('_','/').PadRight([math]::Ceiling($p[1].Length/4)*4,'=')))
$falso = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($json -replace 'estudiante','docente'))).TrimEnd('=').Replace('+','-').Replace('/','_')
if ($Escenarios -contains 'R-04') {
    Write-Host "R-04: esperando a que venza el token (vence $($login.vence))..."
    while ((Get-Date).ToUniversalTime() -le ([datetime]$login.vence).ToUniversalTime().AddSeconds(1)) { Start-Sleep -Milliseconds 500 }
}
$def = @{
    'R-01' = @('GET', '/notas', $t, $null, 'Token valido')
    'R-02' = @('GET', '/notas', $null, $null, 'Sin Authorization')
    'R-03' = @('GET', '/resumen', "$($p[0]).$falso.$($p[2])", $null, 'Token alterado')
    'R-04' = @('GET', '/notas', $t, $null, 'Token vencido')
    'R-05' = @('GET', '/notas/3', $t, $null, 'Recurso ajeno')
    'R-06' = @('GET', '/resumen', $t, $null, 'Funcion privilegiada')
    'R-07' = @('POST', '/notas', $t, '{"titulo":"a","texto":"b","owner":"AsaelUtec"}', 'Propiedad no autorizada')
    'R-10' = @('POST', '/notas', $t, '{"titulo":', 'Datos malformados')
}
$filas = @(); $resumen = @()
foreach ($e in $Escenarios) {
    $d = $def[$e]
    1..3 | ForEach-Object { Solicitar $d[0] $d[1] $d[2] $d[3] | Out-Null }   # calentamiento
    $m = 1..$Repeticiones | ForEach-Object { Solicitar $d[0] $d[1] $d[2] $d[3] }
    $ms = $m.Ms
    $media = ($ms | Measure-Object -Average).Average
    $de = [math]::Sqrt((($ms | ForEach-Object { ($_ - $media) * ($_ - $media) }) | Measure-Object -Sum).Sum / ($ms.Count - 1))
    $codigos = ($m.Codigo | Select-Object -Unique) -join ','
    $resumen += [pscustomobject]@{ ID = $e; Escenario = $d[4]; HTTP = $codigos; n = $ms.Count; 'Media ms' = [math]::Round($media, 2); 'DE ms' = [math]::Round($de, 2); 'Min ms' = [math]::Round(($ms | Measure-Object -Minimum).Minimum, 2); 'Max ms' = [math]::Round(($ms | Measure-Object -Maximum).Maximum, 2) }
    $i = 0; foreach ($x in $m) { $i++; $filas += [pscustomobject]@{ escenario = $e; repeticion = $i; http = $x.Codigo; ms = [math]::Round($x.Ms, 3) } }
}
$dir = Join-Path $PSScriptRoot '..\evidencia\ejecuciones'
$csv = Join-Path $dir ("{0}-latencia-{1}.csv" -f (Get-Date -Format 'yyyyMMddTHHmmss'), ($Escenarios -join '_'))
$filas | Export-Csv -NoTypeInformation -Encoding UTF8 $csv
$resumen | Format-Table -AutoSize | Out-Host
Write-Host "CSV: $(Split-Path $csv -Leaf)"
