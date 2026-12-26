'use strict';
const APP_VERSION = '0.2.5';
const $ = s => document.querySelector(s);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const { SHRUB: S } = window;

// ---------------------------------------------------------------- donnees
// store.presets[k] (k = 0..127 = emplacement tel que le FM-1 le numerote, affiche k+1) = { name, category, user, patch:[octets]|null }
const store = { info: null, map: null, presets: {}, calib: {}, updated: null };
let sel = 0, cur = null, filter = '', midi = { inp: null, out: null }, busyAll = false, stopAll = false;
let count = 0, waiters = new Map(), lock = Promise.resolve(), learn = [], learnTimer = null, lastCC = null;
const chan = () => +$('#midiCh').value - 1;
const nPresets = () => Object.keys(store.presets).length;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const status = t => { $('#status').textContent = t; };

function storeJson() { return JSON.stringify({ version: 1, device: 'M-VAVE FM-1 / Shrub', updated: store.updated, info: store.info, map: store.map, calib: store.calib, count: nPresets(), presets: store.presets }, null, 1); }
function loadStoreJson(text) { const j = JSON.parse(text); store.info = j.info || null; store.map = Array.isArray(j.map) && j.map.length === 128 ? j.map : null; store.presets = j.presets || {}; store.calib = j.calib || {}; store.updated = j.updated || null; return nPresets(); }
async function persist() {
  const M = I18N.M(); if (!window.api) { $('#storeState').textContent = M.browser; return; }
  const r = await window.api.writeStore(storeJson()); $('#storeState').textContent = r.ok ? M.storeState(nPresets(), r.path) : M.saveFail(r.error);
}
let saveTimer = null; const persistSoon = () => { store.updated = new Date().toISOString(); clearTimeout(saveTimer); saveTimer = setTimeout(persist, 800); };

// ---------------------------------------------------------------- dialogue SysEx (une requete a la fois)
const exclusive = fn => { const r = lock.then(fn, fn); lock = r.catch(() => {}); return r; };
function request(cmd, args = [], ms = 1000, tries = 2) {
  return exclusive(async () => {
    if (!midi.out) return null;
    for (let t = 0; t < tries; t++) {
      const c = ++count & 0x7F;
      const p = new Promise(res => { const tm = setTimeout(() => { waiters.delete(c); res(null); }, ms); waiters.set(c, { cmd, res: r => { clearTimeout(tm); waiters.delete(c); res(r); } }); });
      midi.out.send(S.build(cmd, c, args));
      const r = await p; if (r) return r;
    }
    return null;
  });
}
const ok = r => r && r.rc === 0;
// patch en morceaux : reponse = [offset u14][longueur totale u14][version u14][pack7...]
async function readPatch() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const out = []; let total = 0, ver = -1, changed = false;
    do {
      const r = await request(S.CMD.GET_PATCH, S.p14(out.length)); if (!ok(r) || r.data.length < 6) return null;
      const t = S.u14(r.data, 2), v = S.u14(r.data, 4); changed = out.length > 0 && (t !== total || v !== ver); total = t; ver = v;
      const piece = S.unpack7(r.data.slice(6)); if (!piece.length) break; out.push(...piece);
    } while (!changed && out.length < total);
    if (!changed && out.length === total) return out;
  }
  return null;
}
async function hello() {
  const M = I18N.M(), r = await request(S.CMD.HELLO, [], 800, 3);
  if (!ok(r) || r.data.length < 17) { status(M.noAnswer); return false; }
  store.info = S.parseHello(r.data); status(M.connected(store.info) + (store.info.proto < S.MIN_PROTO ? M.protoOld(store.info.proto) : '')); persistSoon(); return store.info.proto >= S.MIN_PROTO;
}
async function readState() {
  const r = await request(S.CMD.STATE); if (!ok(r) || r.data.length < 24) return null;
  const st = S.parseState(r.data); cur = st.slot; return st;
}
async function readList() {
  const M = I18N.M(); if (!(await hello())) return;
  await readState();
  for (let total = 1, n = 0; n < total && n < S.SLOTS;) {
    const r = await request(S.CMD.LIST_PRESETS, [...S.p14(n), 12]); if (!ok(r)) { status(M.rcFail(r ? r.rc : '—')); break; }
    const l = S.parseList(r.data); total = l.total; if (!l.items.length) break;
    l.items.forEach((it, i) => { const k = l.start + i, old = store.presets[k]; store.presets[k] = { ...it, patch: old && old.name === it.name ? old.patch : null }; });
    n = l.start + l.items.length; status(M.reading(n, total));
  }
  if (cur !== null && !store.presets[sel]) sel = cur;
  status(M.listed(nPresets())); persistSoon(); buildList(); render();
}
async function readMap() { const M = I18N.M(), r = await request(S.CMD.SYSTEM, [0]); if (!ok(r) || r.data.length < 257) { status(M.noAnswer); return; } store.map = S.parseMap(r.data); status(M.mapDone(store.map.filter(x => x !== S.MAP_NONE).length)); persistSoon(); render(); }
async function loadAndRead(k) {
  const r = await request(S.CMD.LOAD_PRESET, S.p14(k)); if (!ok(r)) return false;
  cur = k; await sleep(60); const p = await readPatch();
  if (p) { const e = store.presets[k] || (store.presets[k] = { name: '', category: 0, user: false }); e.patch = p; persistSoon(); }
  return !!p;
}
async function readAll() {
  const M = I18N.M(), btn = $('#btnAll'); if (busyAll) { stopAll = true; return; }
  if (!midi.out || !midi.inp) { status(M.noAnswer); return; }
  if (nPresets() < S.SLOTS) await readList();
  busyAll = true; stopAll = false; btn.textContent = M.btnStop; let ko = 0, n = 0;
  for (let k = 0; k < S.SLOTS && !stopAll; k++) { status(M.reading(k + 1, S.SLOTS)); if (await loadAndRead(k)) n++; else ko++; sel = k; buildList(); render(); }
  busyAll = false; btn.textContent = M.btnAll; status(stopAll ? M.cancelled : M.allDone(n, ko)); persist();
}
async function readCurrent() { const st = await readState(); if (!st) { status(I18N.M().noAnswer); return; } const p = await readPatch(); if (p) { const e = store.presets[cur] || (store.presets[cur] = { name: st.name, category: st.category, user: false }); e.patch = p; if (!e.name) e.name = st.name; persistSoon(); } sel = cur; buildList(); render(); }

