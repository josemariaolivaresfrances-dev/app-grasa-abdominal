# Core Fit

App web gratuita para entrenar en el gimnasio y perder grasa: rutinas de fuerza con versiones por nivel, tablas de ejercicios, temporizador de intervalos y de descanso, registro de series con sugerencia de subir carga, pasos diarios, medidas de peso y cintura, calculadora de calorías, catálogo de 30 ejercicios de abdomen y core, sesión guiada de abdomen de 30 minutos sin material y un plan de comida barato sin cocinar para Países Bajos.

Funciona sin cuenta y sin internet una vez instalada. Los datos se guardan solo en el móvil.

## Instalar en el móvil
- **Android (Chrome):** abre la web y pulsa «Instalar app» (o menú ⋮ › «Añadir a pantalla de inicio»).
- **iPhone (Safari):** abre la web y pulsa Compartir › «Añadir a pantalla de inicio».

Aviso: la app es orientativa y no sustituye a un médico o dietista.

## Pruebas automáticas
`tests/apps.test.cjs` abre cada app (gym, En forma, boxeo, baile y panel) en un móvil simulado y comprueba que no hay errores, que aguanta datos rotos, que las copias de seguridad se guardan y restauran, y que lo básico funciona. GitHub las ejecuta solo en cada cambio (pestaña **Actions**). En local: `npm install && npx playwright install chromium && npm test`.
