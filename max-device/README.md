# FM-1 Shrub LiteControler (device Max for Live)

Device MIDI : 62 contrôles (un par CC de la table du FM-1), initialisés à chaque **Program Change** depuis le patch du preset,
avec le numéro et le nom du preset affichés en haut à gauche. Tourner un contrôle envoie le CC au FM-1.

## Utilisation
1. Régler le FM-1 comme indiqué dans le README principal (MIDI OUT : CC ON, PROGRAM ON ; MIDI IN : NOTES/CC/PROGRAM ON).
2. Dans l'éditeur : **Lire la liste des 128 presets**, **Lire la table des CC**, puis **Lire tous les patchs** (le FM-1 change de preset pendant la lecture).
   L'éditeur écrit `%APPDATA%\FM1 Shrub Editor Lite\ShrubPresets.json`, que le device relit toutes les 10 s au plus.
3. Fermer l'éditeur (un port MIDI n'appartient qu'à une application), charger `FM1_LiteControler_v4.amxd` sur une piste MIDI dont la sortie va au FM-1.
4. Les contrôles **suivent aussi les CC entrants** (enveloppe « MIDI Ctrl » d'un clip Live, potards du FM-1 si la piste reçoit sa sortie MIDI) : ils bougent sans renvoyer de CC.
5. Changer de preset sur le FM-1 (ou envoyer un Program Change) : les contrôles prennent les valeurs du patch, sans renvoyer de CC.

## Table des CC
`ccmap.json` donne, pour chaque CC, le **paramètre du patch qui varie réellement** (mesuré sur un FM-1 Shrub 2.73), sa taille, son échelle et la valeur d'un enregistrement absent.
La table fournie par le FM-1 lui-même est décalée pour la plupart des effets, des macros, des LFO 3/4 et de la voix BASS (+1, +40, +87) : ne pas s'y fier.
Elle est régénérée à partir d'un calibrage de l'éditeur : `node tools/make_ccmap.js ShrubPresets.json`, puis `node tools/build_device.js v1`.
`ccmap.json` ne contient aucune donnée de patch.

Échelles : 16 bits linéaire (57 CC), cutoff 24 bits (CC 74), bipolaire signé (CC 80), quadratique (CC 12), par pas 0–18 (CC 113).

## Limites connues
- **CC 89 (voix BASS)** : aucun paramètre du patch ne varie, le contrôle envoie le CC mais n'est jamais initialisé.
- Un paramètre absent du patch est à sa valeur par défaut : le contrôle passe à 0 ou 127 quand la mesure le permet, sinon il **garde sa valeur** (défaut inconnu).
- Les **noms** viennent du guide Shrub ; plusieurs effets (CC 106, 111, 112) sont à confirmer sur l'écran du FM-1.
- Non testé sur Live : le test `tools/test_max_device.js` vérifie la structure et exécute le module v8 avec un faux Dict.
