'use strict';
/* Construit max-device/FM1_LiteControler_<version>.amxd (device MIDI Max for Live) a partir de max-device/ccmap.json :
   un [live.dial] par CC -> [ctlout <cc>] ; un module v8 qui, sur Program Change, lit le patch du preset dans le JSON de l'editeur
   et envoie « set <valeur> » aux controles (aucun CC renvoye). Usage : node tools/build_device.js [version]   (defaut : v1) */
const fs = require('fs'), path = require('path');
const VERSION = process.argv[2] || 'v1';
const CCMAP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'max-device', 'ccmap.json'), 'utf-8'));
const OUT = path.join(__dirname, '..', 'max-device', `FM1_LiteControler_${VERSION}.amxd`);

// noms : ecran du FM-1 quand on les connait (A POS, B POS, CUTOFF, RES, reverb MIX / WIDTH / DECAY), sinon guide Shrub (annexe C) ; groupes = onglets du device
const GROUPS = [
  ['OSC', { 20: 'A Pos', 21: 'B Pos', 22: 'Warp A', 23: 'Warp B', 24: 'Level A', 25: 'Level B', 26: 'Sub', 27: 'Noise', 28: 'Detune A', 29: 'Detune B', 30: 'Blend A' }],
  ['FILTER', { 31: 'Flt Mix', 74: 'Cutoff', 71: 'Res', 70: 'Drive', 79: 'Fat', 80: 'Env2>Cut' }],
  ['ENV / LFO', { 73: 'E1 Atk', 75: 'E1 Dec', 78: 'E1 Sus', 72: 'E1 Rel', 81: 'E2 Atk', 82: 'E2 Dec', 83: 'E2 Sus', 85: 'E2 Rel', 76: 'LFO1 Rate', 77: 'LFO2 Rate', 86: 'LFO3 Rate', 87: 'LFO4 Rate' }],
  ['FX', { 90: 'Hyper', 92: 'Distort', 104: 'Dist Drv', 93: 'Chorus', 95: 'Phaser', 102: 'Flanger', 94: 'Delay', 105: 'Dly Fdbk', 91: 'Rev Mix', 106: 'Rev Width', 107: 'Rev Decay', 103: 'Compr', 108: 'FX Fl Cut', 109: 'FX Fl Res', 110: 'FX Fl Mix', 111: 'EQ 111', 112: 'EQ 112' }],
  ['PERF', { 16: 'Macro 1', 17: 'Macro 2', 18: 'Macro 3', 19: 'Macro 4', 5: 'Glide', 7: 'Level', 113: 'Arp Rate', 114: 'Arp Gate' }],
  ['BASS', { 12: 'Bass Lvl', 13: 'Bass Gld', 89: 'Bass Wave', 115: 'Bass Cut', 116: 'Bass Res', 117: 'Bass Env', 118: 'Bass Dec', 119: 'Bass Acc' }]
];
const NAMES = {}, GRP = {}, ORDER = [];
GROUPS.forEach(([g, o], gi) => Object.entries(o).forEach(([cc, n]) => { if (NAMES[cc]) throw new Error('CC en double : ' + cc); NAMES[cc] = n; GRP[cc] = gi; ORDER.push(+cc); }));
const missing = Object.keys(CCMAP).filter(c => !(c in NAMES)); if (missing.length) throw new Error('CC sans nom : ' + missing);
const extra = ORDER.filter(c => !CCMAP[c]); if (extra.length) throw new Error('nom sans CC : ' + extra);

