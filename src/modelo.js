export const CLAVE_ESTADO = 'control-gastos:estado';
export const CLAVE_TEMA = 'control-gastos:tema';

export const CATEGORIAS = ['Comida', 'Transporte', 'Hogar', 'Ocio', 'Otros'];

const ERROR_MONTO = 'El monto debe ser un número entero mayor que 0.';
const ERROR_PRESUPUESTO =
  'El presupuesto debe ser un número entero mayor o igual que 0.';

let secuenciaGasto = 0;

function crearIdGasto() {
  secuenciaGasto += 1;

  return `gasto-${Date.now()}-${secuenciaGasto}`;
}

function esEnteroNoNegativo(valor) {
  return Number.isSafeInteger(valor) && valor >= 0;
}

function esSoloDigitos(texto) {
  return /^\d+$/.test(texto);
}

export function validarMontoGasto(texto) {
  const limpio = String(texto ?? '').trim();

  if (limpio === '') {
    return { valido: false, error: 'Escribe el monto del gasto.' };
  }

  if (!esSoloDigitos(limpio)) {
    return { valido: false, error: ERROR_MONTO };
  }

  const valor = Number(limpio);

  if (!Number.isSafeInteger(valor) || valor <= 0) {
    return { valido: false, error: ERROR_MONTO };
  }

  return { valido: true, valor };
}

export function validarPresupuesto(texto) {
  const limpio = String(texto ?? '').trim();

  if (limpio === '') {
    return { valido: false, error: 'Escribe el presupuesto mensual.' };
  }

  if (!esSoloDigitos(limpio)) {
    return { valido: false, error: ERROR_PRESUPUESTO };
  }

  const valor = Number(limpio);

  if (!esEnteroNoNegativo(valor)) {
    return { valido: false, error: ERROR_PRESUPUESTO };
  }

  return { valido: true, valor };
}

function esFechaIsoValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return false;
  }

  const [anio, mes, dia] = texto.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));

  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

export function validarFechaGasto(fecha, hoyIso) {
  const limpio = String(fecha ?? '').trim();

  if (limpio === '') {
    return { valido: false, error: 'La fecha es obligatoria.' };
  }

  if (!esFechaIsoValida(limpio)) {
    return { valido: false, error: 'La fecha no es válida.' };
  }

  if (limpio > hoyIso) {
    return { valido: false, error: 'La fecha no puede ser futura.' };
  }

  return { valido: true, valor: limpio };
}

export function aFechaIso(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

export function normalizarFechaIso(valor) {
  if (valor instanceof Date) {
    return aFechaIso(valor);
  }

  return String(valor ?? '').trim().slice(0, 10);
}

export function crearGasto({ monto, categoria, fecha, descripcion = '' }) {
  return {
    id: crearIdGasto(),
    monto,
    categoria: CATEGORIAS.includes(categoria) ? categoria : 'Otros',
    fecha,
    descripcion: String(descripcion ?? '').trim(),
  };
}

export function calcularTotal(gastos) {
  return gastos.reduce((total, gasto) => total + gasto.monto, 0);
}

export function calcularDisponible(presupuesto, gastos) {
  return presupuesto - calcularTotal(gastos);
}

function esGastoGuardadoValido(gasto) {
  return (
    gasto !== null &&
    typeof gasto === 'object' &&
    Number.isSafeInteger(gasto.monto) &&
    gasto.monto > 0 &&
    CATEGORIAS.includes(gasto.categoria) &&
    typeof gasto.fecha === 'string' &&
    gasto.fecha !== ''
  );
}

function normalizarGastoGuardado(gasto) {
  return {
    id: typeof gasto.id === 'string' && gasto.id !== '' ? gasto.id : crearIdGasto(),
    monto: gasto.monto,
    categoria: gasto.categoria,
    fecha: gasto.fecha,
    descripcion: typeof gasto.descripcion === 'string' ? gasto.descripcion : '',
  };
}

export function cargarEstado(almacenamiento) {
  const estadoVacio = { presupuesto: 0, gastos: [] };

  try {
    const crudo = almacenamiento?.getItem(CLAVE_ESTADO);

    if (!crudo) {
      return estadoVacio;
    }

    const datos = JSON.parse(crudo);

    if (!datos || typeof datos !== 'object') {
      return estadoVacio;
    }

    const presupuesto = esEnteroNoNegativo(datos.presupuesto) ? datos.presupuesto : 0;
    const gastos = Array.isArray(datos.gastos)
      ? datos.gastos.filter(esGastoGuardadoValido).map(normalizarGastoGuardado)
      : [];

    return { presupuesto, gastos };
  } catch {
    return estadoVacio;
  }
}

export function guardarEstado(almacenamiento, estado) {
  try {
    almacenamiento?.setItem(CLAVE_ESTADO, JSON.stringify(estado));
  } catch {
    // Si el navegador bloquea el almacenamiento, la app sigue funcionando en memoria.
  }
}

export function cargarTema(almacenamiento) {
  try {
    return almacenamiento?.getItem(CLAVE_TEMA) === 'oscuro' ? 'oscuro' : 'claro';
  } catch {
    return 'claro';
  }
}

export function guardarTema(almacenamiento, tema) {
  try {
    almacenamiento?.setItem(CLAVE_TEMA, tema);
  } catch {
    // El tema es una preferencia: si no se puede guardar, se mantiene en memoria.
  }
}
