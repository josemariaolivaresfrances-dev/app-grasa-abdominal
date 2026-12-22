# Sombra de boxeo (v2, 12-12-2026)

App web gratuita (PWA) para hacer sombra de boxeo con un muñeco 3D que enseña cada golpe y cada defensa.

- `index.html`: TODA la app (HTML + CSS + JavaScript puro). Sin librerías, sin React, sin compilar, sin claves de API.
- `sw.js`: funciona sin internet. Sube `VERSION` en cada cambio.
- `manifest.webmanifest` + iconos: para instalarla en el móvil.
- Datos solo en el móvil (localStorage, claves `bx_hechas`, `bx_sem`, `bx_semdesde`, `bx_plan`, `bx_ajustes`). Los datos rotos se limpian al leerlos (`sanear`), y hay copia de seguridad en archivo .json (Guardar / Restaurar copia).

Contenido: Sombra A (sencilla) y Sombra B (combo avanzado), en orden calentamiento → técnica → asaltos → vuelta a la calma. Sesión guiada por voz en español con campana y temporizador.

v2.1 (22-12-2026): botones de 44 px como mínimo y letra más grande (mín. 13 px) para usarla sudando.

v2: pausa real en la sesión (para reloj y voz), botón Anterior, cuenta atrás 3-2-1 al final del descanso, pantalla encendida al volver a la app, combos al azar, ajustes (descanso, ritmo, voz, zurdo), racha/sesiones/minutos, aviso para subir de nivel y «Asaltos libres».
