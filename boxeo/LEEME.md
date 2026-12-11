# Sombra de boxeo (v1, 11-12-2026)

App web gratuita (PWA) para hacer sombra de boxeo con un muñeco 3D que enseña cada golpe y cada defensa.

- `index.html`: TODA la app (HTML + CSS + JavaScript puro). Sin librerías, sin React, sin compilar, sin claves de API.
- `sw.js`: funciona sin internet. Sube `VERSION` en cada cambio.
- `manifest.webmanifest` + iconos: para instalarla en el móvil.
- Datos solo en el móvil (localStorage, claves `bx_hechas`, `bx_sem`, `bx_plan`).

Contenido: Sombra A (sencilla) y Sombra B (combo avanzado), en orden calentamiento → técnica → asaltos → vuelta a la calma. Sesión guiada por voz en español con campana y temporizador.