// Calibrage automatique : pour chaque CC de la table, le FM-1 recoit ce CC a 5 valeurs (CC IN = ON) et on relit le patch :
// on obtient, sans toucher au FM-1, la correspondance valeur CC -> valeur brute du parametre. Ne modifie que le son en cours d'edition (rien n'est sauve) ; le preset est recharge a la fin.
const CAL_SKIP = new Set([0, 1, 14, 15, 32, 64, 120, 121, 122, 123, 124, 125, 126, 127]);
const CAL_VALUES = [127, 96, 64, 32, 10, 0];   // meme ordre que la sonde (127 d'abord) ; un enregistrement absent = valeur par defaut
async function calibrate() {
  const M = I18N.M(), btn = $('#btnCal'); if (busyAll) { stopAll = true; return; }
  if (!midi.out || !midi.inp) { status(M.noAnswer); return; }
  if (!ok(await request(S.CMD.HELLO, [], 800, 2))) { status(M.noAnswer); return; }   // le FM-1 repond-il sur ce port ?
  if (!store.map) await readMap(); if (!store.map) return;
  if (cur === null) await readState();
  const ccs = store.map.map((v, i) => [i, v]).filter(x => x[1] !== S.MAP_NONE && !CAL_SKIP.has(x[0]));
  busyAll = true; stopAll = false; btn.textContent = M.btnStop; const back = cur; let fails = 0;
  for (let n = 0; n < ccs.length && !stopAll; n++) {
    const [cc, param] = ccs[n]; status(M.calibrating(n + 1, ccs.length, cc)); const points = [], seen = [];
    for (const v of CAL_VALUES) {
      midi.out.send([0xB0 | chan(), cc, v]); await sleep(200);
      const p = await readPatch(), rec = p && (S.records(p) || []).find(r => r.param === param);
      fails = p ? 0 : fails + 1; if (fails >= 3) { stopAll = true; break; }
      points.push({ cc: v, v: rec ? rec.v : null }); seen.push(p || null);
    }
    store.calib[cc] = { param, points, follow: followers(seen) }; render();
  }
  if (back !== null) await request(S.CMD.LOAD_PRESET, S.p14(back));
  if (back !== null) { const p = await readPatch(); if (p && store.presets[back]) store.presets[back].patch = p; }
  busyAll = false; btn.textContent = M.btnCal; status(fails >= 3 ? M.noAnswer : stopAll ? M.cancelled : M.calDone(Object.keys(store.calib).length)); persist(); render();
}

