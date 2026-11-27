Set-Alias adb C:\Users\JahirPC\Android\platform-tools\adb.exe; $pkg = 'sv.edu.grupo3.notas_privadas'
adb shell run-as $pkg ls -la shared_prefs databases
adb shell run-as $pkg cat shared_prefs/FlutterSecureStorage.xml
adb shell "run-as $pkg sh -c 'grep -rl -e eyJ -e utec123 -e DuglasUtec -e llave -e Reuni shared_prefs databases cache code_cache files no_backup 2>/dev/null || echo SIN_COINCIDENCIAS'"
