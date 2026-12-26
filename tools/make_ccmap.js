'use strict';
/* Derive max-device/ccmap.json (CC -> vrai parametre du patch, taille, echelle, defaut) du calibrage enregistre par l'editeur (ShrubPresets.json, v0.2.5+).
   Le fichier produit ne contient AUCUNE donnee de patch : seulement la table de correspondance.
   Usage : node tools/make_ccmap.js <ShrubPresets.json> */
const fs = require('fs'), path = require('path');
const src = process.argv[2]; if (!src) { console.error('usage : node tools/make_ccmap.js ShrubPresets.json'); process.exit(1); }
const j = JSON.parse(fs.readFileSync(src, 'utf-8')), out = {}, notes = [];
for (const [cc, c] of Object.entries(j.calib || {})) {
  const f = (c.follow || [])[0];
  if (!f || !Array.isArray(f.vals)) { out[cc] = { p: null, k: 'none', note: 'aucun parametre du patch ne varie : envoi seul' }; continue; }
  const v = f.vals;                                  // lectures pour CC = 127, 96, 64, 32, 10, 0 (null = enregistrement absent)
  const CCV = [127, 96, 64, 32, 10, 0];
  let k = 'lin', max = 65535;
  if (f.size === 4) { k = 'cut'; max = 16777215; }
  else if (+cc === 80) k = 'bip';
  else if (f.size === 1) { k = 'step'; max = v[0]; }
  else {
    const lin = v.every((x, i) => x === null || Math.abs(x - Math.round(CCV[i] * 65535 / 127)) <= 2);
    const sq = v.every((x, i) => x === null || Math.abs(x - Math.round(65535 * Math.pow(CCV[i] / 127, 2))) <= 2);
    if (!lin) { if (!sq) throw new Error('echelle inconnue pour le CC ' + cc + ' : ' + v); k = 'sq'; }
  }
  // valeur d'un enregistrement absent : absent quand le CC vaut 0 -> defaut 0 ; absent quand il vaut 127 -> defaut = maximum ; sinon inconnu
  const d = v[5] === null ? 'zero' : v[0] === null ? 'max' : null;
  out[cc] = { p: f.param, s: f.size, k, max, d };
}
const dst = path.join(__dirname, '..', 'max-device', 'ccmap.json');
fs.writeFileSync(dst, JSON.stringify(out, null, 1) + '\n'); console.log(Object.keys(out).length + ' CC -> ' + dst);
const kinds = {}; Object.values(out).forEach(x => kinds[x.k] = (kinds[x.k] || 0) + 1); console.log(kinds);
