# SHOOT FIRST — Fase 1 + Torre + Taller

Piedra, Papel o Tijera con alma de juego de peleas arcade. HTML5 Canvas + JavaScript, sin build.

## Jugar
Abre `index.html` con doble clic (funciona desde `file://`), o sirve la carpeta:
`python -m http.server 8000` → http://localhost:8000

**Controles:** `1` `2` `3` o clic para elegir · flechas + `Enter` en menús · `Esc` pausa/volver · `Q`/`E` pestañas del Taller · `R` otro rival en Combate rápido.

## Qué incluye
- Online 1 vs 1 con código de sala; combate vs IA: Medio / Difícil (Markov) / Ultra Leyenda (ensamble de predictores), reloj de 20 s, 3 faltas = punto al rival, Bo3/Bo5/Bo7.
- Coreografía por choque: Piedra rompe Tijera (chispas + esquirlas), Papel envuelve Piedra (ondas expansivas), Tijera corta Papel (tajo en cámara lenta), Empate (orbe + rayos + repulsión). Hitstop, impact frames, temblor, zoom, cámara lenta en el punto decisivo.
- Modo Torre: 7 pisos con escenario, diálogo, IA y desbloqueos propios; el Titán gana gemas por ronda (primero a 5).
- Taller: piel/material, color, tatuaje 16×16 (lápiz, borrador, 11 tintas, 4 sellos) proyectado sobre el dorso, muñequeras y relojes; y los cosméticos de la marca: esmaltes (turquesa, coral, mantequilla, lavanda, holográfico), anillos (plata, acrílico, de humor, sello dorado), pulseras de la amistad (trenza, cuentas, scrunchie), mangas (arremangada, sudadera, varsity) y estelas de impacto (estrellas, confeti, rayos menta). Se pintan sobre los 132 frames con el mapa de zonas `HC.SPRITE_ZONES` que genera `build_hand_atlas.py`. Guardado automático (localStorage).
- Música y SFX sintetizados en tiempo real (WebAudio). Para usar pistas propias: `HC.Audio.musicFiles.battle = 'audio/battle.mp3'` (menu, battle, boss, tower).

## Móvil
- Se juega en horizontal y ocupa toda la pantalla respetando el notch y la barra de inicio (áreas seguras).
- **Android / escritorio:** al tocar "PULSA PARA EMPEZAR" pasa a pantalla completa y bloquea la orientación
  horizontal (Ajustes → PANTALLA → PANTALLA COMPLETA para desactivarlo).
- **iPhone:** Safari no permite pantalla completa en páginas; desde Compartir → "Añadir a pantalla de inicio" se abre
  como app, a pantalla completa y en horizontal (`manifest.webmanifest`, `icons/`).
- Botón de pausa en pantalla durante la batalla; el sonido se pausa al salir de la app.
- Rendimiento: degradados tramados, texturas y textos se dibujan una vez en caché (`ui.js` `cached`, `font.js` `textCache`).

## Online (salas privadas con código de un solo uso)
**Juega en:** https://thonyjim.github.io/shoot-first-play/ → **ONLINE**.
- **Crear sala:** sale un código de 6 caracteres (sin 0/O ni 1/I). Vale **10 minutos** y para **un solo** invitado:
  en cuanto alguien entra, el código deja de servir. Puedes copiar el código o el enlace `?sala=CÓDIGO`.
- **Unirse:** escribe o pega el código (teclado, Ctrl+V o el teclado en pantalla), o abre el enlace de invitación.
- La partida usa el formato del anfitrión (Ajustes → formato) y la regla de faltas por tiempo para los dos.
- **Juego limpio:** cada jugada viaja primero como huella (hash + número secreto) y solo se revela cuando
  los dos han elegido, así que nadie puede esperar a ver la tuya para contraatacar.
- **Técnica:** WebRTC punto a punto con [PeerJS](https://peerjs.com) (MIT, `js/vendor/peerjs.min.js`); el emparejamiento
  usa el servidor gratuito de PeerJS (`0.peerjs.com`). Sin servidor propio: funciona en GitHub Pages.
  En algunas redes muy cerradas (NAT simétrico, ciertas redes de empresa o datos móviles) WebRTC no conecta sin un
  servidor TURN; si pasa, prueba otra red.
- **Publicar cambios:** `bash tools/deploy_pages.sh` (desde la raíz) sube `game/` al repo público `ThonyJim/shoot-first-play`.

## Arte de manos (132 frames, 22 animaciones)
Las 4 hojas de `../Documents/frames*.png` están redibujadas en pixel en `art/frames/` (`python ../tools/pixelate_sheets.py`)
y empaquetadas en `art/hands.png` + `js/sprites.js` (`python ../tools/build_hand_atlas.py`; requiere `pip install pillow numpy`).
`HC.Hand.play(mano, 'animacion')` reproduce cualquier animación; las poses antiguas (`idle1`, `pump_up`, `rock`, `claw`...) son alias.
Dónde se usan: intro del jugador = hoja 3 completa; intro del rival = entrada + amenaza de la hoja 4; espera de combate = `fist_idle`;
cuenta y lanzamiento = hoja 1; cartas = `<jugada>_idle` (hoja 2); pantalla VS = `<jugada>_entrance`; final = `intro_squeeze` + `intro_power_flex`;
taller = lanzamiento completo y amenaza + power flex.

## Efectos pixelfx (prototipo)
Los cuatro choques usan efectos de [pixelfx](https://github.com/patch-gg/pixelfx) (MIT), copiado en `../vendor/pixelfx`:
Piedra = `cartoon-pow` + `crit-hit` (coral) · Papel = `feather-burst` como hojas de papel (oro) ·
Tijera = `double-slash`, la X se cierra sobre la mano en el impacto (turquesa) · Empate = `parry` (lavanda).
`js/pfx-lib.js` es un bundle generado (funciona desde `file://`); `js/pfx.js` los dibuja con la línea de marca
(sin brillo blanco, luz caliente → color de la paleta, contorno tinta). **F8** alterna pixelfx / efectos originales.
- Ver un efecto antes de meterlo: `node ../tools/pfx/preview.mjs critHit '{"palette":[...]}'`
- Añadir efectos: impórtalos en `../tools/pfx/entry.js` y regenera con `node ../tools/pfx/build.mjs`
  (la primera vez: `cd ../vendor/pixelfx && npm install`).

## Estructura
`js/core.js` motor · `hand.js`/`handsprite.js` manos · `vfx.js` efectos · `stage.js` escenarios · `ui.js` interfaz · `ai.js` IA · `audio.js` sonido · `data.js` rivales, catálogo, textos, guardado · `scenes/` pantallas.

## Logo
El logo definitivo es `logos/logo-final.webp`. Para regenerar sus versiones pixel (póster 202×270, wordmark L/M/S)
y `game/js/logo.js`, ejecuta:

    python tools/extract_logo_final.py

## Línea gráfica (v0.4): `../brand/`
"90s Daylight Arcade Pop": tokens de `brand/tokens.json` en `js/ui.js` (`HC.COL`, `HC.MOVE`); UI kit de `brand/ui-kit.png`
(botones 3D tramados, cintas, modales, cartas, LCD, estrellas, racha, VS). Historial: `docs/identidad-visual.md`. Paleta en `game/js/ui.js` (`HC.COL`). Texto display con la receta del logo:
`HC.UI.title()`. Motivos: `HC.UI.sparkle()`, `HC.UI.rays()`, `HC.UI.banner()`.
