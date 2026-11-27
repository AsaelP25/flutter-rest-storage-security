param([string]$Caso, [string]$Sync)
$Host.UI.RawUI.WindowTitle = "QA-$Caso"
while (-not (Test-Path "$Sync\$Caso.found")) { Start-Sleep -Milliseconds 200 }
$Host.UI.RawUI.WindowTitle = 'Windows PowerShell'
Set-Location 'C:\Users\JahirPC'
Clear-Host
$lineas = Get-Content "$Sync\$Caso.cmds" -Encoding UTF8
foreach ($c in ($lineas | Where-Object { $_.Trim() })) {
  Write-Host -NoNewline "PS $((Get-Location).Path)> "
  Write-Host $c
  try { Invoke-Expression $c | Out-Host } catch { Write-Host $_ -ForegroundColor Red }
}
New-Item -ItemType File "$Sync\$Caso.done" -Force | Out-Null