const HEADER = Buffer.from('616d7066040000006d6d6d6d6d6574610400000000000000', 'hex');   // ampf / mmmm / meta : device MIDI (identique aux devices MIDI existants)
const COLS = 9, W = 62, X0 = 8, Y0 = [42, 104];
let nid = 1; const id = () => 'obj-' + (nid++);
const boxes = [], lines = [], parameters = {};
const link = (s, so, d, di) => lines.push({ patchline: { destination: [d, di], source: [s, so] } });
const MAP = {}; const dialIds = [];
const pos = {}; GROUPS.forEach(([g, o]) => Object.keys(o).forEach((cc, i) => { pos[cc] = i; }));
ORDER.forEach((cc) => {
  const i = pos[cc], r = Math.floor(i / COLS), c = i % COLS, did = id(), oid = id(), vn = 'cc' + cc, m = CCMAP[cc];
  MAP[cc] = { g: GRP[cc], o: vn, p: m.p, s: m.s, k: m.k, max: m.max, d: m.d };
  boxes.push({ box: { id: did, maxclass: 'live.dial', numinlets: 1, numoutlets: 2, outlettype: ['', 'float'], parameter_enable: 1, varname: vn, ...(GRP[cc] ? { hidden: 1 } : {}),
    patching_rect: [20 + (i % 31) * 50, 120 + GRP[cc] * 60, 56, 48], presentation: 1, presentation_rect: [X0 + c * W, Y0[r], 56, 48],
    saved_attribute_attributes: { valueof: { parameter_longname: NAMES[cc] + ' (CC ' + cc + ')', parameter_mmax: 127, parameter_modmode: 0, parameter_shortname: NAMES[cc], parameter_type: 1, parameter_unitstyle: 0 } } } });
  boxes.push({ box: { id: oid, maxclass: 'newobj', numinlets: 3, numoutlets: 0, fontname: 'Arial Bold', fontsize: 10, patching_rect: [20 + (i % 31) * 50, 500 + GRP[cc] * 30, 50, 20], text: 'ctlout ' + cc } });
  link(did, 0, oid, 0); parameters[did] = [NAMES[cc] + ' (CC ' + cc + ')', NAMES[cc], 0];
});
const mi = id(), mo = id(), vm = id(), lb = id(), cm = id(), tb = id(), pp = id();
boxes.push({ box: { id: mi, maxclass: 'newobj', numinlets: 1, numoutlets: 1, outlettype: ['int'], fontname: 'Arial Bold', fontsize: 10, patching_rect: [20, 20, 40, 20], text: 'midiin' } });
boxes.push({ box: { id: mo, maxclass: 'newobj', numinlets: 1, numoutlets: 0, fontname: 'Arial Bold', fontsize: 10, patching_rect: [20, 700, 47, 20], text: 'midiout' } });
const code = fs.readFileSync(path.join(__dirname, 'max_device.tpl.js'), 'utf-8').replace('__MAP__', JSON.stringify(MAP)).replace('__BUILD__', 'build ' + new Date().toISOString().slice(5, 16).replace('T', ' '));
new Function('inlets', 'outlets', 'outlet', 'Dict', 'Task', code.replace(/^inlets = 1;\noutlets = 2;/m, ''));
boxes.push({ box: { id: vm, maxclass: 'v8.codebox', filename: '', numinlets: 1, numoutlets: 2, outlettype: ['', ''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [300, 20, 420, 130], code } });
boxes.push({ box: { id: lb, maxclass: 'newobj', numinlets: 1, numoutlets: 1, outlettype: ['bang'], fontname: 'Arial Bold', fontsize: 10, patching_rect: [200, 20, 60, 20], text: 'loadbang' } });
boxes.push({ box: { id: cm, maxclass: 'comment', varname: 'presetinfo', numinlets: 1, numoutlets: 0, fontname: 'Arial Bold', fontsize: 12, text: 'FM-1 Shrub', textcolor: [1, 1, 1, 1], patching_rect: [740, 20, 300, 40], presentation: 1, presentation_rect: [GROUPS.length * W + 24, 2, 300, 34] } });
boxes.push({ box: { id: tb, maxclass: 'live.tab', varname: 'pages', numinlets: 1, numoutlets: 3, outlettype: ['', '', 'float'], parameter_enable: 1, fontsize: 9, num_lines_patching: 1, num_lines_presentation: 1,
  patching_rect: [200, 60, 372, 22], presentation: 1, presentation_rect: [X0, 6, GROUPS.length * W, 24], saved_attribute_attributes: { valueof: { parameter_initial_enable: 0, parameter_visible: 2, parameter_enum: GROUPS.map(g => g[0]), parameter_longname: 'Onglets', parameter_mmax: GROUPS.length - 1, parameter_modmode: 0, parameter_shortname: 'Onglets', parameter_type: 2 } } } });
boxes.push({ box: { id: pp, maxclass: 'newobj', numinlets: 1, numoutlets: 1, outlettype: [''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [200, 90, 60, 20], text: 'prepend tab' } });
const tp = id(); boxes.push({ box: { id: tp, maxclass: 'newobj', numinlets: 1, numoutlets: 2, outlettype: ['', ''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [560, 400, 80, 20], text: 'thispatcher' } });
parameters[tb] = ['Onglets', 'Onglets', 0];
link(tb, 0, pp, 0); link(pp, 0, vm, 0); link(vm, 1, tp, 0);
link(mi, 0, mo, 0); link(mi, 0, vm, 0); link(lb, 0, vm, 0); link(vm, 0, cm, 0);
const width = GROUPS.length * W + 24 + 300;
const root = { patcher: { fileversion: 1, appversion: { major: 9, minor: 1, revision: 4, architecture: 'x64', modernui: 1 }, classnamespace: 'box', rect: [134, 134, 1500, 700], openrect: [0, 0, 0, 169], openrectmode: 0, openinpresentation: 1,
  default_fontsize: 10, default_fontname: 'Arial Bold', gridsize: [8, 8], boxanimatetime: 500, boxes, lines, parameters, latency: 0, is_mpe: 0, external_mpe_tuning_enabled: 0, minimum_live_version: '', minimum_max_version: '', platform_compatibility: 0,
  project: { version: 1, creationdate: 3590052786, modificationdate: 3590052786, viewrect: [0, 0, 300, 500], autoorganize: 1, hideprojectwindow: 1, showdependencies: 1, autolocalize: 0, contents: { patchers: {} }, layout: {}, searchpath: {}, detailsvisible: 0, amxdtype: 1835887981, readonly: 0, devpathtype: 0, devpath: '.', sortmode: 0, viewmode: 0, includepackages: 0 },
  autosave: 0, saved_attribute_attributes: { default_plcolor: { expression: '' } }, oscreceiveudpport: 0 } };
const json = Buffer.from(JSON.stringify(root, null, '\t').replace(/\n/g, '\r\n') + '\0', 'utf-8');
const len = Buffer.alloc(4); len.writeUInt32LE(json.length); fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([HEADER, Buffer.from('ptch', 'latin1'), len, json]));
console.log(`${ORDER.length} controles (${GROUPS.length} onglets) -> ${OUT} (${Math.round(fs.statSync(OUT).size / 1024)} Ko, largeur ${width})`);
