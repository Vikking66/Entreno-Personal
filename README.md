# Entreno

App web instalable en el iPhone para registrar los entrenos. Los datos se guardan solo en el móvil.

- `data.js`: la rutina y las explicaciones de cada ejercicio.
- `figura3d.js` y `modelo.js`: la persona en 3D y sus movimientos (generados).
- `fuente/`: código para regenerarlos. `crear_modelo.py` construye el cuerpo a partir de la malla de MakeHuman; `manos.py` calcula después cómo se cierran los dedos y lo añade a `modelo.js`; `npx esbuild fuente/src/figura3d.js --bundle --format=iife --minify --outfile=figura3d.js` empaqueta el motor (necesita `three`).

Al publicar cambios, sube el número de versión de `sw.js`.

Créditos: malla base y esqueleto de [MakeHuman](http://www.makehumancommunity.org) (CC0); motor 3D [three.js](https://threejs.org) (MIT).
