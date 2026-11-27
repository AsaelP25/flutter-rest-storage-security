const element = (id) => document.getElementById(id);
const filter = element('filtro');
element('imprimir').addEventListener('click', () => window.print());
filter.addEventListener('change', () => {
  for (const row of element('filas').rows) {
    row.hidden = Boolean(filter.value) && row.dataset.estado !== filter.value;
  }
});

async function cargar() {
  const response = await fetch('/evidencia/resultados');
  if (!response.ok) throw new Error('Bitácora no disponible');
  const { archivo, fechaUtc, casos } = await response.json();
  const medidos = casos.filter((caso) => caso.repeticiones > 0);
  const aprobadas = medidos.reduce((total, caso) => total + caso.aprobadas, 0);
  const repeticiones = medidos.reduce((total, caso) => total + caso.repeticiones, 0);
  const extras = casos.filter(c => c.id.startsWith('C-'));
  const extraMedidos = extras.filter(c => c.repeticiones > 0).length;
  element('extras').textContent = extraMedidos + ' de ' + extras.length;
  element('casos').textContent = (medidos.length - extraMedidos) + ' de ' + (casos.length - extras.length);
  element('observaciones').textContent = `${aprobadas} de ${repeticiones}`;
  element('fuente').textContent = archivo
    ? `Última ejecución de API · ${new Date(fechaUtc).toLocaleString('es-SV')} · ${archivo}`
    : 'Bitácora del estudio · Sin ejecuciones de API disponibles';
  for (const caso of casos) {
    const row = element('filas').insertRow();
    row.dataset.estado = caso.repeticiones
      ? 'medido'
      : caso.observacion === 'Pendiente' ? 'pendiente' : 'registrado';
    const v1 = caso.repeticiones
      ? `HTTP ${caso.http.join(', ')} · ${caso.aprobadas} de ${caso.repeticiones} satisfactorias`
      : caso.observacion === 'Pendiente' ? `Pendiente` : "Bitácora · " + caso.observacion;
    for (const value of [caso.id, caso.escenario, caso.evidencia, caso.baseObservada, v1]) {
      row.insertCell().textContent = value;
    }
  }
  element('resultado').hidden = false;
  element('imprimir').disabled = false;
}
cargar().catch(() => {
  element('fuente').textContent = 'No se pudo cargar la bitácora. Recarga la página e inténtalo de nuevo.';
});
