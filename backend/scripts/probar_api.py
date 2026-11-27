"""Comprueba los contratos de la API local y registra únicamente estados y tiempos."""
import argparse
import base64
import csv
import json
import os
import ssl
import statistics
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib import error, request

root = Path(__file__).resolve().parents[1]
trust = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
trust.load_verify_locations(cadata=ssl.DER_cert_to_PEM_cert(base64.b64decode(os.environ["NOTAS_CERT_PUBLICO"])))
client = request.build_opener(request.ProxyHandler({}), request.HTTPSHandler(context=trust))
parser = argparse.ArgumentParser()
parser.add_argument("--vencimiento", action="store_true")
parser.add_argument("--puerto", type=int, default=5443)
args = parser.parse_args()
base_url = f"https://localhost:{args.puerto}"

def call(path, token=None, body=None, method=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = request.Request(base_url + path,
                          data=None if body is None else json.dumps(body).encode(),
                          headers=headers, method=method)
    start = time.perf_counter()
    try:
        response = client.open(req, timeout=8)
    except error.HTTPError as exc:
        response = exc
    with response:
        data = response.read()
        elapsed = (time.perf_counter() - start) * 1000
        return response.status, json.loads(data) if data else None, elapsed, response.headers

def login(user):
    status, data, _, _ = call("/sesiones", body={"usuario":user, "clave":"utec123"})
    if status != 200:
        raise RuntimeError(f"Error al iniciar la sesión de prueba de {user}")
    assert data["usuario"].casefold() == user.strip().casefold()
    return data

session = login(" duglasutec ")
assert session["usuario"] == "DuglasUtec"
estudiante = session["token"]
profesor = login("AsaelUtec")["token"]
for user in ("MezaUtec", "JahirUtec"):
    token = login(user)["token"]
    status, _, _, _ = call("/resumen", token)
    assert status == 403
expires = datetime.fromisoformat(session["vence"])
if args.vencimiento and (expires - datetime.now(timezone.utc)).total_seconds() > 60:
    raise SystemExit("Inicia el perfil de sesión breve para comprobar el vencimiento.")
status, propias, _, _ = call("/notas", estudiante)
assert status == 200 and propias
status, otras, _, _ = call("/notas", profesor)
assert status == 200 and otras and {n["id"] for n in propias}.isdisjoint(n["id"] for n in otras)
cases = [
    ("R-01", "/notas", estudiante, None, None, 200),
    ("R-02", "/notas", None, None, None, 401),
    ("R-05", "/notas/" + str(otras[0]["id"]), estudiante, None, None, 404),
    ("R-06", "/resumen", estudiante, None, None, 403),
    ("R-07", "/notas/" + str(propias[0]["id"]), estudiante, {"titulo":"Ejemplo","texto":"Prueba","owner":"AsaelUtec"}, "PUT", 400),
]
def docente(data, headers):
    return isinstance(data, dict) and set(data) == {"total"} and type(data["total"]) is int and data["total"] >= 0

def creada(data, headers):
    if not isinstance(data, dict) or type(data.get("id")) is not int:
        return False
    path = f"/notas/{data['id']}"
    status, stored, _, _ = call(path, estudiante)
    return (headers.get("Location") == path and status == 200 and stored == data
            and data.get("titulo") == "Ficha de prueba" and data.get("texto") == "Contenido ficticio")

def privada(data, headers):
    return "no-store" in [v.strip().lower() for v in headers.get("Cache-Control", "").split(",")]

def contrato(data, headers):
    return isinstance(data, list) and bool(data) and all(
        isinstance(note, dict) and set(note) == {"id", "titulo", "texto"} for note in data)

cases.extend([
    ("C-01", "/resumen", profesor, None, None, 200, docente),
    ("C-02", "/notas", estudiante, {"titulo":" Ficha de prueba ", "texto":" Contenido ficticio "}, "POST", 201, creada),
    ("C-03", "/notas", estudiante, {"titulo":" ", "texto":"Contenido ficticio"}, "POST", 400),
    ("C-04", "/notas", estudiante, None, None, 200, privada),
    ("C-05", "/notas", estudiante, None, None, 200, contrato),
    ("C-06", "/notas", None, {"titulo":"Ficha de prueba", "texto":"Contenido ficticio"}, "POST", 401),
])
rows = []
now = datetime.now(timezone.utc)
def record(case, path, token, body, method, expected, check=None):
    times = []
    for iteration in range(1, 6):
        actual, data, elapsed, headers = call(path, token, body, method)
        times.append(elapsed)
        rows.append([now.isoformat(),"V1",case,iteration,expected,actual,round(elapsed,2),actual == expected and (check is None or check(data, headers))])
    print(case, sum(r[-1] for r in rows[-5:]), "de 5 satisfactorias; HTTP", rows[-1][5], "media ms", round(statistics.mean(times), 2))

for item in cases:
    record(*item)

if args.vencimiento:
    delay = (expires - datetime.now(timezone.utc)).total_seconds() + 1
    time.sleep(max(0, delay))
    record("R-04", "/notas", estudiante, None, None, 401)

out = root / "evidencia" / "ejecuciones"
out.mkdir(parents=True, exist_ok=True)
file = out / (now.strftime("%Y%m%dT%H%M%S%fZ") + "-api.csv")
with file.open("w", encoding="utf-8-sig", newline="") as stream:
    writer = csv.writer(stream)
    writer.writerow(["fecha_utc","version","caso","repeticion","esperado","observado","latencia_ms","aprobado"])
    writer.writerows(rows)
print(file)
raise SystemExit(0 if all(row[-1] for row in rows) else 1)