// Sonde : envoie a UN CC une suite de valeurs et relit le parametre deux fois (140 ms puis +500 ms) pour distinguer un decalage fixe d'un retard ou d'une hysteresis
let probeRows = null, probeInfo = '';
const PROBE_SEQ = [127, 0, 0, 64, 64, 10, 100, 0, 5, 5];
// parametres dont la valeur varie reellement entre plusieurs lectures du patch (identifie le vrai parametre d'un CC)
function followers(patches) {
  const maps = patches.map(p => { const m = new Map(); if (p) (S.records(p) || []).forEach(r => m.set(r.param, r.v)); return m; });
  const ids = new Set(); maps.forEach(m => m.forEach((_, k) => ids.add(k)));
  const out = []; ids.forEach(id => {
    const vals = maps.map(m => m.has(id) ? S.le(m.get(id)) : null);
    if (new Set(vals.filter(x => x !== null)).size >= 3) { const first = maps.find(m => m.has(id)).get(id); out.push({ param: id, size: first.length, vals }); }
  });
  return out.sort((a, b) => a.param - b.param);
}
let probeFollow = [];
async function probe(cc) {
  const M = I18N.M(); if (busyAll) return;
  if (!midi.out || !midi.inp || !ok(await request(S.CMD.HELLO, [], 800, 2))) { status(M.noAnswer); return; }
  if (!store.map) await readMap(); const param = store.map ? store.map[cc] : S.MAP_NONE;
  if (param === undefined || param === S.MAP_NONE || CAL_SKIP.has(cc)) { status(M.probeNone(cc)); return; }
  busyAll = true; probeRows = []; probeFollow = []; const probePatches = []; probeInfo = `CC ${cc} → ${M.param} ${param}`;
  const raw = p => { const r = p && (S.records(p) || []).find(x => x.param === param); return r ? S.le(r.v) : null; };
  for (const v of PROBE_SEQ) {
    status(M.probing(cc, v)); midi.out.send([0xB0 | chan(), cc, v]); await sleep(140);
    const pa = await readPatch(), a = raw(pa); await sleep(500); const pb = await readPatch(), b = raw(pb); if (pb) probePatches.push(pb);
    probeRows.push({ v, a, b }); render();
  }
  probeFollow = followers(probePatches).map(f => f.param); busyAll = false; status(M.probeDone); render();
}

