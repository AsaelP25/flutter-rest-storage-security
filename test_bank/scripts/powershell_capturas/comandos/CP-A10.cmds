Set-Alias adb C:\Users\JahirPC\Android\platform-tools\adb.exe; $pkg = 'sv.edu.grupo3.notas_privadas'
adb shell run-as $pkg sha256sum databases/notas.db
adb shell "run-as $pkg sh -c 'dd if=/dev/urandom of=databases/notas.db bs=1 seek=4100 count=64 conv=notrunc'"
adb shell run-as $pkg sha256sum databases/notas.db
