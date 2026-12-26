# Simulation (Playwright, FM-1 simule selon le protocole SysEx de l'editeur Shrub) : HELLO, liste des 128 presets, chargement + lecture du patch par morceaux, table des CC, CC emis -> calibrage, persistance.
import sys, pathlib, json
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
INIT = """
window.__out=[]; window.__store=null; window.__cur=0;
window.__ovr={};
const patchOf=k=>{const p=[];for(let i=0;i<100;i++)p.push(i%200, 1, (i in window.__ovr)?window.__ovr[i]:((k+i)&0x7F));return p};
const nm=k=>('PRESET '+(k+1)).padEnd(16,'\\0');
const inp={id:'i',name:'M-VAVE FM-1',onmidimessage:null}; window.__inp=inp;
const out={id:'o',name:'M-VAVE FM-1',send:d=>{d=Array.from(d);window.__out.push(d);
  if(d[0]===0xB0){const par=d[1]===74?20:(d[1]===71?21:-1);if(par>=0)window.__ovr[par]=Math.round(Math.round(d[2]*100/127)*1.27);return}
  if(d[0]!==0xF0||d[1]!==0x22)return; const cmd=d[4],c=d[5],a=d.slice(6,-1),S=window.SHRUB; let r=[];
  const p14=S.p14,u14=S.u14;
  if(cmd===0x20){r=[...p14(7),0,0,0,0,0,...p14(318),...p14(100),...p14(128),...p14(90),0,...[0x32,0x2E,0x31,0x38].map(x=>x),0]}
  else if(cmd===0x21){r=[...p14(window.__cur),...p14(128),2,1,...[...nm(window.__cur)].map(ch=>ch.charCodeAt(0)),...p14(300),...p14(1),...p14(124)]}
  else if(cmd===0x24){window.__cur=u14(a)&127;window.__ovr={}}
  else if(cmd===0x25){const st=u14(a),n=a[2];r=[...p14(st),...p14(128)];for(let k=st;k<128&&k<st+n;k++){r.push(k%7,k>=100?1:0,...[...nm(k)].map(ch=>ch.charCodeAt(0)))}}
  else if(cmd===0x22){const at=u14(a),P=patchOf(window.__cur);r=[...p14(at),...p14(P.length),...p14(1),...S.pack7(P.slice(at,at+256))]}
  else if(cmd===0x2F&&a[0]===0){r=[0];for(let i=0;i<128;i++)r.push(...p14(i===74?20:(i===71?21:0x3FFF)))}
  else return;
  const m=[0xF0,0x22,0x24,0x35,cmd+0x10,c,0,...r,0xF7]; setTimeout(()=>inp.onmidimessage&&inp.onmidimessage({data:new Uint8Array(m)}),3)}};
const acc={inputs:new Map([['i',inp]]),outputs:new Map([['o',out]]),onstatechange:null};
navigator.requestMIDIAccess=async()=>acc;
window.api={readStore:async()=>window.__store?{ok:true,text:window.__store,path:'x'}:{ok:false},writeStore:async t=>{window.__store=t;return{ok:true,path:'x'}}};
"""
ok = True
def chk(n, c):
    global ok; ok &= bool(c); print('OK  ' if c else 'FAIL', n)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.add_init_script('try{localStorage.setItem("shrub.lang","fr")}catch(e){}'); pg.add_init_script(INIT)
    pg.goto((root / 'renderer' / 'index.html').as_uri()); pg.wait_for_timeout(300)
    chk('ports detectes', pg.eval_on_selector('#midiIn', 'e=>e.value') == 'i')
    pg.click('#btnConnect'); pg.wait_for_timeout(300)
    chk('HELLO : version', 'Shrub 2.18' in pg.inner_text('#status'))
    pg.click('#btnList'); pg.wait_for_function("document.querySelectorAll('#list li').length===128", timeout=20000)
    chk('128 presets listes', True)
    chk('noms', pg.inner_text('#list li:nth-child(1) span').startswith('PRESET 1') and pg.inner_text('#list li:nth-child(128) span').startswith('PRESET 128'))
    pg.click('#btnMap'); pg.wait_for_timeout(300)
    chk('table des CC', 'CC' in pg.inner_text('#panel') and '20' in pg.inner_text('#panel'))
    pg.click('#list li:nth-child(5)'); pg.wait_for_function("document.querySelectorAll('.tscroll table tr').length>100", timeout=8000)
    chk('LOAD envoye', pg.evaluate("window.__out.some(d=>d[4]===0x24&&d[6]===4)"))
    chk('patch lu en 2 morceaux (100 enregistrements)', pg.evaluate("window.__out.filter(d=>d[4]===0x22).length")>=2 and pg.eval_on_selector_all('#panel > .sec:first-child table tr', 'l=>l.length') == 101)
    chk('nom affiche', pg.inner_text('#pname') == 'PRESET 5' and 'Preset 5' in pg.inner_text('#pnum'))
    # un CC 74 emis par le FM-1 : lecture du patch + valeur du parametre 20 (= (k+20)&0x7F, k=4 -> 24)
    pg.evaluate("window.__inp.onmidimessage({data:new Uint8Array([0xB0,74,99])})"); pg.wait_for_timeout(900)
    chk('calibrage CC 74 -> param 20 = 24', '74' in pg.inner_text('#panel') and '18 (24)' in pg.inner_text('#panel'))
    pg.evaluate("window.__cur=9; window.__inp.onmidimessage({data:new Uint8Array([0xC0,9])})"); pg.wait_for_timeout(500)
    chk('Program Change suivi', pg.inner_text('#pname') == 'PRESET 10')
    pg.wait_for_timeout(1000); st = json.loads(pg.evaluate('window.__store'))
    chk('persistance JSON', st['count'] == 128 and len(st['presets']['4']['patch']) == 300 and st['map'][74] == 20)
    pg.click('#btnCal'); pg.wait_for_function("document.querySelector('#status').textContent.includes('calibrés')", timeout=60000)
    chk('calibrage : CC envoyes', pg.evaluate("window.__out.filter(d=>d[0]===0xB0&&d[1]===74).length") == 6 and pg.evaluate("window.__out.filter(d=>d[0]===0xB0&&d[1]===14).length") == 0)
    chk('calibrage : table', 'Calibrage : valeur brute' in pg.inner_text('#panel') or 'CALIBRAGE' in pg.inner_text('#panel').upper())
    chk('preset recharge a la fin', pg.evaluate("window.__out.filter(d=>d[0]===0xF0&&d[4]===0x24).length") >= 2)
    st = json.loads(pg.evaluate('window.__store')); pg.wait_for_timeout(1000); st = json.loads(pg.evaluate('window.__store'))
    chk('calib persistee (127 -> 127)', st['calib']['74']['param'] == 20 and st['calib']['74']['points'][0]['v'] == [127])
    pg.fill('#ccTest','74'); pg.click('#btnProbe'); pg.wait_for_function("document.querySelector('#status').textContent.includes('Sonde terminée')", timeout=30000)
    chk('sonde : 10 lignes', pg.eval_on_selector_all('#panel .sec table:has(th:text("CC envoyé")) tr', 'l=>l.length') == 11)
    chk('pas d\'avertissement de port', pg.inner_text('#portWarn') == '')
    pg.click('#langToggle'); chk('bascule EN', 'Connect' in pg.inner_text('#btnConnect'))
    chk('aucune erreur JS', not errs); print(errs)
    b.close()
print('TOUT OK' if ok else 'ECHEC'); sys.exit(0 if ok else 1)
