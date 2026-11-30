import { describe, expect, it } from 'vitest';
import { renderizarApp } from './main.js';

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

function montar(opciones = {}) {
  document.body.innerHTML = '<div id="app"></div>';

  const contenedor = document.querySelector('#app');
  const almacenamiento = opciones.almacenamiento ?? crearAlmacenamiento();

  renderizarApp(contenedor, {
    hoy: HOY,
    almacenamiento,
    confirmar: () => true,
    ...opciones,
  });

  return { contenedor, almacenamiento };
}

function campo(contenedor, selector) {
  return contenedor.querySelector(selector);
}

function texto(contenedor, selector) {
  return campo(contenedor, selector).textContent.trim();
}

function definirPresupuesto(contenedor, monto) {
  campo(contenedor, '#presupuesto').value = String(monto);
  campo(contenedor, '#formulario-presupuesto').dispatchEvent(
    new Event('submit', { bubbles: true, cancelable: true }),
  );
}

function registrarGasto(contenedor, { monto, categoria = 'Comida', fecha = HOY, descripcion = '' }) {
  campo(contenedor, '#monto').value = String(monto);
  campo(contenedor, '#categoria').value = categoria;
  campo(contenedor, '#fecha').value = fecha;
  campo(contenedor, '#descripcion').value = descripcion;
  campo(contenedor, '#formulario-gasto').dispatchEvent(
    new Event('submit', { bubbles: true, cancelable: true }),
  );
}

function gastosEnLista(contenedor) {
  return [...contenedor.querySelectorAll('#lista-gastos .gasto')];
}

function gastoPorCategoria(contenedor, categoria) {
  return gastosEnLista(contenedor).find(
    (gasto) => gasto.querySelector('.gasto-categoria').textContent.trim() === categoria,
  );
}

function errorVisible(contenedor) {
  const error = campo(contenedor, '#error-gasto');

  return { visible: error.hidden === false, mensaje: error.textContent.trim() };
}

function alertaVisible(contenedor) {
  const alerta = campo(contenedor, '#alerta-gasto');

  return { visible: alerta.hidden === false, mensaje: alerta.textContent.trim() };
}

describe('CA-01 registrar un gasto válido', () => {
  it('agrega el gasto, suma el total y descuenta lo que queda', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');

    registrarGasto(contenedor, {
      monto: 25000,
      categoria: 'Comida',
      fecha: '2026-11-20',
      descripcion: 'Almuerzo',
    });

    const gastos = gastosEnLista(contenedor);

    expect(gastos).toHaveLength(1);
    expect(gastos[0].textContent).toContain('Almuerzo');
    expect(gastos[0].textContent).toContain('Comida');
    expect(gastos[0].textContent).toContain('20 de noviembre de 2026');
    expect(gastos[0].textContent).toContain('$ 25.000');
    expect(texto(contenedor, '#total-gastado')).toBe('$ 25.000');
    expect(texto(contenedor, '#lo-que-queda')).toBe('$ 475.000');
  });
});

describe('CA-02 monto cero', () => {
  it('muestra un error y no agrega el gasto', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, { monto: 0, categoria: 'Comida', fecha: '2026-11-20' });

    expect(errorVisible(contenedor).visible).toBe(true);
    expect(errorVisible(contenedor).mensaje).not.toBe('');
    expect(gastosEnLista(contenedor)).toHaveLength(0);
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-03 monto negativo', () => {
  it('muestra un error y no agrega el gasto', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, { monto: -5000, categoria: 'Transporte', fecha: '2026-11-20' });

    expect(errorVisible(contenedor).visible).toBe(true);
    expect(gastosEnLista(contenedor)).toHaveLength(0);
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-04 monto con decimales', () => {
  it('muestra un error y no agrega el gasto', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, { monto: '20,5', categoria: 'Ocio', fecha: '2026-11-20' });

    expect(errorVisible(contenedor).visible).toBe(true);
    expect(gastosEnLista(contenedor)).toHaveLength(0);
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-05 gasto sin fecha', () => {
  it('muestra un error y no agrega el gasto', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, { monto: 10000, categoria: 'Comida', fecha: '' });

    expect(errorVisible(contenedor).visible).toBe(true);
    expect(gastosEnLista(contenedor)).toHaveLength(0);
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-06 fecha futura', () => {
  it('muestra un error y no agrega el gasto', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, { monto: 10000, categoria: 'Otros', fecha: '2026-11-27' });

    expect(errorVisible(contenedor).visible).toBe(true);
    expect(gastosEnLista(contenedor)).toHaveLength(0);
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-07 fecha del día', () => {
  it('acepta el gasto con la fecha inyectada como hoy', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, { monto: 10000, categoria: 'Otros', fecha: HOY });

    expect(gastosEnLista(contenedor)).toHaveLength(1);
    expect(texto(contenedor, '#total-gastado')).toBe('$ 10.000');
  });
});