// ---------------------------------------------------------------- MIDI
function onMidi(ev) {
  const d = ev.data, M = I18N.M();
  if (d[0] === 0xF0) { const r = S.parseReply(d), w = r && waiters.get(r.count); if (w && w.cmd === r.cmd) w.res(r); return; }
  if ((d[0] & 0x0F) !== chan()) return;
  const st = d[0] & 0xF0;
  if (st === 0xC0) { $('#lastIn').textContent = M.lastIn('Program Change ' + d[1]); if (!busyAll) setTimeout(async () => { if (await readState()) { sel = cur; buildList(); render(); } }, 150); }
  else if (st === 0xB0) {
    $('#lastIn').textContent = M.lastIn(`CC ${d[1]} = ${d[2]}`); lastCC = { cc: d[1], val: d[2] };
    clearTimeout(learnTimer); learnTimer = setTimeout(learnRead, 350);
  }
}
// un CC emis par le FM-1 : on relit le patch et on note la valeur du parametre qu'il commande (calibrage de l'echelle)
async function learnRead() {
  if (busyAll || !lastCC) return; const { cc, val } = lastCC, param = store.map ? store.map[cc] : undefined;
  const p = await readPatch(); if (!p) return;
  const recs = S.records(p) || [], rec = param !== undefined && param !== S.MAP_NONE ? recs.find(r => r.param === param) : null;
  learn.unshift({ cc, val, param, v: rec ? rec.v : null }); learn = learn.slice(0, 60);
  const e = store.presets[cur]; if (e) { e.patch = p; persistSoon(); } render();
}
function bindPorts() {
  const a = bindPorts.access; if (!a) return;
  if (midi.inp) midi.inp.onmidimessage = null;
  midi.inp = a.inputs.get($('#midiIn').value) || null; midi.out = a.outputs.get($('#midiOut').value) || null;
  if (midi.inp) midi.inp.onmidimessage = onMidi;
  const isFm = p => !p || /fm-?1|m-?vave|shrub/i.test(p.name); $('#portWarn').textContent = isFm(midi.inp) && isFm(midi.out) ? '' : I18N.M().portWarn;
  try { localStorage.setItem('shrub.in', $('#midiIn').value); localStorage.setItem('shrub.out', $('#midiOut').value); localStorage.setItem('shrub.ch', $('#midiCh').value); } catch (e) {}
  render();
}
async function initMidi() {
  const M = I18N.M(), st = $('#midiState');
  if (!navigator.requestMIDIAccess) { st.textContent = M.midiNone; return; }
  try {
    const a = await navigator.requestMIDIAccess({ sysex: true }); bindPorts.access = a;
    const fill = (selEl, ports, key) => {
      selEl.textContent = ''; selEl.append(new Option('—', ''));
      let saved = ''; try { saved = localStorage.getItem(key) || ''; } catch (e) {}
      for (const p of ports.values()) selEl.append(new Option(p.name, p.id));
      const hit = [...ports.values()].find(p => p.id === saved) || [...ports.values()].find(p => /fm-?1|m-?vave|shrub/i.test(p.name));
      if (hit) selEl.value = hit.id;
    };
    const refill = () => { fill($('#midiIn'), a.inputs, 'shrub.in'); fill($('#midiOut'), a.outputs, 'shrub.out'); st.textContent = M.midiOk(a.inputs.size, a.outputs.size); bindPorts(); };
    a.onstatechange = refill; refill();
  } catch (e) { st.textContent = M.midiDenied + e.message; }
}

