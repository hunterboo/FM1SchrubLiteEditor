// Autotest du codec SysEx Shrub (donnees synthetiques ; rien de Xfer/M-VAVE dans le depot). Usage : node tools/selftest.js
const S = require('../renderer/shrub.js');
let bad = 0; const fail = m => { bad++; console.log('KO  ' + m); }, eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) fail(m + ' : ' + JSON.stringify(a) + ' != ' + JSON.stringify(b)); };
for (const n of [0, 1, 6, 7, 8, 13, 14, 15, 200]) { const a = Array.from({ length: n }, (_, i) => (i * 37 + 11) & 0xFF); eq(S.unpack7(S.pack7(a)), a, 'pack7 ' + n); }
eq(S.p14(300), [44, 2], 'p14'); eq(S.u14([44, 2]), 300, 'u14');
eq(S.build(0x25, 3, [0, 0, 12]), [0xF0, 0x22, 0x24, 0x35, 0x25, 3, 0, 0, 12, 0xF7], 'build');
const rep = S.parseReply([0xF0, 0x22, 0x24, 0x35, 0x35, 3, 0, 9, 8, 0xF7]); eq([rep.cmd, rep.count, rep.rc, rep.data], [0x25, 3, 0, [9, 8]], 'parseReply');
if (S.parseReply([0xF0, 0x22, 0x24, 0x35, 0x25, 3, 0xF7])) fail('une requete n\'est pas une reponse');
// patch : parametre 7 (1 octet), parametre 300 = 255 + 45 (2 octets de valeur apres l'extension)
const patch = [7, 1, 200, 255, 3, 45, 0x34, 0x12]; const r = S.records(patch);
eq(r.map(x => [x.param, x.v]), [[7, [200]], [300, [0x34, 0x12]]], 'records'); eq(S.le(r[1].v), 0x1234, 'le');
if (S.records([7, 5, 1]) !== null) fail('patch tronque non detecte');
eq(S.parseHello([7, 0, 0, 0, 0, 0, 0, 62, 2, 100, 0, 0, 1, 90, 0, 0, 0x32, 0x2E, 0x31, 0x38, 0]).version, '2.18', 'version');
console.log('selftest : ' + bad + ' anomalie(s)'); process.exit(bad ? 1 : 0);
