Set-Alias adb C:\Users\JahirPC\Android\platform-tools\adb.exe; $pkg = 'sv.edu.grupo3.notas_privadas'
adb logcat -d | Select-String -Pattern 'eyJ|utec123|Bearer|Reuni' | Where-Object { $_.Line -notmatch ' adbd ' } | Measure-Object | Select-Object Count
adb logcat -d | Select-String -Pattern 'eyJ|utec123|Bearer|Reuni' | Where-Object { $_.Line -match ' adbd ' } | Measure-Object | Select-Object @{n='Lineas de adbd (comandos de esta inspeccion)';e={$_.Count}}
adb logcat -d | Select-String 'SQLiteConnection|notas_privadas' | Select-Object -Last 6
