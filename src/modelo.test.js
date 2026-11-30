import { describe, expect, it } from 'vitest';
import {
  CATEGORIAS,
  calcularDisponible,
  calcularTotal,
  cargarEstado,
  guardarEstado,
  validarFechaGasto,
  validarMontoGasto,
  validarPresupuesto,
} from './modelo.js';

const HOY = '2026-11-26';

function crearAlmacenamiento() {
  const datos = new Map();

  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => {
      datos.set(clave, String(valor));
    },
    removeItem: (clave) => {
      datos.delete(clave);
    },
  };
}

describe('categorías', () => {
  it('CA-16 solo permite las cinco categorías de la spec', () => {
    expect(CATEGORIAS).toEqual(['Comida', 'Transporte', 'Hogar', 'Ocio', 'Otros']);
  });
});

describe('validarMontoGasto', () => {
  it('CA-01 acepta un entero mayor que cero', () => {
    expect(validarMontoGasto('25000')).toEqual({ valido: true, valor: 25000 });
  });

  it('CA-02 rechaza el monto cero', () => {
    expect(validarMontoGasto('0')).toMatchObject({ valido: false });
  });

  it('CA-03 rechaza un monto negativo', () => {
    expect(validarMontoGasto('-5000')).toMatchObject({ valido: false });
  });

  it('CA-04 rechaza decimales escritos con coma o con punto', () => {
    expect(validarMontoGasto('20,5')).toMatchObject({ valido: false });
    expect(validarMontoGasto('20.5')).toMatchObject({ valido: false });
  });

  it('rechaza un monto vacío o con letras', () => {
    expect(validarMontoGasto('')).toMatchObject({ valido: false });
    expect(validarMontoGasto('abc')).toMatchObject({ valido: false });
  });
});

describe('validarPresupuesto', () => {
  it('acepta un entero no negativo', () => {
    expect(validarPresupuesto('500000')).toEqual({ valido: true, valor: 500000 });
    expect(validarPresupuesto('0')).toEqual({ valido: true, valor: 0 });
  });

  it('rechaza montos inválidos', () => {
    expect(validarPresupuesto('')).toMatchObject({ valido: false });
    expect(validarPresupuesto('-1')).toMatchObject({ valido: false });
    expect(validarPresupuesto('1,5')).toMatchObject({ valido: false });
  });
});

describe('validarFechaGasto', () => {
  it('CA-05 rechaza una fecha vacía', () => {
    expect(validarFechaGasto('', HOY)).toMatchObject({ valido: false });
  });

  it('CA-06 rechaza una fecha futura', () => {
    expect(validarFechaGasto('2026-11-27', HOY)).toMatchObject({ valido: false });
  });

  it('CA-07 acepta la fecha del día', () => {
    expect(validarFechaGasto(HOY, HOY)).toEqual({ valido: true, valor: HOY });
  });

  it('acepta una fecha anterior', () => {
    expect(validarFechaGasto('2026-11-20', HOY)).toEqual({ valido: true, valor: '2026-11-20' });
  });

  it('rechaza una fecha con formato inválido', () => {
    expect(validarFechaGasto('2026-02-31', HOY)).toMatchObject({ valido: false });
    expect(validarFechaGasto('20/11/2026', HOY)).toMatchObject({ valido: false });
  });
});

describe('totales', () => {
  it('CA-08 suma los gastos y calcula el saldo negativo', () => {
    const gastos = [{ monto: 50000 }, { monto: 40000 }, { monto: 20000 }];

    expect(calcularTotal(gastos)).toBe(110000);
    expect(calcularDisponible(100000, gastos)).toBe(-10000);
  });

  it('calcula lo que queda cuando no se supera el presupuesto', () => {
    expect(calcularDisponible(500000, [{ monto: 25000 }])).toBe(475000);
    expect(calcularDisponible(500000, [])).toBe(500000);
  });
});

describe('almacenamiento', () => {
  it('CA-09 conserva el presupuesto y los gastos', () => {
    const almacenamiento = crearAlmacenamiento();
    const estado = {
      presupuesto: 500000,
      gastos: [
        {
          id: 'gasto-1',
          monto: 25000,
          categoria: 'Comida',
          fecha: '2026-11-20',
          descripcion: 'Almuerzo',
        },
      ],
    };

    guardarEstado(almacenamiento, estado);

    expect(cargarEstado(almacenamiento)).toEqual(estado);
  });

  it('devuelve un estado vacío cuando no hay datos guardados', () => {
    expect(cargarEstado(crearAlmacenamiento())).toEqual({ presupuesto: 0, gastos: [] });
  });

  it('devuelve un estado vacío cuando los datos guardados están dañados', () => {
    const almacenamiento = crearAlmacenamiento();
    almacenamiento.setItem('control-gastos:estado', '{esto no es json');

    expect(cargarEstado(almacenamiento)).toEqual({ presupuesto: 0, gastos: [] });
  });
});
