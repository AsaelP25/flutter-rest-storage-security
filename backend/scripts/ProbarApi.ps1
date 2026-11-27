param([switch]$Vencimiento, [ValidateRange(1,65535)][int]$Puerto = 5443)
$ErrorActionPreference = 'Stop'
$env:NOTAS_CERT_PUBLICO = [Convert]::ToBase64String((& "$PSScriptRoot/Certificado.ps1").RawData)
$opciones = @(if ($Vencimiento) { '--vencimiento' })
python "$PSScriptRoot/probar_api.py" --puerto $Puerto @opciones
exit $LASTEXITCODE
