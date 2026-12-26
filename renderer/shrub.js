'use strict';
/* M-VAVE FM-1 sous Shrub (Xfer Records) : protocole SysEx de l'editeur Shrub.
   Source : lecture du code du projet tiers konsumer/fm1buddy (lib/fm1core/src/shrub.cpp, shrubfmt.cpp), qui dialogue avec un FM-1 reel ;
   le protocole n'est pas documente par Xfer. NON verifie par nous sur le materiel a ce stade.
   Requete : F0 22 24 35 <cmd> <compteur> <args...> F7   -> reponse : F0 22 24 35 <cmd+0x10> <meme compteur> <rc> <donnees...> F7  (rc 0 = ok)
   Commandes lues ici (aucune n'ecrit en memoire) : 0x20 HELLO, 0x21 STATE, 0x22 GET_PATCH, 0x24 LOAD_PRESET (change le preset joue, n'ecrit pas), 0x25 LIST_PRESETS, 0x2F SYSTEM (sous-commande 0 = table des CC).
   Nombres : u14 = 2 octets 7 bits, poids faible d'abord. Donnees binaires : « pack7 » (un octet des bits de poids fort, puis 7 octets).
   Patch = suite d'enregistrements [parametre][taille][valeur sur <taille> octets] ; parametre 255 : le parametre reel = 255 + premier octet de valeur. */
(function (root) {
  const HEAD = [0xF0, 0x22, 0x24, 0x35];
  const CMD = { HELLO: 0x20, STATE: 0x21, GET_PATCH: 0x22, LOAD_PRESET: 0x24, LIST_PRESETS: 0x25, SYSTEM: 0x2F };
  const MAP_NONE = 0x3FFF, SLOTS = 128, MIN_PROTO = 7;
  const u14 = (b, i = 0) => (b[i] & 0x7F) | (b[i + 1] & 0x7F) << 7;
  const p14 = v => [v & 0x7F, (v >> 7) & 0x7F];
  const hex = x => x.toString(16).toUpperCase().padStart(2, '0');
  function pack7(a) { const o = []; for (let i = 0; i < a.length; i += 7) { const g = a.slice(i, i + 7); let top = 0; g.forEach((v, j) => { top |= ((v >> 7) & 1) << j; }); o.push(top, ...g.map(v => v & 0x7F)); } return o; }
  function unpack7(a) { const o = []; for (let i = 0; i < a.length; i += 8) { const top = a[i]; for (let j = 1; j < 8 && i + j < a.length; j++) o.push((a[i + j] & 0x7F) | ((top >> (j - 1)) & 1) << 7); } return o; }
  const build = (cmd, count, args = []) => [...HEAD, cmd, count & 0x7F, ...args, 0xF7];
  // -> { cmd (de la requete), count, rc, data } ou null
  function parseReply(m) {
    if (!m || m.length < 8 || m[m.length - 1] !== 0xF7 || !HEAD.every((x, i) => m[i] === x) || m[4] < 0x30 || m[4] >= 0x40) return null;
    return { cmd: m[4] - 0x10, count: m[5], rc: m[6], data: Array.from(m.slice(7, m.length - 1)) };
  }
  const text = (b, n) => { let s = ''; for (let i = 0; i < n && i < b.length && b[i]; i++) s += b[i] >= 0x20 && b[i] < 0x7F ? String.fromCharCode(b[i]) : '?'; return s.trimEnd(); };
  const CATEGORIES = ['BASS', 'LEAD', 'MISC', 'PAD', 'PLUCK', 'SEQ', 'SYNTH'];
  function parseHello(d) { let v = ''; for (let i = 16; i < d.length && d[i]; i++) if (v || (d[i] >= 0x30 && d[i] <= 0x39)) v += String.fromCharCode(d[i]); return { proto: u14(d, 0), params: u14(d, 7), factory: u14(d, 9), slots: u14(d, 11), version: v }; }
  const parseState = d => ({ slot: u14(d, 0), category: Math.min(d[4], 6), name: text(d.slice(6), 16), patchLen: u14(d, 22) });
  function parseList(d) { const out = []; for (let i = 4; i + 18 <= d.length; i += 18) out.push({ category: Math.min(d[i], 6), user: !!(d[i + 1] & 1), lanes: !!(d[i + 1] & 2), name: text(d.slice(i + 2), 16) }); return { start: u14(d, 0), total: u14(d, 2), items: out }; }
  function parseMap(d) { const m = []; for (let i = 0; i < 128; i++) m.push(u14(d, 1 + 2 * i)); return m; }
  // enregistrements d'un patch : [{param, at, size, v:[octets]}], null si le patch est abime
  function records(p) {
    const out = []; let i = 0;
    while (i + 2 <= p.length) {
      let param = p[i]; const n = 2 + p[i + 1]; if (i + n > p.length) return null;
      let v = i + 2; if (param === 255 && n > 2) param += p[v++];
      out.push({ param, at: i, size: n, v: p.slice(v, i + n) }); i += n;
    }
    return i === p.length ? out : null;
  }
  const le = v => v.reduce((a, x, i) => a + x * Math.pow(256, i), 0);   // valeur entiere, petit-boutiste (hypothese : a confirmer)
  root.SHRUB = { HEAD, CMD, MAP_NONE, SLOTS, MIN_PROTO, CATEGORIES, u14, p14, hex, pack7, unpack7, build, parseReply, parseHello, parseState, parseList, parseMap, records, le, text };
  if (typeof module !== 'undefined') module.exports = root.SHRUB;
})(typeof window !== 'undefined' ? window : globalThis);
