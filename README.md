# SHOOT FIRST — Fase 1 + Torre + Taller

Piedra, Papel o Tijera con alma de juego de peleas arcade. HTML5 Canvas + JavaScript, sin build.

## Jugar
Abre `index.html` con doble clic (funciona desde `file://`), o sirve la carpeta:
`python -m http.server 8000` → http://localhost:8000

**Controles:** `1` `2` `3` o clic para elegir · flechas + `Enter` en menús · `Esc` pausa/volver · `Q`/`E` pestañas del Taller · `R` otro rival en Combate rápido.

## Qué incluye
- Combate vs IA: Medio / Difícil (Markov) / Ultra Leyenda (ensamble de predictores), reloj de 20 s, 3 faltas = punto al rival, Bo3/Bo5/Bo7.
- Coreografía por choque: Piedra rompe Tijera (chispas + esquirlas), Papel envuelve Piedra (ondas expansivas), Tijera corta Papel (tajo en cámara lenta), Empate (orbe + rayos + repulsión). Hitstop, impact frames, temblor, zoom, cámara lenta en el punto decisivo.
- Modo Torre: 7 pisos con escenario, diálogo, IA y desbloqueos propios; el Titán gana gemas por ronda (primero a 5).
- Taller: piel/material, color, tatuaje 16×16 (lápiz, borrador, 11 tintas, 4 sellos) proyectado sobre el dorso, muñequeras y relojes; y los cosméticos de la marca: esmaltes (turquesa, coral, mantequilla, lavanda, holográfico), anillos (plata, acrílico, de humor, sello dorado), pulseras de la amistad (trenza, cuentas, scrunchie), mangas (arremangada, sudadera, varsity) y estelas de impacto (estrellas, confeti, rayos menta). Se pintan sobre los 132 frames con el mapa de zonas `HC.SPRITE_ZONES` que genera `build_hand_atlas.py`. Guardado automático (localStorage).
- Música y SFX sintetizados en tiempo real (WebAudio). Para usar pistas propias: `HC.Audio.musicFiles.battle = 'audio/battle.mp3'` (menu, battle, boss, tower).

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
