Set-Alias adb C:\Users\JahirPC\Android\platform-tools\adb.exe; $pkg = 'sv.edu.grupo3.notas_privadas'
adb shell "run-as $pkg sh -c 'head -c 16 databases/notas.db | od -c | head -1'"
adb shell "run-as $pkg sh -c 'echo texto_nota=`$(grep -c Reuni databases/notas.db) cabecera_sqlite=`$(grep -c SQLite databases/notas.db)'"
adb shell "run-as $pkg sh -c 'grep -o name=.[a-zA-Z_]* shared_prefs/FlutterSecureStorage.xml'"