describe('CA-08 alerta al superar el presupuesto', () => {
  it('avisa y guarda el gasto que deja el saldo en negativo', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 100000);
    registrarGasto(contenedor, {
      monto: 50000,
      categoria: 'Comida',
      fecha: '2026-11-10',
    });
    registrarGasto(contenedor, {
      monto: 40000,
      categoria: 'Transporte',
      fecha: '2026-11-10',
    });

    expect(alertaVisible(contenedor).visible).toBe(false);

    registrarGasto(contenedor, { monto: 20000, categoria: 'Ocio', fecha: '2026-11-20' });

    expect(alertaVisible(contenedor).visible).toBe(true);
    expect(alertaVisible(contenedor).mensaje.toLowerCase()).toContain('presupuesto');
    expect(gastosEnLista(contenedor)).toHaveLength(3);
    expect(gastoPorCategoria(contenedor, 'Ocio')).toBeTruthy();
    expect(texto(contenedor, '#total-gastado')).toBe('$ 110.000');
    expect(texto(contenedor, '#lo-que-queda')).toBe('-$ 10.000');
  });
});

describe('CA-09 conservar los datos al recargar', () => {
  it('vuelve a mostrar presupuesto, gastos, total y saldo desde el almacenamiento', () => {
    const almacenamiento = crearAlmacenamiento();
    const primera = montar({ almacenamiento });

    definirPresupuesto(primera.contenedor, 500000);
    registrarGasto(primera.contenedor, {
      monto: 25000,
      categoria: 'Comida',
      fecha: '2026-11-20',
      descripcion: 'Almuerzo',
    });

    const segunda = montar({ almacenamiento });

    expect(texto(segunda.contenedor, '#presupuesto-actual')).toBe('$ 500.000');
    expect(gastosEnLista(segunda.contenedor)).toHaveLength(1);
    expect(gastosEnLista(segunda.contenedor)[0].textContent).toContain('Almuerzo');
    expect(texto(segunda.contenedor, '#total-gastado')).toBe('$ 25.000');
    expect(texto(segunda.contenedor, '#lo-que-queda')).toBe('$ 475.000');
  });
});

describe('CA-10 eliminar un gasto al confirmar', () => {
  it('borra el gasto, recalcula y no lo recupera al recargar', () => {
    const almacenamiento = crearAlmacenamiento();
    const primera = montar({ almacenamiento, confirmar: () => true });

    definirPresupuesto(primera.contenedor, 200000);
    registrarGasto(primera.contenedor, {
      monto: 30000,
      categoria: 'Ocio',
      fecha: '2026-11-18',
      descripcion: 'Cine',
    });
    registrarGasto(primera.contenedor, {
      monto: 10000,
      categoria: 'Transporte',
      fecha: '2026-11-18',
    });

    expect(texto(primera.contenedor, '#total-gastado')).toBe('$ 40.000');
    expect(texto(primera.contenedor, '#lo-que-queda')).toBe('$ 160.000');

    gastoPorCategoria(primera.contenedor, 'Ocio').querySelector('.boton-eliminar').click();

    expect(gastoPorCategoria(primera.contenedor, 'Ocio')).toBeUndefined();
    expect(gastoPorCategoria(primera.contenedor, 'Transporte')).toBeTruthy();
    expect(texto(primera.contenedor, '#total-gastado')).toBe('$ 10.000');
    expect(texto(primera.contenedor, '#lo-que-queda')).toBe('$ 190.000');

    const segunda = montar({ almacenamiento });

    expect(gastoPorCategoria(segunda.contenedor, 'Ocio')).toBeUndefined();
    expect(gastoPorCategoria(segunda.contenedor, 'Transporte')).toBeTruthy();
  });
});

describe('CA-11 no eliminar si no se confirma', () => {
  it('mantiene el gasto y los totales cuando la confirmación es negativa', () => {
    const { contenedor } = montar({ confirmar: () => false });

    definirPresupuesto(contenedor, 200000);
    registrarGasto(contenedor, {
      monto: 30000,
      categoria: 'Ocio',
      fecha: '2026-11-18',
      descripcion: 'Cine',
    });
    registrarGasto(contenedor, { monto: 10000, categoria: 'Transporte', fecha: '2026-11-18' });

    expect(texto(contenedor, '#total-gastado')).toBe('$ 40.000');

    gastoPorCategoria(contenedor, 'Ocio').querySelector('.boton-eliminar').click();

    expect(gastosEnLista(contenedor)).toHaveLength(2);
    expect(gastoPorCategoria(contenedor, 'Ocio')).toBeTruthy();
    expect(gastoPorCategoria(contenedor, 'Transporte')).toBeTruthy();
    expect(texto(contenedor, '#total-gastado')).toBe('$ 40.000');
  });
});

