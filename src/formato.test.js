import { describe, expect, it } from 'vitest';
import { formatearCOP, formatearFechaLarga } from './formato.js';

describe('formatearCOP', () => {
  it('CA-12 muestra los miles con punto y sin decimales', () => {
    expect(formatearCOP(1250000)).toBe('$ 1.250.000');
  });

  it('muestra el cero como $ 0', () => {
    expect(formatearCOP(0)).toBe('$ 0');
  });

  it('muestra los montos pequeños sin separador', () => {
    expect(formatearCOP(25000)).toBe('$ 25.000');
    expect(formatearCOP(999)).toBe('$ 999');
  });

  it('muestra los negativos con el signo antes del $', () => {
    expect(formatearCOP(-10000)).toBe('-$ 10.000');
  });

  it('muestra montos de siete cifras con dos separadores', () => {
    expect(formatearCOP(1000000)).toBe('$ 1.000.000');
  });
});

describe('formatearFechaLarga', () => {
  it('escribe la fecha en español', () => {
    expect(formatearFechaLarga('2026-11-20')).toBe('20 de noviembre de 2026');
    expect(formatearFechaLarga('2026-11-26')).toBe('26 de noviembre de 2026');
    expect(formatearFechaLarga('2026-01-01')).toBe('1 de enero de 2026');
  });
});
