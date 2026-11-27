Set-Alias adb C:\Users\JahirPC\Android\platform-tools\adb.exe; $pkg = 'sv.edu.grupo3.notas_privadas'
adb shell dumpsys package $pkg | Select-String 'pkgFlags=|privateFlags=|versionName='
adb shell "run-as $pkg sh -c 'ls -la cache code_cache files no_backup 2>/dev/null'"
adb shell "run-as $pkg sh -c 'grep -rl -e eyJ -e utec123 -e Reuni cache code_cache files no_backup 2>/dev/null || echo SIN_COINCIDENCIAS'"
