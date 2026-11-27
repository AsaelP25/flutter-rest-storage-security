param([string[]]$Casos)
$s = $PSScriptRoot
$out = 'C:\Users\JahirPC\Desktop\U\ProyectoFinal\TrabajoFinalFlutter-20261126T230010Z-1-001\TrabajoFinalFlutter\Proyecto Seguridad\evidencia\capturas'
foreach ($c in $Casos) {
  Copy-Item "$s\$c.tpl" "$s\$c.cmds" -Force
  & "$s\capturar.ps1" -Caso $c -Sync $s -Out "$out\$c.png"
}
