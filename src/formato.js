const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/**
 * Formatea un monto en pesos colombianos sin decimales y con punto de miles.
 * Ejemplos: 1250000 -> "$ 1.250.000"; -10000 -> "-$ 10.000"; 0 -> "$ 0".
 */
export function formatearCOP(monto) {
  const numero = Number(monto);
  const entero = Number.isFinite(numero) ? Math.trunc(numero) : 0;
  const signo = entero < 0 ? '-' : '';
  const digitos = Math.abs(entero)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${signo}$ ${digitos}`;
}

/**
 * Convierte una fecha ISO (YYYY-MM-DD) a texto en español.
 * Ejemplo: "2026-11-20" -> "20 de noviembre de 2026".
 */
export function formatearFechaLarga(fechaIso) {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fechaIso ?? ''));

  if (!coincidencia) {
    return String(fechaIso ?? '');
  }

  const [, anio, mes, dia] = coincidencia;
  const nombreMes = MESES[Number(mes) - 1];

  if (!nombreMes) {
    return String(fechaIso);
  }

  return `${Number(dia)} de ${nombreMes} de ${anio}`;
}