describe('CA-12 formato de la moneda', () => {
  it('muestra presupuesto, gasto y total como $ 1.250.000', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 1250000);
    registrarGasto(contenedor, { monto: 1250000, categoria: 'Hogar', fecha: '2026-11-20' });

    expect(texto(contenedor, '#presupuesto-actual')).toBe('$ 1.250.000');
    expect(texto(contenedor, '#total-gastado')).toBe('$ 1.250.000');
    expect(
      gastoPorCategoria(contenedor, 'Hogar').querySelector('.gasto-monto').textContent.trim(),
    ).toBe('$ 1.250.000');
  });
});

describe('CA-13 gasto con descripción', () => {
  it('muestra la descripción escrita', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, {
      monto: 18000,
      categoria: 'Comida',
      fecha: '2026-11-20',
      descripcion: 'Almuerzo en la cafetería',
    });

    expect(gastosEnLista(contenedor)).toHaveLength(1);
    expect(gastosEnLista(contenedor)[0].textContent).toContain('Almuerzo en la cafetería');
  });
});

describe('CA-14 gasto sin descripción', () => {
  it('guarda el gasto con la descripción vacía', () => {
    const { contenedor } = montar();

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, {
      monto: 8000,
      categoria: 'Transporte',
      fecha: '2026-11-20',
      descripcion: '',
    });

    const gastos = gastosEnLista(contenedor);

    expect(gastos).toHaveLength(1);
    expect(gastos[0].querySelector('.gasto-descripcion')).toBeNull();
    expect(gastos[0].textContent).toContain('Transporte');
    expect(texto(contenedor, '#total-gastado')).toBe('$ 8.000');
  });
});

describe('CA-15 estado vacío', () => {
  it('muestra el mensaje indicado y el total en $ 0', () => {
    const { contenedor } = montar();

    expect(campo(contenedor, '#lista-vacia').hidden).toBe(false);
    expect(texto(contenedor, '#lista-vacia')).toBe('Todavía no hay gastos.');
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-16 solo las categorías definidas', () => {
  it('ofrece exactamente las cinco categorías y guarda la elegida', () => {
    const { contenedor } = montar();
    const opciones = [...campo(contenedor, '#categoria').options].map((opcion) => opcion.value);

    expect(opciones).toEqual(['Comida', 'Transporte', 'Hogar', 'Ocio', 'Otros']);

    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, { monto: 12000, categoria: 'Hogar', fecha: '2026-11-20' });

    expect(gastoPorCategoria(contenedor, 'Hogar')).toBeTruthy();
  });
});

describe('CA-17 plataforma intuitiva', () => {
  it('muestra en español las secciones y el estado vacío', () => {
    const { contenedor } = montar();
    const titulos = [...contenedor.querySelectorAll('h1, h2')].map((titulo) =>
      titulo.textContent.trim(),
    );

    expect(titulos).toContain('Control de gastos');
    expect(titulos).toContain('Presupuesto mensual');
    expect(titulos).toContain('Registrar un gasto');
    expect(titulos).toContain('Total gastado');
    expect(titulos).toContain('Te queda');
    expect(titulos).toContain('Gastos del mes');
    expect(texto(contenedor, '#lista-vacia')).toBe('Todavía no hay gastos.');

    for (const selector of ['#presupuesto', '#monto', '#categoria', '#fecha', '#descripcion']) {
      const control = campo(contenedor, selector);

      expect(control).toBeTruthy();
      expect(contenedor.querySelector(`label[for="${control.id}"]`)).toBeTruthy();
    }
  });
});

describe('CA-18 resumen siempre visible', () => {
  it('mantiene presupuesto, registro, total y saldo en el documento', () => {
    const { contenedor } = montar();

    for (const selector of [
      '#presupuesto-actual',
      '#formulario-gasto',
      '#total-gastado',
      '#lo-que-queda',
    ]) {
      expect(campo(contenedor, selector)).toBeTruthy();
    }
  });
});

describe('CA-19 tema claro y oscuro', () => {
  it('alterna el tema con un control visible y vuelve al claro', () => {
    const { contenedor } = montar();
    const boton = campo(contenedor, '#boton-tema');

    expect(document.documentElement.dataset.tema).toBe('claro');
    expect(boton.textContent.toLowerCase()).toContain('oscuro');
    expect(boton.hidden).toBe(false);

    boton.click();

    expect(document.documentElement.dataset.tema).toBe('oscuro');
    expect(boton.textContent.toLowerCase()).toContain('claro');

    boton.click();

    expect(document.documentElement.dataset.tema).toBe('claro');
    expect(boton.textContent.toLowerCase()).toContain('oscuro');
  });
});
