"""Verifica el recorrido móvil en una instalación de laboratorio con la sesión cerrada."""
import argparse
import os
import re
import shutil
import subprocess
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("dispositivo")
parser.add_argument("--puerto-adb", default="5037")
args = parser.parse_args()
adb = shutil.which("adb") or str(Path(os.environ["LOCALAPPDATA"]) / "Android/Sdk/platform-tools/adb.exe")
base = [adb, "-P", args.puerto_adb, "-s", args.dispositivo]
pkg = "sv.edu.grupo3.notas_privadas"
out = Path(__file__).resolve().parents[1] / "evidencia/ejecuciones" / datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ-android")
out.mkdir(parents=True)
def command(*parts):
    return subprocess.check_output([*base, *parts], timeout=35)

def start():
    command("shell", "am", "start", "-n", pkg + "/.MainActivity")

def find(label=None, edit=None):
    for _ in range(6):
        command("shell", "uiautomator", "dump", "/data/local/tmp/notas-ui.xml")
        nodes = list(ET.fromstring(command("shell","cat","/data/local/tmp/notas-ui.xml")).iter("node"))
        if edit is not None:
            fields = [n for n in nodes if n.get("class") == "android.widget.EditText"]
            if len(fields) > edit:
                return fields[edit]
        else:
            for n in nodes:
                if label in (n.get("content-desc","") + "\n" + n.get("text","")).splitlines():
                    return n
        time.sleep(0.4)
    raise RuntimeError("No apareció el control esperado: " + str(label or "campo de ingreso"))

def tap(node):
    x,y,right,bottom = map(int,re.findall(r"\d+",node.get("bounds")))
    command("shell","input","tap",str((x+right)//2),str((y+bottom)//2))

def click(label):
    tap(find(label))

def capture(name):
    (out / (name + ".png")).write_bytes(command("exec-out","screencap","-p"))

def login(user,password):
    tap(find(edit=0))
    command("shell","input","text",user)
    tap(find(edit=1))
    command("shell","input","text",password)
    command("shell","input","keyevent","4")
    click("Ingresar")
    find("Cuaderno de " + user)

def restart():
    command("shell","am","force-stop",pkg)
    start()

command("reverse","tcp:5443","tcp:5443")
start()
find("Abrir mi cuaderno")
login("DuglasUtec","utec123")
click("Reunión de tutoría")
click("Guardar sin conexión")
find("Copia guardada en este dispositivo.")
capture("01-copia-guardada")
try:
    command("reverse","--remove","tcp:5443")
    restart()
    find("Cuaderno de DuglasUtec")
    click("Reunión de tutoría")
    find("Preguntar por los criterios de evaluación del proyecto.")
    capture("02-lectura-sin-api")
    click("Cerrar sesión")
    restart()
    find("Abrir mi cuaderno")
finally:
    command("reverse","tcp:5443","tcp:5443")
login("AsaelUtec","utec123")
find("Material de lectura")
click("Guardadas")
find("Aquí aparecerán las notas que guardes para leer sin conexión.")
capture("03-cuenta-distinta")
click("Cerrar sesión")
find("Abrir mi cuaderno")
(out/"resultado.txt").write_text(
    "Recorrido aprobado en " + args.dispositivo +
    "\nInicio con DuglasUtec, copia local, reapertura sin conexión a la API, cierre, reinicio sin sesión, "
    "cuaderno de AsaelUtec y lista local vacía.\n",encoding="utf-8")
print(out)
