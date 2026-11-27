Set-Alias adb C:\Users\JahirPC\Android\platform-tools\adb.exe; $pkg = 'sv.edu.grupo3.notas_privadas'
adb shell run-as $pkg ls -la shared_prefs databases
adb shell run-as $pkg cat shared_prefs/FlutterSecureStorage.xml
