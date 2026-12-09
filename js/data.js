/* SHOOT FIRST — data: watches, catalog, rivals, strings, save */
window.HC = window.HC || {};
(function (HC) {
  // ---------- watches (parody names, per GDD) ----------
  HC.WATCHES = {
    kasio: { strap: 'band_black', bezel: 'iron', dial: 'lcd', fw: 3.4, fh: 3.6, round: 0.8, w: 0, digital: true },
    gcrash: { strap: 'band_black', bezel: 'band_red', dial: 'black', fw: 4.4, fh: 4.8, round: 2.2, w: 1, digital: true },
    rollexx: { strap: 'goldarmor', links: true, bezel: 'dorado', dial: 'dial_green', fw: 3.8, fh: 4.4, round: 3.6, w: 0.5, glint: true, hand: 'white' },
    nautiluz: { strap: 'silver', links: true, bezel: 'silver', dial: 'dial_blue', fw: 3.8, fh: 4.4, round: 1.6, w: 0.5, glint: true, grid: true, hand: 'white' },
    audemar: { strap: 'iron', links: true, bezel: 'silver', dial: 'dial_blue', fw: 4, fh: 4.4, round: 1.0, w: 0.5, glint: true, grid: true, hand: 'white' },
    kasio_plata: { strap: 'silver', links: true, bezel: 'silver', dial: 'lcd', fw: 3.6, fh: 3.8, round: 0.8, w: 0, digital: true },
    gcrash_oro: { strap: 'goldarmor', bezel: 'dorado', dial: 'black', fw: 4.4, fh: 4.8, round: 2.2, w: 1, digital: true },
    patekreal: { strap: 'leather', bezel: 'dorado', dial: 'dial_white', fw: 3.8, fh: 4.4, round: 3.6, w: 0.3, glint: true, hand: 'black' },
  };

  // ---------- catalog for the workshop ----------
  const N = (es, en) => ({ es, en });
  HC.CATALOG = {
    base: [
      { id: 'standard', name: N('PIEL', 'SKIN') },
      { id: 'laton', name: N('GUANTELETE LATÓN', 'BRASS GAUNTLET'), unlock: 'laton' },
      { id: 'robot', name: N('ROBÓTICA', 'ROBOTIC'), unlock: 'mark99' },
      { id: 'mark99', name: N('ARMADURA MARK', 'MARK ARMOR'), unlock: 'mark99' },
      { id: 'esqueleto', name: N('HUESO', 'BONE'), unlock: 'bolo' },
      { id: 'titan', name: N('GUANTELETE CÓSMICO', 'COSMIC GAUNTLET'), unlock: 'titan' },
    ],
    tone: [
      { id: 'natural', name: N('ORIGINAL', 'ORIGINAL') },
      { id: 'claro', name: N('CLARO', 'LIGHT') },
      { id: 'medio', name: N('MEDIO', 'MEDIUM') },
      { id: 'trigueno', name: N('TRIGUEÑO', 'TAN') },
      { id: 'oscuro', name: N('OSCURO', 'DARK') },
      { id: 'profundo', name: N('PROFUNDO', 'DEEP') },
      { id: 'neon', name: N('AZUL NEÓN', 'NEON BLUE'), unlock: 'artista' },
      { id: 'dorado', name: N('DORADO METÁLICO', 'METALLIC GOLD'), unlock: 'relojero' },
      { id: 'alien', name: N('VERDE ALIEN', 'ALIEN GREEN'), unlock: 'mark99' },
      { id: 'retro', name: N('MONOCROMO RETRO', 'RETRO MONO'), unlock: 'titan' },
    ],
    // brand-guide §5: polishes, rings, friendship bracelets, sleeves, impact trails
    nails: [
      { id: 'natural', v: { style: 'natural' }, name: N('SIN PINTAR', 'BARE') },
      { id: 'turquesa', v: { style: 'solid', color: 'turquesa' }, name: N('TURQUESA RETRO', 'RETRO TURQUOISE') },
      { id: 'coral', v: { style: 'solid', color: 'coral' }, name: N('CORAL GOLPE', 'PUNCH CORAL') },
      { id: 'mantequilla', v: { style: 'solid', color: 'mantequilla' }, name: N('MANTEQUILLA', 'BUTTER') },
      { id: 'lavanda', v: { style: 'solid', color: 'lavanda' }, name: N('LAVANDA', 'LAVENDER'), unlock: 'q3' },
      { id: 'holo', v: { style: 'holo' }, name: N('HOLOGRÁFICO', 'HOLOGRAPHIC'), unlock: 'q10' },
      { id: 'rojo', v: { style: 'solid', color: 'rojo' }, name: N('ROJO', 'RED') },
      { id: 'rosa', v: { style: 'solid', color: 'rosa' }, name: N('ROSA', 'PINK') },
      { id: 'morado', v: { style: 'solid', color: 'morado' }, name: N('MORADO', 'PURPLE') },
      { id: 'cian', v: { style: 'solid', color: 'cian' }, name: N('CIAN', 'CYAN') },
      { id: 'amarillo', v: { style: 'solid', color: 'amarillo' }, name: N('AMARILLO', 'YELLOW') },
      { id: 'verde', v: { style: 'solid', color: 'verde' }, name: N('VERDE', 'GREEN') },
      { id: 'grad1', v: { style: 'gradient', color: 'rosa', color2: 'cian' }, name: N('DEGRADADO ATARDECER', 'SUNSET FADE') },
      { id: 'grad2', v: { style: 'gradient', color: 'morado', color2: 'amarillo' }, name: N('DEGRADADO GALAXIA', 'GALAXY FADE') },
      { id: 'goth', v: { style: 'goth' }, name: N('NEGRO GÓTICO', 'GOTHIC BLACK') },
    ],
    ring: [
      { id: 'none', name: N('SIN ANILLO', 'NO RING') },
      { id: 'plata', name: N('ANILLO DE PLATA', 'SILVER RING') },
      { id: 'acrilico', name: N('ACRÍLICO PASTEL', 'PASTEL ACRYLIC') },
      { id: 'humor', name: N('ANILLO DE HUMOR', 'MOOD RING'), unlock: 'q3' },
      { id: 'oro', name: N('SELLO DORADO ARCADE', 'GOLD ARCADE SIGNET'), unlock: 'q10' },
    ],
    bracelet: [
      { id: 'none', name: N('NADA', 'NONE') },
      { id: 'trenza', name: N('TRENZA DE LA AMISTAD', 'FRIENDSHIP BRAID') },
      { id: 'cuentas', name: N('CUENTAS DE PLÁSTICO', 'PLASTIC BEADS') },
      { id: 'scrunchie', name: N('SCRUNCHIE PASTEL', 'PASTEL SCRUNCHIE'), unlock: 'q3' },
    ],
    sleeve: [
      { id: 'none', name: N('BRAZO LIBRE', 'BARE ARM') },
      { id: 'arremangada', name: N('MANGA ARREMANGADA', 'ROLLED SLEEVE') },
      { id: 'sudadera', name: N('SUDADERA PASTEL', 'PASTEL HOODIE') },
      { id: 'varsity', name: N('CHAQUETA VARSITY', 'VARSITY JACKET'), unlock: 'q10' },
    ],
    trail: [
      { id: 'none', name: N('SIN ESTELA', 'NO TRAIL') },
      { id: 'estrellas', name: N('ESTRELLAS', 'STARS') },
      { id: 'confeti', name: N('CONFETI', 'CONFETTI'), unlock: 'q3' },
      { id: 'rayos', name: N('RAYOS MENTA', 'MINT BOLTS'), unlock: 'q25' },
    ],
    wrist: [
      { id: 'none', name: N('NADA', 'NONE') },
      { id: 'band_red', name: N('MUÑEQUERA ROJA', 'RED SWEATBAND') },
      { id: 'band_blue', name: N('MUÑEQUERA AZUL', 'BLUE SWEATBAND') },
      { id: 'band_black', name: N('MUÑEQUERA NEGRA', 'BLACK SWEATBAND') },
      { id: 'cloth', name: N('PULSERA DE TELA', 'CLOTH BRACELET') },
      { id: 'rubber', name: N('GOMAS DE COLORES', 'RUBBER BANDS') },
      { id: 'chain', name: N('CADENA', 'CHAIN') },
      { id: 'kasio', name: N('KASIO F-91', 'KASIO F-91') },
      { id: 'gcrash', name: N('G-CRASH', 'G-CRASH') },
      { id: 'rollexx', name: N('ROLLEXX CORONA', 'ROLLEXX CORONA') },
      { id: 'nautiluz', name: N('PATÉK NAUTILUZ', 'PATÉK NAUTILUZ') },
      { id: 'audemar', name: N('AUDEMAR PIXEL', 'AUDEMAR PIXEL') },
      { id: 'rainbow', name: N('GOMA VERDE', 'GREEN BAND'), unlock: 'novato' },
      { id: 'patekreal', name: N('PATÉK REAL', 'PATÉK REAL'), unlock: 'relojero' },
      { id: 'hilos', name: N('PULSERA DE HILOS', 'FRIENDSHIP BRACELET'), unlock: 'q3' },
      { id: 'kasio_plata', name: N('KASIO PLATA', 'SILVER KASIO'), unlock: 'q10' },
      { id: 'gcrash_oro', name: N('G-CRASH ORO', 'GOLD G-CRASH'), unlock: 'q25' },
    ],
  };

  // ---------- rivals (Modo Torre) ----------
  HC.RIVALS = [
    { id: 'novato', name: N('EL NOVATO DEL BARRIO', 'THE BLOCK ROOKIE'), short: 'NOVATO', ai: 'medium', pers: 'novato', format: 3, stage: 'barrio', scale: 1,
      cos: { base: 'standard', tone: 'claro', wrist: 'rainbow', nails: { style: 'natural' }, curita: 3 },
      intro: N('¡¿Y-yo contra ti?! Bueno... ¡mi hermano dice que la piedra nunca falla!', 'M-me against you?! Well... my brother says rock never fails!'),
      win: N('¡Eh! ¡Eso no se vale! ...Revancha mañana, ¿sí?', 'Hey! No fair! ...Rematch tomorrow, okay?'),
      lose: N('¡GANÉ! ¡Se lo voy a contar a todo el barrio!', 'I WON! I\'m telling the whole block!'),
      color: '#63c74d' },
    { id: 'artista', name: N('LA ARTISTA URBANA', 'THE STREET ARTIST'), short: 'ARTISTA', ai: 'medium', pers: 'artista', format: 3, stage: 'callejon', scale: 1,
      cos: { base: 'standard', tone: 'trigueno', wrist: 'cloth', nails: { style: 'gradient', color: 'rosa', color2: 'cian' }, spray: true, rings: [1, 2] },
      intro: N('Cada partida es un mural. Tú vas a ser la mancha que tapo.', 'Every match is a mural. You\'re the stain I paint over.'),
      win: N('Hmm. Tienes estilo. Te dejo firmar mi pared.', 'Hmm. You got style. You can sign my wall.'),
      lose: N('Te faltó color, cariño.', 'You needed more color, darling.'),
      color: '#b55088' },
    { id: 'bolo', name: N('EL VETERANO "EL BOLO"', 'THE VETERAN "EL BOLO"'), short: 'EL BOLO', ai: 'hard', pers: 'bolo', format: 5, stage: 'dojo', scale: 1,
      cos: { base: 'standard', tone: 'oscuro', wrist: 'band_black', nails: { style: 'natural' }, scars: true, veins: 0.35, bandage: [30] },
      intro: N('Perdí este dedo en el 98 por jugar tijera. Desde entonces leo a la gente. Te estoy leyendo.', 'Lost this finger in \'98 playing scissors. Since then I read people. I\'m reading you.'),
      win: N('...Respeto. Hace años nadie me ganaba.', '...Respect. Nobody\'s beaten me in years.'),
      lose: N('Eres un libro abierto, chamaco.', 'You\'re an open book, kid.'),
      color: '#8b9bb4' },
    { id: 'relojero', name: N('DON RELOJERO', 'DON WATCHMAKER'), short: 'RELOJERO', ai: 'hard', pers: 'relojero', format: 5, stage: 'penthouse', scale: 1,
      cos: { base: 'standard', tone: 'claro', wrist: 'patekreal', nails: { style: 'natural' }, sleeve: true },
      intro: N('Tic, tac. Tu tiempo en esta torre se agota. El mío vale más que tu mano.', 'Tick, tock. Your time in this tower is running out. Mine costs more than your hand.'),
      win: N('Imposible... calculé cada segundo.', 'Impossible... I calculated every second.'),
      lose: N('Puntual, como siempre.', 'Punctual, as always.'),
      color: '#feae34' },
    { id: 'laton', name: N('SIR LATÓN DE LA MESA', 'SIR BRASS OF THE TABLE'), short: 'SIR LATÓN', ai: 'hard', pers: 'laton', format: 5, stage: 'castillo', scale: 1,
      cos: { base: 'laton', tone: 'claro', wrist: 'none', nails: { style: 'natural' } },
      intro: N('¡En guardia, plebeyo! Mi guantelete ha aplastado cien tijeras.', 'En garde, peasant! My gauntlet has crushed a hundred scissors.'),
      win: N('Mi honor... abollado como mi armadura.', 'My honor... dented like my armor.'),
      lose: N('¡Por la Mesa! ¡Victoria!', 'For the Table! Victory!'),
      color: '#e6b84a' },
    { id: 'mark99', name: N('UNIDAD MARK-99', 'UNIT MARK-99'), short: 'MARK-99', ai: 'hard', pers: 'mark99', format: 5, stage: 'hangar', scale: 1,
      cos: { base: 'mark99', tone: 'claro', wrist: 'none', nails: { style: 'natural' } },
      intro: N('ANALIZANDO OPONENTE... PROBABILIDAD DE VICTORIA HUMANA: 3.7%.', 'ANALYZING OPPONENT... HUMAN WIN PROBABILITY: 3.7%.'),
      win: N('ERROR. ERROR. RECALIBRANDO PROPULSORES...', 'ERROR. ERROR. RECALIBRATING THRUSTERS...'),
      lose: N('RESULTADO DENTRO DE LO PREVISTO.', 'OUTCOME WITHIN EXPECTED PARAMETERS.'),
      color: '#e43b44' },
    { id: 'titan', name: N('EL TITÁN DE LAS 5 GEMAS', 'THE 5-GEM TITAN'), short: 'TITÁN', ai: 'ultra', pers: 'titan', format: 5, stage: 'cosmos', scale: 1, boss: true,
      cos: { base: 'titan', tone: 'dorado', wrist: 'none', nails: { style: 'natural' } },
      intro: N('Con un chasquido puedo borrar tu barrio. Pero prefiero ganarte con los tres gestos sagrados.', 'With one snap I could erase your block. But I\'d rather beat you with the three sacred gestures.'),
      win: N('Imposible... la Mano Primordial... te reconoce.', 'Impossible... the Primordial Hand... recognizes you.'),
      lose: N('Inevitable.', 'Inevitable.'),
      color: '#b040ff' },
  ];
  HC.rivalById = (id) => HC.RIVALS.find(r => r.id === id);
  HC.QUICK_NAMES = ['LA SOMBRA', 'EL CHISPA', 'LA GARRA', 'EL TRUENO', 'LA NAVAJA', 'EL MURO', 'LA BRISA', 'EL CAPO'];

  // derived render cosmetics from a saved cosmetic set
  HC.renderCos = function (c) {
    const r = Object.assign({}, c);
    if (c.base === 'herida') { r.bandage = [31, 0]; r.curita = 2; r.palmBand = true; r.scars = true; }
    if (c.base === 'bolo') { r.scars = true; r.veins = Math.max(r.veins || 0, 0.3); }
    if (c.base === 'robust') { r.veins = Math.max(r.veins || 0, 0.2); }
    return r;
  };
  HC.randomCos = function () {
    const U = HC.U;
    return {
      base: 'standard',
      tone: U.pick(['natural', 'claro', 'medio', 'trigueno', 'oscuro', 'profundo']),
      wrist: U.pick(['band_red', 'band_blue', 'band_black', 'cloth', 'rubber', 'chain', 'kasio', 'gcrash', 'rollexx', 'nautiluz', 'audemar', 'none']),
      nails: U.pick(HC.CATALOG.nails).v,
      tattoo: null,
    };
  };

  // ---------- strings ----------
  HC.STR = {
    es: {
      lvl2: '¡NIVEL 2!', read_it: '¡LECTURA!', fooled: '¡TE ENGAÑÓ!', comeback: '¡REMONTADA!',
      tell_twitch: 'TIEMBLA HACIA', tell_spray: 'SPRAY DE', tell_say: 'ANUNCIA', tell_say_b: 'VOY CON {M}. EN SERIO.', tell_watch: 'TIC-TAC MARCA', tell_creak: 'CRUJE COMO', tell_gem: 'LA GEMA BRILLA', tell_glance: 'MIRA DE REOJO', tell_scan: 'ESCANEO {P}%: TÚ SACAS',
      tell_creak_rock: '¡CRRK!', tell_creak_paper: '¡FSSSH!', tell_creak_scissors: '¡SNIKT!',
      report: 'INFORME DE LECTURA', rep_read: 'TE LEYÓ {A} DE {D} RONDAS', rep_tells: 'SEÑALES CIERTAS {H}/{T}', rep_winstay: 'TRAS GANAR REPITES EL {P}%', rep_loseshift: 'TRAS PERDER CAMBIAS EL {P}%', rep_fav: 'TU FAVORITA: {M} {P}%', rep_reads: 'LEÍSTE {R} - TE ENGAÑÓ {F}',
      wins_n: ' VICTORIAS RÁPIDAS',
      tagline: '¡CHOQUE DE MANOS!', dlg_hint: 'ENTER: SEGUIR   ESC: SALTAR',
      rule_rock: 'PIEDRA ROMPE TIJERA', rule_paper: 'PAPEL ENVUELVE PIEDRA', rule_scissors: 'TIJERA CORTA PAPEL', rule_tie: 'MISMO GESTO',
      choosing: 'ELIGIENDO', st_thinking: 'PENSANDO', st_ready: 'LISTO', waiting: 'ESPERANDO RIVAL', beats_short: 'VENCE A',
      s2: '¡DOBLE!', s3: '¡EN LLAMAS!', s4: '¡IMPARABLE!', s5: '¡LEYENDA!', streak: 'RACHA', streak_broken: '¡RACHA ROTA!', streak_breaker: '¡CORTARRACHAS!',
      time_up: 'TIEMPO AGOTADO', point_for: 'PUNTO PARA ', sudden: '¡MUERTE SÚBITA!', final_point: '¡PUNTO FINAL!',
      restart: 'REINICIAR', surrender: 'RENDIRSE', surrender_q: '¿RENDIRSE? CUENTA COMO DERROTA', yes_btn: 'SÍ', no_btn: 'NO',
      best_streak: 'RACHA MÁX', streak_tag: 'RACHA', p1_tag: 'P1', p2_tag: 'P2', chosen_tag: 'ELEGIDA', keys_tag: 'TECLAS 1-2-3 / CLICK', move_wins: '¡{M} GANA!', arcade_mode: 'MODO ARCADE - 16 BIT', press_start: 'PULSA PARA JUGAR', fav: 'FAVORITO', fouls: 'FALTAS', menu_hints: 'FLECHAS: ELEGIR   ENTER: OK   ESC: VOLVER', battle_hints: '1 2 3: ELEGIR   ESC: PAUSA',
      reduce_flash: 'REDUCIR DESTELLOS', screen_shake: 'SACUDIDA', fullscreen: 'PANTALLA COMPLETA', tower_progress: 'PISO ', attempts: 'INTENTOS', reward: 'PREMIO',
      you_name: 'TÚ', vs_record: 'RÉCORD ', how_to: 'CÓMO JUGAR', saved: 'GUARDADO', tap_rotate: 'GIRA TU DISPOSITIVO PARA JUGAR',
      how1: 'PIEDRA ROMPE TIJERA, TIJERA CORTA PAPEL Y PAPEL ENVUELVE PIEDRA.', how2: 'TIENES 20 SEGUNDOS PARA ELEGIR (1, 2, 3 O TOCA LA CARTA). SI SE ACABA EL TIEMPO ES FALTA: 3 FALTAS = PUNTO PARA EL RIVAL.', how3: 'GANA RONDAS SEGUIDAS PARA ENCENDER TU RACHA. ¡LEE A TU RIVAL!',
      press: 'PULSA PARA EMPEZAR', play: 'JUGAR VS IA', tower: 'MODO TORRE', online: 'ONLINE', myhand: 'MI MANO', settings: 'AJUSTES', soon: 'PRONTO',
      subtitle: 'LA ERA DE LOS CINCO DEDOS', config: 'CONFIGURAR COMBATE', difficulty: 'DIFICULTAD', format: 'FORMATO', timerule: 'TIEMPO AGOTADO',
      medium: 'MEDIO', hard: 'DIFÍCIL', ultra: 'ULTRA LEYENDA', bo: 'MEJOR DE ', rule_fault: 'FALTA', rule_random: 'ALEATORIA', fight: '¡A PELEAR!', edit: 'EDITAR MANO', back: 'VOLVER',
      rock: 'PIEDRA', paper: 'PAPEL', scissors: 'TIJERA', you: 'TÚ', ready: 'LISTO', choose: '¡ELIGE!', fault: '¡FALTA!', faults3: '¡3 FALTAS! PUNTO PARA EL RIVAL', round: 'RONDA',
      win_round: '¡GANAS LA RONDA!', lose_round: 'PIERDES LA RONDA', tie: '¡EMPATE!', victory: '¡VICTORIA!', defeat: 'DERROTA', perfect: '¡PERFECTO!',
      rematch: 'REVANCHA', change_hand: 'CAMBIAR MANO', menu: 'MENÚ', next_floor: 'SIGUIENTE PISO', retry: 'REINTENTAR', to_map: 'MAPA',
      floor: 'PISO', boss: 'JEFE FINAL', locked: 'BLOQUEADO', unlocked: '¡DESBLOQUEADO!', climb: 'SUBIR', tower_title: 'LA TORRE DE LA PALMA', tower_done: '¡HAS CONQUISTADO LA TORRE!',
      body: 'CUERPO', color: 'COLOR', tattoo: 'TATUAJE', nails: 'UÑAS', ring: 'ANILLO', bracelet: 'PULSERA', sleeve: 'MANGA', trail: 'ESTELA', wrist: 'MUÑECA', workshop: 'TALLER DE MANOS', save: 'GUARDAR', flex: 'FLEX',
      pencil: 'LÁPIZ', eraser: 'BORRAR', clear: 'LIMPIAR', stamps: 'SELLOS', unlock_by: 'VENCE A ', in_tower: ' EN LA TORRE',
      music: 'MÚSICA', sfx: 'EFECTOS', language: 'IDIOMA', crt: 'FILTRO CRT', credits: 'CRÉDITOS', reset: 'BORRAR PROGRESO', reset_q: '¿SEGURO? PULSA OTRA VEZ', on: 'SÍ', off: 'NO',
      defaults: 'REGLAS POR DEFECTO', rotate: 'GIRA TU DISPOSITIVO', vs: 'VS', online_msg: 'SALAS PRIVADAS CON\nCÓDIGO DE UN SOLO USO',
      keys: '1  2  3  O CLIC', yes: '¡YA!', thinking: 'PENSANDO...', match_point: '¡PUNTO DE PARTIDO!', final_round: '¡RONDA FINAL!',
      stats: 'VICTORIAS', rounds: 'RONDAS', new_unlock: 'NUEVO EN EL TALLER', continue: 'CONTINUAR',
      credits_txt: 'SHOOT FIRST\n\nDISEÑO: TU GDD\nCÓDIGO, PIXEL ART Y VFX: CLAUDE\nMÚSICA Y SFX: SINTETIZADOS EN TIEMPO REAL\n\nTODAS LAS MARCAS SON PARODIAS',
    },
    en: {
      lvl2: 'LEVEL 2!', read_it: 'READ IT!', fooled: 'FOOLED YOU!', comeback: 'COMEBACK!',
      tell_twitch: 'TWITCHES TO', tell_spray: 'PAINT OF', tell_say: 'ANNOUNCES', tell_say_b: 'I AM GOING {M}. REALLY.', tell_watch: 'TICK-TOCK SAYS', tell_creak: 'CREAKS LIKE', tell_gem: 'THE GEM GLOWS', tell_glance: 'GLANCES AT', tell_scan: 'SCAN {P}%: YOU PLAY',
      tell_creak_rock: 'CRRK!', tell_creak_paper: 'FSSSH!', tell_creak_scissors: 'SNIKT!',
      report: 'READING REPORT', rep_read: 'READ YOU IN {A} OF {D} ROUNDS', rep_tells: 'TRUE TELLS {H}/{T}', rep_winstay: 'AFTER A WIN YOU REPEAT {P}%', rep_loseshift: 'AFTER A LOSS YOU SWITCH {P}%', rep_fav: 'YOUR FAVOURITE: {M} {P}%', rep_reads: 'YOU READ {R} - FOOLED {F}',
      wins_n: ' QUICK WINS',
      tagline: 'HAND CLASH!', dlg_hint: 'ENTER: NEXT   ESC: SKIP',
      rule_rock: 'ROCK SMASHES SCISSORS', rule_paper: 'PAPER WRAPS ROCK', rule_scissors: 'SCISSORS CUT PAPER', rule_tie: 'SAME GESTURE',
      choosing: 'CHOOSING', st_thinking: 'THINKING', st_ready: 'READY', waiting: 'WAITING FOR RIVAL', beats_short: 'BEATS',
      s2: 'DOUBLE!', s3: 'ON FIRE!', s4: 'UNSTOPPABLE!', s5: 'LEGEND!', streak: 'STREAK', streak_broken: 'STREAK BROKEN!', streak_breaker: 'STREAK BREAKER!',
      time_up: 'TIME UP', point_for: 'POINT TO ', sudden: 'SUDDEN DEATH!', final_point: 'FINAL POINT!',
      restart: 'RESTART', surrender: 'SURRENDER', surrender_q: 'SURRENDER? COUNTS AS A LOSS', yes_btn: 'YES', no_btn: 'NO',
      best_streak: 'BEST STREAK', streak_tag: 'STREAK', p1_tag: 'P1', p2_tag: 'P2', chosen_tag: 'CHOSEN', keys_tag: 'KEYS 1-2-3 / CLICK', move_wins: '{M} WINS!', arcade_mode: 'ARCADE MODE - 16 BIT', press_start: 'PRESS START', fav: 'FAVOURITE', fouls: 'FOULS', menu_hints: 'ARROWS: MOVE   ENTER: OK   ESC: BACK', battle_hints: '1 2 3: CHOOSE   ESC: PAUSE',
      reduce_flash: 'REDUCE FLASHES', screen_shake: 'SCREEN SHAKE', fullscreen: 'FULLSCREEN', tower_progress: 'FLOOR ', attempts: 'ATTEMPTS', reward: 'REWARD',
      you_name: 'YOU', vs_record: 'RECORD ', how_to: 'HOW TO PLAY', saved: 'SAVED', tap_rotate: 'ROTATE YOUR DEVICE TO PLAY',
      how1: 'ROCK SMASHES SCISSORS, SCISSORS CUT PAPER AND PAPER WRAPS ROCK.', how2: 'YOU HAVE 20 SECONDS TO CHOOSE (1, 2, 3 OR TAP A CARD). RUN OUT OF TIME AND IT IS A FOUL: 3 FOULS = POINT TO YOUR RIVAL.', how3: 'WIN ROUNDS IN A ROW TO HEAT UP YOUR STREAK. READ YOUR RIVAL!',
      press: 'PRESS TO START', play: 'PLAY VS AI', tower: 'TOWER MODE', online: 'ONLINE', myhand: 'MY HAND', settings: 'SETTINGS', soon: 'SOON',
      subtitle: 'THE AGE OF FIVE FINGERS', config: 'MATCH SETUP', difficulty: 'DIFFICULTY', format: 'FORMAT', timerule: 'TIME OUT',
      medium: 'MEDIUM', hard: 'HARD', ultra: 'ULTRA LEGEND', bo: 'BEST OF ', rule_fault: 'FOUL', rule_random: 'RANDOM', fight: 'FIGHT!', edit: 'EDIT HAND', back: 'BACK',
      rock: 'ROCK', paper: 'PAPER', scissors: 'SCISSORS', you: 'YOU', ready: 'READY', choose: 'CHOOSE!', fault: 'FOUL!', faults3: '3 FOULS! POINT TO RIVAL', round: 'ROUND',
      win_round: 'YOU WIN THE ROUND!', lose_round: 'YOU LOSE THE ROUND', tie: 'DRAW!', victory: 'VICTORY!', defeat: 'DEFEAT', perfect: 'PERFECT!',
      rematch: 'REMATCH', change_hand: 'CHANGE HAND', menu: 'MENU', next_floor: 'NEXT FLOOR', retry: 'RETRY', to_map: 'MAP',
      floor: 'FLOOR', boss: 'FINAL BOSS', locked: 'LOCKED', unlocked: 'UNLOCKED!', climb: 'CLIMB', tower_title: 'THE TOWER OF THE PALM', tower_done: 'YOU CONQUERED THE TOWER!',
      body: 'BODY', color: 'COLOR', tattoo: 'TATTOO', nails: 'NAILS', ring: 'RING', bracelet: 'BANGLE', sleeve: 'SLEEVE', trail: 'TRAIL', wrist: 'WRIST', workshop: 'HAND WORKSHOP', save: 'SAVE', flex: 'FLEX',
      pencil: 'PENCIL', eraser: 'ERASE', clear: 'CLEAR', stamps: 'STAMPS', unlock_by: 'BEAT ', in_tower: ' IN THE TOWER',
      music: 'MUSIC', sfx: 'SFX', language: 'LANGUAGE', crt: 'CRT FILTER', credits: 'CREDITS', reset: 'RESET PROGRESS', reset_q: 'SURE? PRESS AGAIN', on: 'ON', off: 'OFF',
      defaults: 'DEFAULT RULES', rotate: 'ROTATE YOUR DEVICE', vs: 'VS', online_msg: 'PRIVATE ROOMS WITH A\nONE-TIME CODE',
      keys: '1  2  3  OR CLICK', yes: 'SHOOT!', thinking: 'THINKING...', match_point: 'MATCH POINT!', final_round: 'FINAL ROUND!',
      stats: 'WINS', rounds: 'ROUNDS', new_unlock: 'NEW IN THE WORKSHOP', continue: 'CONTINUE',
      credits_txt: 'SHOOT FIRST\n\nDESIGN: YOUR GDD\nCODE, PIXEL ART & VFX: CLAUDE\nMUSIC & SFX: SYNTHESIZED IN REAL TIME\n\nALL BRANDS ARE PARODIES',
    },
  };
  HC.t = (k) => { const L = (HC.Save && HC.Save.data.settings.lang) || 'es'; return (HC.STR[L] && HC.STR[L][k]) || HC.STR.es[k] || k; };
  HC.tn = (n) => { const L = (HC.Save && HC.Save.data.settings.lang) || 'es'; return n ? (n[L] || n.es) : ''; };

  // ---------- save ----------
  const KEY = 'shootfirst_save_v1';
  const defaults = () => ({
    cos: { base: 'standard', tone: 'natural', wrist: 'band_red', nails: { style: 'natural' }, ring: 'none', bracelet: 'none', sleeve: 'none', trail: 'none', tattoo: null },
    settings: { music: 0.5, sfx: 0.8, lang: 'es', format: 5, difficulty: 'medium', timeRule: 'fault', crt: false, reduceFlash: false, shake: true, howSeen: false, testAll: true, fullscreen: true },
    tower: { beaten: 0, attempts: {} }, unlocked: {}, stats: { wins: 0, losses: 0, bestStreak: 0, quickWins: 0, moves: { rock: 0, paper: 0, scissors: 0 } }, records: {},
  });
  HC.Save = {
    data: defaults(),
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) { const d = JSON.parse(raw); const def = defaults(), D = defaults(); this.data = Object.assign(def, d); this.data.settings = Object.assign(D.settings, d.settings || {}); this.data.cos = Object.assign(D.cos, d.cos || {}); this.data.stats = Object.assign(D.stats, d.stats || {}); this.data.tower = Object.assign(D.tower, d.tower || {}); this.data.records = d.records || {}; }
      } catch (e) { this.data = defaults(); }
      // repair a damaged / hand-edited save: wrong types fall back to the defaults instead of breaking screens
      const def = defaults(), obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
      for (const k of ['settings', 'cos', 'stats', 'tower', 'unlocked', 'records']) if (!obj(this.data[k])) this.data[k] = def[k];
      if (!obj(this.data.stats.moves)) this.data.stats.moves = def.stats.moves;
      if (!obj(this.data.tower.attempts)) this.data.tower.attempts = {};
      if (typeof this.data.tower.beaten !== 'number') this.data.tower.beaten = 0;
      if (!obj(this.data.cos.nails)) this.data.cos.nails = { style: 'natural' };
      const tat = this.data.cos.tattoo;
      if (tat && !(tat instanceof Uint8Array)) this.data.cos.tattoo = Array.isArray(tat) && tat.length === 256 ? Uint8Array.from(tat) : null;
      return this.data;
    },
    save() {
      try {
        const d = Object.assign({}, this.data, { cos: Object.assign({}, this.data.cos, { tattoo: this.data.cos.tattoo ? Array.from(this.data.cos.tattoo) : null }) });
        localStorage.setItem(KEY, JSON.stringify(d));
      } catch (e) { /* storage unavailable */ }
    },
    reset() { this.data = defaults(); this.save(); },
    // testAll (Ajustes > JUEGO > MODO PRUEBAS): during this stage every cosmetic and tower floor is open to try out
    isUnlocked(item) { return !item.unlock || !!this.data.settings.testAll || !!this.data.unlocked[item.unlock]; },
  };
  HC.playerCos = () => { const c = HC.Save.data.cos; return HC.renderCos(Object.assign({}, c)); };
})(window.HC);