// ---------------------------------------------------------------- affichage
const table = (cols, rows) => { const t = el('table', 't'), h = el('tr'); cols.forEach(c => h.appendChild(el('th', '', c))); t.appendChild(h); rows.forEach(r => { const tr = el('tr'); r.forEach(c => tr.appendChild(el('td', '', String(c)))); t.appendChild(tr); }); return t; };
function render() {
  const M = I18N.M(), panel = $('#panel'); panel.innerHTML = '';
  const e = store.presets[sel];
  $('#pname').textContent = e ? e.name : ''; $('#pnum').textContent = e ? M.slotNo(sel + 1) + (e.category !== undefined ? ' · ' + S.CATEGORIES[e.category] : '') + (cur === sel ? ' ●' : '') : '';
  $('#btnReadPatch').disabled = !midi.out;
  const sec = el('div', 'sec wide'); sec.appendChild(el('h3', '', M.hexTitle)); sec.appendChild(el('div', 'hint', M.hexHint));
  const recs = e && e.patch ? S.records(e.patch) : null;
  if (recs) { const w = el('div', 'tscroll'); w.appendChild(table([M.param, M.size, M.bytes, M.value], recs.map(r => [r.param, r.v.length, r.v.map(S.hex).join(' '), S.le(r.v)]))); sec.appendChild(w); } else sec.appendChild(el('div', 'hint', M.noPatch));
  panel.appendChild(sec);
  const lr = el('div', 'sec wide'); lr.appendChild(el('h3', '', M.learnTitle)); lr.appendChild(el('div', 'hint', M.learnHint));
  if (learn.length) { const b = el('button', 'ghost', M.learnClear); b.onclick = () => { learn = []; render(); }; lr.appendChild(b); const w = el('div', 'tscroll'); w.appendChild(table(M.learnCols, learn.map(x => [x.cc, x.val, x.param === undefined ? '?' : (x.param === S.MAP_NONE ? '—' : x.param), x.v ? x.v.map(S.hex).join(' ') + ' (' + S.le(x.v) + ')' : '—']))); lr.appendChild(w); }
  panel.appendChild(lr);
  if (probeRows) { const pr = el('div', 'sec wide'); pr.appendChild(el('h3', '', M.probeTitle + ' — ' + probeInfo)); pr.appendChild(el('div', 'hint', M.probeHint));
    const f = x => x === null ? '—' : x + ' (' + (x / 65535 * 127).toFixed(1) + ')'; pr.appendChild(Object.assign(document.createElement('p'), { className: 'hint', textContent: M.probeFollow + ' ' + (probeFollow.length ? probeFollow.join(', ') : '—') })); pr.appendChild(table([M.probeCols[0], M.probeCols[1], M.probeCols[2]], probeRows.map(x => [x.v, f(x.a), f(x.b)]))); panel.appendChild(pr); }
  const cs = Object.keys(store.calib).map(Number).sort((a, b) => a - b);
  if (cs.length) { const cp = el('div', 'sec wide'); cp.appendChild(el('h3', '', M.calTitle)); cp.appendChild(el('div', 'hint', M.calHint)); const w = el('div', 'tscroll');
    w.appendChild(table(['CC', M.param, M.size, ...CAL_VALUES.map(v => 'CC=' + v), M.calFollow], cs.map(c => { const k = store.calib[c], n = k.points.find(x => x.v); return [c, k.param, n ? n.v.length : '?', ...k.points.map(x => x.v ? S.le(x.v) : 'abs'), (k.follow && k.follow.length) ? k.follow.map(f => f.param + (f.size !== 2 ? ' (' + f.size + 'o)' : '')).join(', ') : '—']; }))); cp.appendChild(w); panel.appendChild(cp); }
  if (store.map) { const mp = el('div', 'sec wide'); mp.appendChild(el('h3', '', M.mapTitle)); mp.appendChild(el('div', 'hint', M.mapHint)); const w = el('div', 'tscroll'); w.appendChild(table(['CC', M.param], store.map.map((v, i) => [i, v]).filter(x => x[1] !== S.MAP_NONE))); mp.appendChild(w); panel.appendChild(mp); }
  $('#foot').textContent = 'FM1 Shrub Editor Lite v' + APP_VERSION;
}
function buildList() {
  const ul = $('#list'); ul.innerHTML = ''; const f = filter.toLowerCase();
  for (let k = 0; k < S.SLOTS; k++) {
    const p = store.presets[k]; if (!p) continue;
    if (f && !(p.name.toLowerCase().includes(f) || String(k + 1) === f)) continue;
    const li = el('li', k === sel ? 'sel' : ''); li.appendChild(el('b', '', String(k + 1))); li.appendChild(el('span', '', p.name + (p.user ? ' ★' : '') + (p.patch ? '' : ' ·')));
    li.onclick = async () => { sel = k; buildList(); render(); if (midi.out && midi.inp && !busyAll) { await loadAndRead(k); buildList(); render(); } };
    ul.appendChild(li);
  }
}
function wire() {
  $('#btnConnect').onclick = async () => { await hello(); await readState(); if (cur !== null) { sel = cur; } render(); };
  $('#btnList').onclick = readList; $('#btnMap').onclick = readMap; $('#btnAll').onclick = readAll; $('#btnCal').onclick = calibrate; $('#btnProbe').onclick = () => probe(+$('#ccTest').value); $('#btnReadPatch').onclick = readCurrent;
  $('#search').oninput = e => { filter = e.target.value; buildList(); };
  $('#midiIn').onchange = $('#midiOut').onchange = $('#midiCh').onchange = bindPorts;
  $('#langToggle').onclick = () => I18N.setLang(I18N.lang() === 'fr' ? 'en' : 'fr');
  const ch = $('#midiCh'); for (let i = 1; i <= 16; i++) ch.append(new Option(String(i), String(i)));
  try { ch.value = localStorage.getItem('shrub.ch') || '1'; } catch (e) {}
}
async function init() {
  I18N.onChange(() => { I18N.apply(); $('#langToggle').textContent = I18N.lang() === 'fr' ? 'EN' : 'FR'; if (!busyAll) { $('#btnAll').textContent = I18N.M().btnAll; $('#btnCal').textContent = I18N.M().btnCal; } render(); });
  wire(); I18N.apply(); $('#langToggle').textContent = I18N.lang() === 'fr' ? 'EN' : 'FR';
  if (window.api) { const r = await window.api.readStore(); if (r.ok) { try { const n = loadStoreJson(r.text); $('#storeState').textContent = I18N.M().storeState(n, r.path); } catch (e) { $('#storeState').textContent = I18N.M().saveFail(e.message); } } }
  const first = Object.keys(store.presets).map(Number).sort((a, b) => a - b)[0]; if (first !== undefined) sel = first;
  buildList(); render(); initMidi();
}
init();
