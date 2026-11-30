import {
  CATEGORIAS,
  calcularDisponible,
  calcularTotal,
  cargarEstado,
  cargarTema,
  crearGasto,
  guardarEstado,
  guardarTema,
  normalizarFechaIso,
  validarFechaGasto,
  validarMontoGasto,
  validarPresupuesto,
} from './modelo.js';
import { formatearCOP, formatearFechaLarga } from './formato.js';
import './estilos.css';

const ETIQUETA_TEMA_OSCURO = 'Tema oscuro';
const ETIQUETA_TEMA_CLARO = 'Tema claro';

function crearPlantilla() {
  const opcionesCategoria = CATEGORIAS.map(
    (categoria) => `<option value="${categoria}">${categoria}</option>`,
  ).join('');

  return `
    <header class="cabecera">
      <div class="cabecera-texto">
        <h1 class="titulo-app">Control de gastos</h1>
        <p class="subtitulo">Anota en qué se va tu dinero y mira cuánto te queda del mes.</p>
      </div>
      <button type="button" id="boton-tema" class="boton boton-tema">Tema oscuro</button>
    </header>

    <main class="contenido">
      <section class="resumen" aria-label="Resumen del mes">
        <article class="tarjeta resumen-item">
          <h2 class="resumen-titulo">Total gastado</h2>
          <p id="total-gastado" class="resumen-monto">$ 0</p>
        </article>
        <article class="tarjeta resumen-item">
          <h2 class="resumen-titulo">Te queda</h2>
          <p id="lo-que-queda" class="resumen-monto">$ 0</p>
        </article>
      </section>

      <div class="columnas">
        <section class="tarjeta" aria-labelledby="titulo-presupuesto">
          <h2 id="titulo-presupuesto">Presupuesto mensual</h2>
          <p class="monto-destacado">
            <span class="etiqueta-monto">Tu presupuesto</span>
            <span id="presupuesto-actual" class="monto-presupuesto">$ 0</span>
          </p>
          <form id="formulario-presupuesto" class="formulario" novalidate>
            <label for="presupuesto">Presupuesto del mes (COP)</label>
            <input
              id="presupuesto"
              name="presupuesto"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="Ej. 500000"
            />
            <button type="submit" class="boton boton-primario">Guardar presupuesto</button>
            <p id="error-presupuesto" class="mensaje mensaje-error" role="alert" hidden></p>
          </form>
        </section>

        <section class="tarjeta" aria-labelledby="titulo-registro">
          <h2 id="titulo-registro">Registrar un gasto</h2>
          <form id="formulario-gasto" class="formulario" novalidate>
            <div class="campo">
              <label for="monto">Monto del gasto (COP)</label>
              <input
                id="monto"
                name="monto"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                placeholder="Ej. 25000"
              />
            </div>

            <div class="campo">
              <label for="categoria">Categoría</label>
              <select id="categoria" name="categoria">
                ${opcionesCategoria}
              </select>
            </div>

            <div class="campo">
              <label for="fecha">Fecha</label>
              <input id="fecha" name="fecha" type="date" />
            </div>

            <div class="campo">
              <label for="descripcion">Descripción (opcional)</label>
              <input
                id="descripcion"
                name="descripcion"
                type="text"
                maxlength="120"
                autocomplete="off"
                placeholder="Ej. Almuerzo"
              />
            </div>

            <button type="submit" class="boton boton-primario">Agregar gasto</button>
            <p id="error-gasto" class="mensaje mensaje-error" role="alert" hidden></p>
            <p id="alerta-gasto" class="mensaje mensaje-alerta" role="alert" hidden></p>
          </form>
        </section>
      </div>

      <section class="tarjeta" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista">Gastos del mes</h2>
        <p id="lista-vacia" class="estado-vacio">Todavía no hay gastos.</p>
        <ul id="lista-gastos" class="lista-gastos"></ul>
      </section>
    </main>
  `;
}

