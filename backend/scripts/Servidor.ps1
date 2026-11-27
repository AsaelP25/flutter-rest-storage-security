param([switch]$SesionBreve)
$ErrorActionPreference = 'Stop'
$cert = & "$PSScriptRoot/Certificado.ps1"
$certificadoAnterior = $env:NOTAS_CERTIFICADO
$duracionAnterior = $env:Laboratorio__DuracionSesionSegundos
try {
    $env:NOTAS_CERTIFICADO = $cert.Thumbprint
    if ($SesionBreve) { $env:Laboratorio__DuracionSesionSegundos = '30' }
    dotnet run --no-launch-profile --project "$PSScriptRoot/../api/Notas.Api.csproj"
    $codigo = $LASTEXITCODE
} finally {
    $env:NOTAS_CERTIFICADO = $certificadoAnterior
    $env:Laboratorio__DuracionSesionSegundos = $duracionAnterior
}
exit $codigo
