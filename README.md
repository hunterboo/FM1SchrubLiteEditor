# FM1 Shrub Lite Editor

Éditeur léger et device Max for Live pour le **M-VAVE FM-1** équipé du firmware **Shrub** (Xfer Records, Steve Duda). Projet en cours de démarrage : même démarche que les autres « Lite Editor » (récupération des presets, initialisation des contrôles du device Max, affichage du numéro et du nom du preset).

## Réglages préalables sur le FM-1 (indispensables)

Par défaut, Shrub n'envoie **ni CC ni Program Change** : sans ces réglages, un moniteur MIDI (MidiView…) ne voit rien venir des potards. Sur le FM-1, page **GLOBAL** (page 6) :

| Page | Réglage | Valeur |
|---|---|---|
| MIDI OUT | CHANNEL | 1 |
| MIDI OUT | NOTES | KEYS (ou KEYS+SEQ) |
| MIDI OUT | **CC** | **ON** (envoie la valeur des potards quand on les tourne, et les mouvements de lanes du séquenceur) |
| MIDI OUT | **PROGRAM** | **ON** (envoie un Program Change quand un preset est chargé) |
| MIDI IN | CHANNEL | OMNI (ou le canal utilisé par Ableton) |
| MIDI IN | NOTES / CC / PROGRAM | ON |

Ces valeurs sont celles relevées sur le FM-1 de l'utilisateur (photos de l'écran) ; la page MIDI OUT de la doc Shrub indique que CC et PROGRAM sont **OFF** au départ.

Autres précautions : fermer l'éditeur Shrub (navigateur), SynthTribe-like ou tout logiciel MIDI avant d'ouvrir le port dans l'outil (un port MIDI n'appartient qu'à une application à la fois).

## Ce que dit la documentation Shrub (à vérifier sur le matériel)
- 128 emplacements de presets ; un Program Change n sélectionne l'emplacement n (1–100 usine, 101–128 INIT au départ).
- Table de CC d'usine (Appendice C du guide) : p. ex. CC 20/21 WT POS A/B, 22/23 warp, 24/25 niveau, 26 sub, 27 noise, 28/29 detune, 30 blend A, 31 mix filtre, 70 drive, 71 résonance, 74 cutoff, 73/75/78/72 ENV 1 A/D/S/R, 81/82/83/85 ENV 2, 76/77/86/87 vitesse des LFO 1–4, 16–19 macros 1–4, 90–95/102–112 effets, 113/114 arp. La table est modifiable (MIDI Learn) et mémorisée par le FM-1.
- 424 NRPN, un par paramètre automatisable (numérotation non documentée dans le guide).
- L'éditeur Shrub dialogue par SysEx (protocole non publié) ; un projet tiers (`konsumer/fm1buddy`) en implémente une partie.

## État
Dépôt initialisé. À faire : lecture des presets (protocole SysEx de l'éditeur Shrub ou capture), éditeur Electron, device Max.
