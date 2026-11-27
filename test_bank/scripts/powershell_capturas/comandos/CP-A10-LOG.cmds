Set-Alias adb C:\Users\JahirPC\Android\platform-tools\adb.exe; $pkg = 'sv.edu.grupo3.notas_privadas'
adb logcat -d | Select-String 'sqlcipher|SQLiteLog' | Select-Object -Last 5
adb uninstall $pkg
adb shell pm list packages sv.edu.grupo3
adb reverse --remove-all
