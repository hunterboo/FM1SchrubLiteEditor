// FM-1 Shrub LiteControler - initialisation des controles depuis le JSON de l'editeur (injecte par tools/build_device.js).
// Entrees : octets bruts de [midiin] (Program Change), bang de [loadbang]. Sortie 0 : texte du commentaire (numero + nom du preset).
// Les controles sont mis a jour par « set <valeur> » : aucune sortie, donc aucun CC renvoye au FM-1.
inlets = 1;
outlets = 2;

var MAP = __MAP__;          // cc -> {g: onglet, o: varname du controle, p: parametre du patch, s: taille (octets), k: lin | sq | cut | bip | step | none, max: pleine echelle, d: zero | max | null (valeur d'un enregistrement absent)}
var DEFAULT_PATHS = ["~/AppData/Roaming/FM1 Shrub Editor Lite/ShrubPresets.json"];
var BUILD = "__BUILD__";
var dict = null, lastLoad = 0, inited = false, lastPC = -1;
var rs = 0, d1 = 0, cnt = 0, need = 2, inSysex = false;

function label(l1, l2) { outlet(0, "set", l1 + (l2 ? "\n" + l2 : "")); }
function msg_int(b) {
    if (b >= 0xF8) return;
    if (b >= 0x80) {
        if (b === 0xF0) { inSysex = true; rs = 0; return; }
        if (b === 0xF7) { inSysex = false; return; }
        if (b >= 0xF0) { rs = 0; return; }
        rs = b; need = ((b & 0xF0) === 0xC0 || (b & 0xF0) === 0xD0) ? 1 : 2; cnt = 0; inSysex = false; return;
    }
    if (inSysex || !rs) return;
    if (cnt === 0) { d1 = b; if (need === 1) handle(rs, d1); else cnt = 1; return; }
    cnt = 0; handle(rs, d1, b);
}
function handle(st, a, b) {
    if ((st & 0xF0) === 0xB0) { var m = MAP[a]; if (m) setCtl(m.o, b); return; }     // CC entrant (clip Live, potard du FM-1) : le controle suit, sans rien renvoyer
    if ((st & 0xF0) !== 0xC0) return;
    if (new Date().getTime() - lastLoad > 10000) load();     // l'editeur a pu mettre le JSON a jour
    lastPC = a; show(a);
}
function load() {
    var ok = false;
    for (var i = 0; i < DEFAULT_PATHS.length && !ok; i++) {
        try { var d = new Dict(); d.import_json(DEFAULT_PATHS[i]); var ks = d.getkeys("presets"); if (ks !== null && ks !== undefined) { dict = d; ok = true; } } catch (e) { }
    }
    lastLoad = new Date().getTime();
    if (!ok) { dict = null; label("JSON introuvable", "Lancer l'editeur FM-1"); }
    return ok;
}
function setCtl(name, v) {
    var o = this.patcher.getnamed(name);
    if (o) o.message("set", v);
}
// enregistrements du patch : [param][taille][octets...] ; parametre 255 = extension (parametre reel = 255 + premier octet)
function records(p) {
    var out = {}, i = 0;
    while (i + 1 < p.length) {
        var pr = p[i], sz = p[i + 1], v = [], j;
        if (i + 2 + sz > p.length) break;
        for (j = 0; j < sz; j++) v.push(p[i + 2 + j]);
        i += 2 + sz;
        if (pr === 255) { if (v.length < 1) break; pr = 255 + v[0]; v = v.slice(1); }
        out[pr] = v;
    }
    return out;
}
function le(v) { var n = 0, m = 1; for (var i = 0; i < v.length; i++) { n += v[i] * m; m *= 256; } return n; }
function clamp(x) { return Math.max(0, Math.min(127, Math.round(x))); }
function toKnob(m, v) {
    var n = le(v);
    if (m.k === "lin" || m.k === "cut") return clamp(n * 127 / m.max);
    if (m.k === "sq") return clamp(127 * Math.sqrt(n / m.max));
    if (m.k === "step") return clamp(n * 127 / m.max);
    if (m.k === "bip") { if (n >= 32768) n -= 65536; return clamp((n + 32767) * 127 / 65534); }
    return null;
}
function getPatch(slot) {
    var p = null;
    try { p = dict.get("presets::" + slot + "::patch"); } catch (e) { p = null; }
    if (p === null || p === undefined || typeof p === "string" || typeof p.length !== "number") return null;
    return p;
}
function show(slot) {
    if (!dict) return;
    var nm = null;
    try { nm = dict.get("presets::" + slot + "::name"); } catch (e) { nm = null; }
    var head = "Preset " + (slot + 1);
    if (nm === null || nm === undefined) { label(head + " (absent du JSON)", ""); return; }
    var p = getPatch(slot);
    if (!p) { label(head + "\n" + nm, "patch non lu : lancer « Lire tous les patchs »"); return; }
    var r = records(p);
    for (var cc in MAP) {
        var m = MAP[cc], v = r[m.p];
        if (m.k === "none") continue;
        if (v === undefined) {                       // absent = valeur par defaut du parametre
            if (m.d === "zero") setCtl(m.o, 0); else if (m.d === "max") setCtl(m.o, 127);
            continue;
        }
        var k = toKnob(m, v);
        if (k !== null) setCtl(m.o, k);
    }
    label(head + "\n" + nm, "");
}
// onglets : les controles du groupe courant sont affiches, les autres masques (meme emplacement dans la presentation)
function tab(i) {
    for (var cc in MAP) outlet(1, "script", (MAP[cc].g === i) ? "show" : "hide", MAP[cc].o);
}
function init() { if (inited) return; inited = true; tab(0); if (load()) label("JSON charge", ""); }
function bang() { loadbang(); }
function loadbang() { var t = new Task(init, this); t.schedule(800); }
