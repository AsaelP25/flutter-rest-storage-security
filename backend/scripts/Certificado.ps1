$ErrorActionPreference = 'Stop'
$cert = Get-ChildItem Cert:/CurrentUser/My | Where-Object {
    $_.Subject -eq 'CN=localhost' -and $_.HasPrivateKey -and
    $_.NotBefore -le (Get-Date) -and $_.NotAfter -gt (Get-Date) -and
    ($_.Extensions.Oid.Value -contains '1.3.6.1.4.1.311.84.1.1')
} | Sort-Object NotAfter -Descending | Select-Object -First 1
if (-not $cert) { throw 'Genera el certificado del usuario con dotnet dev-certs https y repite.' }
$cert
