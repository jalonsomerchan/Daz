# Daz · Furia de Tasmania

Plataformas de acción para navegador en español. Versión jugable en desarrollo.

## Ejecutar

Con Node 24, ejecuta `npm ci` y luego `npm run dev -- --host 127.0.0.1 --port 5176`. Abre la dirección que muestre Vite. El juego conserva el progreso en IndexedDB por origen. Cambiar de puerto, dominio o navegador crea un perfil distinto.

## Jugar

| Acción | Teclado | Mando estándar |
|---|---|---|
| Movimiento | Flechas izquierda y derecha | Stick izquierdo o cruceta |
| Deslizar | Abajo al correr | Abajo |
| Salto y doble salto | Espacio | A |
| Disparar | X | X o RT |
| Apuntar arriba | ↑ | Stick o cruceta arriba |
| Diagonal | ↑ + ← o → | Stick o cruceta en diagonal |
| Giro | C | B |
| Impulso en el aire | Mayús izquierda | RB |
| Cambiar munición | Z o números del 1 al 8 | Y |
| Pausa | Escape | Start |

En el aire también puedes apuntar hacia abajo o en diagonal descendente. En pantalla táctil arrastra el botón de disparo hacia arriba o en diagonal, o mantén pulsada la flecha de apuntar. La doble flecha sirve para saltar.

Suelta el salto para acortarlo. Salta sobre los robots o gira para romper cajas y desviar disparos. Las banderas guardan la partida. Sigue las flechas de los pozos y explora los túneles de doble entrada. Hay tres cristales por nivel detrás de las cajas de los ramales sin salida. El portal azul termina la etapa. Los jefes se protegen en azul, avisan en rojo y reciben daño al recuperar su color. Los botones de la esquina superior derecha abren los ajustes y silencian el juego.

En el mapa de campaña, pulsa 15 veces seguidas una misma etapa bloqueada para abrirla. La siguiente pulsación inicia la etapa. Al seleccionar otra etapa o cambiar de mundo, el contador vuelve a cero. El desbloqueo se guarda en este navegador. Superar una etapa abierta así da acceso a la siguiente sin dar por completadas las anteriores. El contrarreloj sigue reservado a las etapas superadas.

Algunos robots cambian a naranja justo antes de atacar. El rinoceronte fija el destino al preparar la carga. Si te apartas después, no corregirá la trayectoria. El mortero dispara en parábola y el caracol retrocede después de disparar.

[Encuentro en el bosque](docs/bosque.png) · [Comparativa de los diez mundos](docs/contraste.png)

## Edición

- Cada archivo de `src/levels` define una etapa. Los índices empiezan en cero. Cada sexto archivo es una arena. El campo `legacySlots` conserva la numeración de los objetos de las partidas anteriores.
- Cada terna de `junctions` especifica el sector de entrada, el tipo de sala y la anchura en tiles. U y D conectan tres plantas con cambios de sentido. A y V conectan dos alturas. L y R añaden un túnel con cristal en el extremo izquierdo o derecho. B comunica las dos rutas y contiene suministros. Cada nivel debe tener tres salas de tipo L o R en total.
- Los dos índices de `bridges` sitúan rutas elevadas sobre dos sectores consecutivos. Evita cruzar una sala vertical con estas rutas. Las pruebas verifican los saltos y la separación respecto a la ruta inferior.
- En `src/maps.ts`, cada letra de la ruta elige una secuencia editable de plataformas. Cada terna define ancho, subida y hueco anterior en tiles de 24 px. La altura de partida es 100. Phaser construye la capa de colisión en memoria.
- Los sectores r, b, s, c, t, u, d, f, g, e, l y a corresponden a carrera, bifurcación, muelle, combate, túnel, ascenso, descenso, precisión, trampas, galería, ascensor y recta.
- Los JSON de `src/worlds` se relacionan por índice con bg y ground de `public`. Daz y los robots usan atlas de 4 × 4 con celdas de 64 px. Cada carpeta de `public/art` contiene las texturas de terreno, columnas, plataformas y objetos de un mundo. `src/scenery.ts` coloca estas piezas sobre la geometría de colisión y reutiliza imágenes cerca de la cámara. [Vista de los diez mundos](docs/materiales.png).
- `src/weapons.ts` configura daño, intervalo en milisegundos, capacidad, color y comportamiento. La munición básica tiene capacidad cero y uso ilimitado. El motor de proyectiles está en `src/game.ts`.
- Los atlas `public/land.png` y `public/air.png` contienen ocho modelos de dos fotogramas cada uno. En `src/enemies.ts`, `encounter` elige enemigos según el mundo y el espacio disponible, `advance` gobierna los ataques y `patrolBounds` comprueba suelos, paredes y techos. Las trayectorias de los jefes se configuran en `src/bosses.ts` y los peligros en `src/hazards.ts`.

## Pruebas y publicación

1. Ejecuta `npm test` y `npm run lint`.
2. Con Vite activo en el puerto 5176, ejecuta `npm run test:browser`. Se requiere Chromium de Playwright. La variable URL permite usar otro puerto. Las pruebas de interacción cubren el desbloqueo persistente y una incursión en un túnel. El ensayo de escenas coloca al jugador en cada portal y aplica daño directamente en las ventanas vulnerables de cada jefe. No mide duración ni comprueba una partida completa.
3. Ejecuta `npm run build` y `npm run preview -- --host 127.0.0.1 --port 4179`. Ejecuta `node tests/offline.mjs` en otra terminal. La PWA espera a que se cierren las pestañas anteriores para activar una actualización.
4. El flujo de GitHub Actions publica dist al actualizar master. En el repositorio de destino, configura Pages con GitHub Actions y el dominio daz.alon.one. El DNS debe apuntar al alojamiento de Pages. El archivo public/CNAME viaja con la compilación.

## Límites de esta versión

Los recorridos combinan sectores compartidos. Falta validar la campaña completa con jugadores y ajustar la duración, los saltos y la dificultad. Los robots del atlas original y los jefes reutilizan un fotograma por modelo con movimiento, destellos y efectos. Los peligros y la decoración representan parcialmente los temas previstos. La versión incluye efectos de sonido sin pista musical. Pendientes las pruebas en Steam Deck, mandos físicos y móviles reales.
