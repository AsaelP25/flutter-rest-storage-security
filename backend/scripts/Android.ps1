param([ValidateSet('compilar','ejecutar','instalar')][string]$Accion = 'ejecutar', [string]$Dispositivo)
$ErrorActionPreference = 'Stop'
$cert = & "$PSScriptRoot/Certificado.ps1"
$publico = [Convert]::ToBase64String($cert.RawData)
$javaPrevio = $env:JAVA_TOOL_OPTIONS
if ($env:OS -eq 'Windows_NT' -and $javaPrevio -notmatch 'jdk.net.unixdomain.tmpdir') {
    $socketDir = (Join-Path $env:TEMP 'gradle-unused-domain-socket-directory').Replace('\','/')
    $env:JAVA_TOOL_OPTIONS = "$javaPrevio `"-Djdk.net.unixdomain.tmpdir=$socketDir`"".Trim()
}
Push-Location "$PSScriptRoot/../../app_v1_mitigada"
try {
    if ($Accion -eq 'compilar') {
        flutter build apk --release "--dart-define=CERT_DER=$publico"
    } else {
        $adb = Get-Command adb -ErrorAction SilentlyContinue
        $adbPath = if ($adb) { $adb.Source } else { "$env:LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" }
        $selector = @()
        $flutterSelector = @()
        if ($Dispositivo) { $selector = @('-s',$Dispositivo); $flutterSelector = @('-d',$Dispositivo) }
        & $adbPath @selector reverse tcp:5443 tcp:5443
        if ($LASTEXITCODE -ne 0) { throw 'Se necesita un Android conectado o un emulador iniciado.' }
        if ($Accion -eq 'instalar') {
            & $adbPath @selector install -r 'build/app/outputs/flutter-apk/app-release.apk'
            if ($LASTEXITCODE -ne 0) { throw 'No se pudo instalar el APK de laboratorio.' }
            & $adbPath @selector shell am start -n 'sv.edu.grupo3.notas_privadas/.MainActivity'
        } else {
            flutter run @flutterSelector "--dart-define=CERT_DER=$publico"
        }
    }
    $codigo = $LASTEXITCODE
} finally {
    Pop-Location
    $env:JAVA_TOOL_OPTIONS = $javaPrevio
}
exit $codigo
