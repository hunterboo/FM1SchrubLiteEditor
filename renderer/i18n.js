'use strict';
/* FM1 Shrub Editor Lite - textes d'interface FR/EN */
(function (root) {
  const KEY = 'shrub.lang';
  let lang = 'fr';
  try { const s = localStorage.getItem(KEY); lang = (s === 'fr' || s === 'en') ? s : ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'); } catch (e) {}
  const T = {
    fr: {
      title: 'FM-1 Shrub', sub: 'Editor Lite', langTitle: 'Switch to English',
      midi: 'MIDI', midiIn: 'Entrée MIDI', midiOut: 'Sortie MIDI', channel: 'Canal (Program Change / CC reçus)', midiInit: "MIDI en cours d'initialisation…",
      midiNone: 'Aucun port MIDI trouvé', midiDenied: 'Accès MIDI refusé : ', midiOk: (i, o) => `${i} entrée(s), ${o} sortie(s)`,
      prereq: "Prérequis sur le FM-1 (GLOBAL › MIDI OUT) : CC = ON et PROGRAM = ON. Fermer l'éditeur Shrub du navigateur avant d'ouvrir le port ici.",
      portWarn: "⚠ Le port choisi ne semble pas être le FM-1 (son nom ne contient pas « FM-1 » / « M-VAVE »). Choisissez « M-VAVE FM-1 » en entrée ET en sortie.",
      btnConnect: 'Connecter (HELLO)', btnList: 'Lire la liste des 128 presets', btnMap: 'Lire la table des CC',
      btnAll: 'Lire tous les patchs (charge chaque preset)', btnAllTitle: "Charge chacun des 128 presets sur le FM-1 (comme si on tournait le sélecteur) et lit ses paramètres. Rien n'est écrit en mémoire ; le preset joué à la fin est le dernier. Peut durer quelques minutes.",
      btnCal: 'Calibrer les paramètres (envoie des CC)', btnCalTitle: "Envoie à chaque CC de la table 6 valeurs (127, 96, 64, 32, 10, 0) au FM-1 et relit le patch pour mesurer l'échelle de chaque paramètre. Ne change que le son en cours d'édition (rien n'est sauvé) ; le preset est rechargé à la fin. Demande CC IN = ON sur le FM-1. Environ 2 minutes.",
      calibrating: (n, t, cc) => `Calibrage ${n}/${t} (CC ${cc})…`, calDone: n => `${n} CC calibrés`,
      calTitle: 'Calibrage : valeur brute du paramètre selon la valeur du CC envoyé', calHint: "« abs » = pas d'enregistrement dans le patch (paramètre à sa valeur par défaut). Colonnes CC=… : valeur entière lue dans le patch (octets en petit-boutiste) quand on envoie ce CC. Sert à déduire l'échelle de chaque paramètre pour initialiser les contrôles du device Max.",
      btnProbe: 'Sonder ce CC', btnProbeTitle: "Envoie à ce CC une suite de valeurs (127, 0, 0, 64, 64, 10, 100, 0, 5, 5) et relit le paramètre deux fois par valeur, pour comprendre l'écart observé au calibrage. Même précautions que le calibrage (son en cours d'édition seulement).",
      probing: (cc, v) => `Sonde CC ${cc} = ${v}…`, probeDone: 'Sonde terminée.', probeNone: cc => `Le CC ${cc} ne commande aucun paramètre lisible.`,
      probeTitle: 'Sonde', probeFollow: 'Paramètres du patch qui ont réellement varié :', calFollow: 'Param. qui varie', probeHint: 'Valeur brute du paramètre (et son équivalent sur 0-127 entre parenthèses) 140 ms, puis 640 ms après l\'envoi du CC.', probeCols: ['CC envoyé', 'Lu à 140 ms', 'Lu à 640 ms'],
      btnStop: 'Arrêter', btnReadPatch: 'Relire les paramètres du preset joué',
      connected: i => `FM-1 connecté : Shrub ${i.version} (protocole ${i.proto}, ${i.params} paramètres, ${i.slots} emplacements)`,
      protoOld: p => ` — protocole ${p} : trop ancien, mettez Shrub à jour.`, noAnswer: "Pas de réponse du FM-1 : vérifiez qu'il tourne sous Shrub, le port choisi, et fermez l'éditeur Shrub du navigateur.",
      rcFail: rc => `Le FM-1 a refusé la demande (code ${rc}).`,
      listed: n => `${n} preset(s) listés`, reading: (n, t) => `Lecture du preset ${n}/${t}…`, allDone: (n, bad) => `${n} patch(s) lus` + (bad ? ` — ${bad} en échec` : ''), cancelled: 'Interrompu.',
      mapDone: n => `Table des CC lue : ${n} CC assignés`,
      storeState: (n, p) => `${n} preset(s) mémorisés — ${p}`, browser: "Mode navigateur : rien n'est mémorisé.", saveFail: e => 'Enregistrement impossible : ' + e,
      search: 'Rechercher…', empty: "Aucun preset. Connectez le FM-1 puis lisez la liste.", presets: 'Presets',
      slotNo: n => `Preset ${n}`, nameLabel: 'Preset joué', category: 'Catégorie',
      hexTitle: 'Paramètres du patch (enregistrements bruts)', hexHint: "Chaque ligne : numéro de paramètre (= numéro de NRPN d'après la documentation Shrub), taille, valeur en octets et en entier. L'échelle et le nom de chaque paramètre ne sont pas encore décodés.",
      noPatch: "Paramètres pas encore lus pour ce preset (cliquez-le, ou « Relire les paramètres »).",
      param: 'Param.', size: 'Taille', bytes: 'Octets', value: 'Valeur',
      mapTitle: 'Table des CC du FM-1 (CC → paramètre)', mapHint: 'Table lue dans le FM-1 ; tous les CC non listés ne commandent rien.',
      learnTitle: "Écoute des CC émis par le FM-1 (échelle des paramètres)", learnHint: "Tournez un potard du FM-1 (CC OUT = ON) : le CC reçu, le paramètre qu'il commande et la valeur lue dans le patch s'affichent. Ces couples serviront à calibrer chaque contrôle du device Max.",
      learnCols: ['CC', 'Valeur CC', 'Param.', 'Valeur du patch (octets)'], learnClear: 'Effacer', lastIn: x => 'Reçu : ' + x, lastOut: x => 'Envoyé : ' + x
    },
    en: {
      title: 'FM-1 Shrub', sub: 'Editor Lite', langTitle: 'Passer en français',
      midi: 'MIDI', midiIn: 'MIDI input', midiOut: 'MIDI output', channel: 'Channel (received Program Change / CC)', midiInit: 'MIDI initialising…',
      midiNone: 'No MIDI port found', midiDenied: 'MIDI access denied: ', midiOk: (i, o) => `${i} input(s), ${o} output(s)`,
      prereq: 'Prerequisites on the FM-1 (GLOBAL › MIDI OUT): CC = ON and PROGRAM = ON. Close the Shrub editor in your browser before opening the port here.',
      portWarn: '⚠ The selected port does not look like the FM-1 (its name has no "FM-1" / "M-VAVE"). Choose "M-VAVE FM-1" as input AND output.',
      btnConnect: 'Connect (HELLO)', btnList: 'Read the list of 128 presets', btnMap: 'Read the CC table',
      btnAll: 'Read all patches (loads each preset)', btnAllTitle: 'Loads each of the 128 presets on the FM-1 (as if turning the selector) and reads its parameters. Nothing is written to memory; the preset left playing is the last one. May take a few minutes.',
      btnCal: 'Calibrate parameters (sends CCs)', btnCalTitle: 'Sends each CC of the table 6 values (127, 96, 64, 32, 10, 0) to the FM-1 and re-reads the patch to measure each parameter\'s scale. Only changes the sound being edited (nothing is saved); the preset is reloaded at the end. Needs CC IN = ON on the FM-1. About 2 minutes.',
      calibrating: (n, t, cc) => `Calibrating ${n}/${t} (CC ${cc})…`, calDone: n => `${n} CCs calibrated`,
      calTitle: 'Calibration: raw parameter value for each CC value sent', calHint: '"abs" = no record in the patch (parameter at its default value). CC=… columns: integer value read from the patch (little-endian bytes) when that CC is sent. Used to derive each parameter\'s scale to initialise the Max device controls.',
      btnProbe: 'Probe this CC', btnProbeTitle: 'Sends this CC a series of values (127, 0, 0, 64, 64, 10, 100, 0, 5, 5) and re-reads the parameter twice per value, to understand the offset seen in calibration. Same precautions as calibration (edited sound only).',
      probing: (cc, v) => `Probing CC ${cc} = ${v}…`, probeDone: 'Probe finished.', probeNone: cc => `CC ${cc} controls no readable parameter.`,
      probeTitle: 'Probe', probeFollow: 'Patch parameters that actually changed:', calFollow: 'Param. that moves', probeHint: 'Raw parameter value (and its 0-127 equivalent in brackets) 140 ms, then 640 ms after the CC was sent.', probeCols: ['CC sent', 'Read at 140 ms', 'Read at 640 ms'],
      btnStop: 'Stop', btnReadPatch: 'Re-read the playing preset\'s parameters',
      connected: i => `FM-1 connected: Shrub ${i.version} (protocol ${i.proto}, ${i.params} parameters, ${i.slots} slots)`,
      protoOld: p => ` — protocol ${p}: too old, update Shrub.`, noAnswer: 'No answer from the FM-1: check it runs Shrub, the selected port, and close the Shrub editor in your browser.',
      rcFail: rc => `The FM-1 refused the request (code ${rc}).`,
      listed: n => `${n} preset(s) listed`, reading: (n, t) => `Reading preset ${n}/${t}…`, allDone: (n, bad) => `${n} patch(es) read` + (bad ? ` — ${bad} failed` : ''), cancelled: 'Interrupted.',
      mapDone: n => `CC table read: ${n} assigned CCs`,
      storeState: (n, p) => `${n} preset(s) stored — ${p}`, browser: 'Browser mode: nothing is stored.', saveFail: e => 'Save failed: ' + e,
      search: 'Search…', empty: 'No preset. Connect the FM-1 then read the list.', presets: 'Presets',
      slotNo: n => `Preset ${n}`, nameLabel: 'Playing preset', category: 'Category',
      hexTitle: 'Patch parameters (raw records)', hexHint: 'Each line: parameter number (= NRPN number according to the Shrub docs), size, value as bytes and as integer. Scale and name of each parameter are not decoded yet.',
      noPatch: 'Parameters not read yet for this preset (click it, or "Re-read the parameters").',
      param: 'Param.', size: 'Size', bytes: 'Bytes', value: 'Value',
      mapTitle: 'FM-1 CC table (CC → parameter)', mapHint: 'Table read from the FM-1; CCs not listed control nothing.',
      learnTitle: 'Listening to CCs sent by the FM-1 (parameter scale)', learnHint: 'Turn a knob on the FM-1 (CC OUT = ON): the received CC, the parameter it controls and the value read from the patch are shown. These pairs will calibrate each Max device control.',
      learnCols: ['CC', 'CC value', 'Param.', 'Patch value (bytes)'], learnClear: 'Clear', lastIn: x => 'Received: ' + x, lastOut: x => 'Sent: ' + x
    }
  };
  const subs = [];
  root.I18N = {
    lang: () => lang, M: () => T[lang], onChange: f => subs.push(f),
    setLang(l) { lang = l; try { localStorage.setItem(KEY, l); } catch (e) {} subs.forEach(f => f()); },
    apply() {
      const M = T[lang]; document.documentElement.lang = lang;
      for (const e of document.querySelectorAll('[data-i18n]')) e.textContent = M[e.dataset.i18n];
      for (const e of document.querySelectorAll('[data-i18n-title]')) e.title = M[e.dataset.i18nTitle];
      for (const e of document.querySelectorAll('[data-i18n-ph]')) e.placeholder = M[e.dataset.i18nPh];
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
