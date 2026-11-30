# Control de gastos

## Propósito
Aplicación web para que estudiantes universitarios anoten los gastos del mes y vean cuánto les queda del presupuesto mensual.

## Dónde está la información
- Contexto del producto: `docs/01-contexto.md`
- Qué construir, reglas de negocio y criterios de aceptación: `SPEC.md`
- No dupliques esas reglas aquí: léelas antes de implementar.

## Stack
- HTML, CSS y JavaScript vanilla (ES modules) sobre Vite.
- Tests con Vitest en entorno jsdom.
- Sin dependencias nuevas: solo `vite`, `vitest` y `jsdom`. Nada de frameworks de UI.

## Comandos
- Ejecutar: `npm run dev`
- Probar: `npm test`
- Compilar: `npm run build`

## Límites
- No editar `SPEC.md`, `docs/`, `plantillas/` ni `README.md`.
- No añadir backend, servidor, base de datos, login, gráficas ni conexión con bancos.
- No inventar requisitos: si falta un dato, pregunta antes de asumir.

## Reglas
- Todo texto visible en español y todo monto en COP con el formato de `SPEC.md`.
- Cada comportamiento nuevo lleva su test en `src/*.test.js`; no dejar tests `skip` ni `todo`.
- Los tests no dependen de la fecha real: inyecta o simula la fecha para los casos de fecha futura y fecha del día.
- Inserta datos escritos por la persona con `textContent`/`createElement`, nunca dentro de `innerHTML`.
- El código de la app va en `src/`; los estilos, en archivos CSS importados, sin estilos inline repetidos.

## Definición de terminado
- `npm test` y `npm run build` terminan sin errores.
- Se verificaron en el navegador los CA de `SPEC.md`, incluidos 375 px, 1280 px y ambos temas, sin desplazamiento horizontal.
