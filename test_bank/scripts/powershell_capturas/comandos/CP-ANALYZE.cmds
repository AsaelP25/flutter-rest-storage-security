cd 'C:\Users\JahirPC\Desktop\U\ProyectoFinal\TrabajoFinalFlutter-20261126T230010Z-1-001\TrabajoFinalFlutter\Proyecto Seguridad\mobile'
flutter analyze
flutter test --coverage
Get-Content coverage\lcov.info | ForEach-Object { if ($_ -like 'SF:*') { $f = $_.Substring(3) } elseif ($_ -like 'LF:*') { $l = [int]$_.Substring(3) } elseif ($_ -like 'LH:*') { $h = [int]$_.Substring(3); [pscustomobject]@{ Archivo = $f; Lineas = "$h/$l"; Cobertura = "$([math]::Round(100*$h/$l,1)) %" } } } | Format-Table -AutoSize
