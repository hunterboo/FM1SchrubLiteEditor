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

Autres précautions : fermer l’éditeur Shrub (navigateur) et tout autre logiciel MIDI avant d'ouvrir le port dans l'outil (un port MIDI n'appartient qu'à une application à la fois).

## Ce que dit la documentation Shrub (à vérifier sur le matériel)
- 128 emplacements de presets ; un Program Change n sélectionne l'emplacement n (1–100 usine, 101–128 INIT au départ).
- Table de CC d'usine (Appendice C du guide) : p. ex. CC 20/21 WT POS A/B, 22/23 warp, 24/25 niveau, 26 sub, 27 noise, 28/29 detune, 30 blend A, 31 mix filtre, 70 drive, 71 résonance, 74 cutoff, 73/75/78/72 ENV 1 A/D/S/R, 81/82/83/85 ENV 2, 76/77/86/87 vitesse des LFO 1–4, 16–19 macros 1–4, 90–95/102–112 effets, 113/114 arp. La table est modifiable (MIDI Learn) et mémorisée par le FM-1.
- 424 NRPN, un par paramètre automatisable (numérotation non documentée dans le guide).
- L'éditeur Shrub dialogue par SysEx (protocole non publié) ; un projet tiers (`konsumer/fm1buddy`) en implémente une partie.

## Éditeur v0.2.0
- **Connecter** (HELLO) : version de Shrub et nombre d'emplacements. **Lire la liste des 128 presets** : numéro et nom de chaque preset. **Lire la table des CC** : quel paramètre commande chaque CC dans *votre* FM-1.
- **Clic sur un preset** : le charge sur le FM-1 (comme tourner le sélecteur ; rien n'est écrit en mémoire) et lit ses paramètres bruts. **Lire tous les patchs** le fait pour les 128 presets.
- **Écoute des CC** : avec CC OUT = ON, tourner un potard du FM-1 affiche le CC reçu, le paramètre qu'il commande et la valeur lue dans le patch. Ces couples serviront à calibrer l'échelle de chaque contrôle du device Max (non encore décodée).
- **Calibrer les paramètres** : envoie à chaque CC de la table 6 valeurs (127, 96, 64, 32, 10, 0) et relit le patch, pour mesurer l'échelle de chaque paramètre sans toucher au FM-1 (CC IN = ON requis ; seul le son en cours d'édition change, rien n'est sauvé, le preset est rechargé à la fin).
- Les données sont mémorisées dans `%APPDATA%/FM1 Shrub Editor Lite/ShrubPresets.json` (lu plus tard par le device Max). Les presets Shrub ne sont pas dans ce dépôt.

## Protocole utilisé (SysEx de l'éditeur Shrub)
Non documenté par Xfer ; relevé dans le code du projet tiers `konsumer/fm1buddy` (testé par son auteur sur un FM-1), **pas encore vérifié par nous sur le matériel** :
`F0 22 24 35 <cmd> <compteur> <args> F7`, réponse `… <cmd+0x10> <même compteur> <rc> <données> F7`. Commandes lues : `20` HELLO, `21` STATE (preset joué), `22` GET_PATCH (patch par morceaux de 256 octets, codage 7 bits), `24` LOAD_PRESET, `25` LIST_PRESETS, `2F`/`00` table des CC. Un patch est une suite d'enregistrements `[paramètre][taille][valeur]`.

## Développement
`npm install && npm start` · `node tools/selftest.js` · `python3 tools/test_ui.py` (Playwright, FM-1 simulé) · build Windows : `python3 build_win.py`.

## État
v0.2.0 : lecture des presets, diagnostic, calibrage automatique. À faire : noms et échelles des paramètres (calibrage par les CC émis), puis device Max for Live.