function crearObtenerHoy(hoy) {
  if (typeof hoy === 'function') {
    return () => normalizarFechaIso(hoy());
  }

  if (hoy !== undefined && hoy !== null && hoy !== '') {
    return () => normalizarFechaIso(hoy);
  }

  return () => normalizarFechaIso(new Date());
}

function alternarTema(tema) {
  return tema === 'oscuro' ? 'claro' : 'oscuro';
}

export function renderizarApp(contenedor, opciones = {}) {
  const almacenamiento = opciones.almacenamiento ?? window.localStorage;
  const confirmar = opciones.confirmar ?? ((mensaje) => window.confirm(mensaje));
  const obtenerHoy = crearObtenerHoy(opciones.hoy);

  let estado = cargarEstado(almacenamiento);
  let tema = cargarTema(almacenamiento);

  contenedor.innerHTML = crearPlantilla();

  const formularioPresupuesto = contenedor.querySelector('#formulario-presupuesto');
  const campoPresupuesto = contenedor.querySelector('#presupuesto');
  const presupuestoActual = contenedor.querySelector('#presupuesto-actual');
  const errorPresupuesto = contenedor.querySelector('#error-presupuesto');

  const formularioGasto = contenedor.querySelector('#formulario-gasto');
  const campoMonto = contenedor.querySelector('#monto');
  const campoCategoria = contenedor.querySelector('#categoria');
  const campoFecha = contenedor.querySelector('#fecha');
  const campoDescripcion = contenedor.querySelector('#descripcion');
  const errorGasto = contenedor.querySelector('#error-gasto');
  const alertaGasto = contenedor.querySelector('#alerta-gasto');

  const totalGastado = contenedor.querySelector('#total-gastado');
  const loQueQueda = contenedor.querySelector('#lo-que-queda');

  const listaGastos = contenedor.querySelector('#lista-gastos');
  const listaVacia = contenedor.querySelector('#lista-vacia');

  const botonTema = contenedor.querySelector('#boton-tema');

  campoFecha.max = obtenerHoy();

  function aplicarTema() {
    const esOscuro = tema === 'oscuro';

    document.documentElement.dataset.tema = tema;
    botonTema.textContent = esOscuro ? ETIQUETA_TEMA_CLARO : ETIQUETA_TEMA_OSCURO;
    botonTema.setAttribute('aria-pressed', String(esOscuro));
    botonTema.setAttribute(
      'aria-label',
      esOscuro ? 'Cambiar al tema claro' : 'Cambiar al tema oscuro',
    );
  }

  function mostrarMensaje(elemento, mensaje) {
    elemento.textContent = mensaje;
    elemento.hidden = false;
  }

  function ocultarMensaje(elemento) {
    elemento.textContent = '';
    elemento.hidden = true;
  }

  function crearElementoGasto(gasto) {
    const item = document.createElement('li');
    item.className = 'gasto';
    item.dataset.id = gasto.id;

    const datos = document.createElement('div');
    datos.className = 'gasto-datos';

    if (gasto.descripcion !== '') {
      const descripcion = document.createElement('p');
      descripcion.className = 'gasto-descripcion';
      descripcion.textContent = gasto.descripcion;
      datos.append(descripcion);
    }

    const detalle = document.createElement('p');
    detalle.className = 'gasto-detalle';

    const categoria = document.createElement('span');
    categoria.className = 'gasto-categoria';
    categoria.textContent = gasto.categoria;

    const fecha = document.createElement('span');
    fecha.className = 'gasto-fecha';
    fecha.textContent = formatearFechaLarga(gasto.fecha);

    detalle.append(categoria, fecha);
    datos.append(detalle);

    const acciones = document.createElement('div');
    acciones.className = 'gasto-acciones';

    const monto = document.createElement('p');
    monto.className = 'gasto-monto';
    monto.textContent = formatearCOP(gasto.monto);

    const eliminar = document.createElement('button');
    eliminar.type = 'button';
    eliminar.className = 'boton boton-eliminar';
    eliminar.textContent = 'Eliminar';
    eliminar.setAttribute(
      'aria-label',
      `Eliminar gasto de ${formatearCOP(gasto.monto)}`,
    );
    eliminar.addEventListener('click', () => {
      const mensaje = gasto.descripcion
        ? `¿Eliminar el gasto «${gasto.descripcion}»? Esta acción no se puede deshacer.`
        : `¿Eliminar el gasto de ${formatearCOP(gasto.monto)}? Esta acción no se puede deshacer.`;

      if (!confirmar(mensaje)) {
        return;
      }

      estado = {
        ...estado,
        gastos: estado.gastos.filter((guardado) => guardado.id !== gasto.id),
      };
      guardarEstado(almacenamiento, estado);
      ocultarMensaje(alertaGasto);
      actualizarPantalla();
    });

    acciones.append(monto, eliminar);
    item.append(datos, acciones);

    return item;
  }

  function renderizarLista() {
    listaGastos.replaceChildren();

    const gastos = [...estado.gastos].reverse();

    for (const gasto of gastos) {
      listaGastos.append(crearElementoGasto(gasto));
    }

    const vacia = gastos.length === 0;

    listaVacia.hidden = !vacia;
    listaGastos.hidden = vacia;
  }

  function actualizarPantalla() {
    const total = calcularTotal(estado.gastos);
    const disponible = calcularDisponible(estado.presupuesto, estado.gastos);

    presupuestoActual.textContent = formatearCOP(estado.presupuesto);
    totalGastado.textContent = formatearCOP(total);
    loQueQueda.textContent = formatearCOP(disponible);
    loQueQueda.classList.toggle('negativo', disponible < 0);

    renderizarLista();
  }

  formularioPresupuesto.addEventListener('submit', (evento) => {
    evento.preventDefault();
    ocultarMensaje(errorPresupuesto);

    const resultado = validarPresupuesto(campoPresupuesto.value);

    if (!resultado.valido) {
      mostrarMensaje(errorPresupuesto, resultado.error);
      return;
    }

    estado = { ...estado, presupuesto: resultado.valor };
    guardarEstado(almacenamiento, estado);
    campoPresupuesto.value = String(resultado.valor);
    ocultarMensaje(alertaGasto);
    actualizarPantalla();
  });

  formularioGasto.addEventListener('submit', (evento) => {
    evento.preventDefault();
    ocultarMensaje(errorGasto);
    ocultarMensaje(alertaGasto);

    const resultadoMonto = validarMontoGasto(campoMonto.value);

    if (!resultadoMonto.valido) {
      mostrarMensaje(errorGasto, resultadoMonto.error);
      return;
    }

    const resultadoFecha = validarFechaGasto(campoFecha.value, obtenerHoy());

    if (!resultadoFecha.valido) {
      mostrarMensaje(errorGasto, resultadoFecha.error);
      return;
    }

    const gasto = crearGasto({
      monto: resultadoMonto.valor,
      categoria: campoCategoria.value,
      fecha: resultadoFecha.valor,
      descripcion: campoDescripcion.value,
    });

    estado = { ...estado, gastos: [...estado.gastos, gasto] };
    guardarEstado(almacenamiento, estado);

    formularioGasto.reset();
    campoFecha.max = obtenerHoy();
    actualizarPantalla();
    campoMonto.focus();

    if (calcularTotal(estado.gastos) > estado.presupuesto) {
      mostrarMensaje(
        alertaGasto,
        '¡Superaste el presupuesto mensual! El gasto se guardó de todos modos.',
      );
    }
  });

  botonTema.addEventListener('click', () => {
    tema = alternarTema(tema);
    guardarTema(almacenamiento, tema);
    aplicarTema();
  });

  aplicarTema();
  actualizarPantalla();
}

const contenedor = document.querySelector('#app');

if (contenedor) {
  renderizarApp(contenedor);
}
