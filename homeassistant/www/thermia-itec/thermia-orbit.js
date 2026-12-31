/* Thermia Orbit – independent read-only Home Assistant card. */
function thermiaEntityPrefix(config) {
  const raw = String((config && config.prefix) || "thermia_itec").trim().replace(/_+$/g, "");
  return (raw || "thermia_itec") + "_thermia_";
}
function thermiaOrbitDefaults(config) {
  const p = thermiaEntityPrefix(config);
  return {
    hz: `sensor.${p}compressor_frequency_oem`,
    rpm: `sensor.${p}meny_info_utedel_flakt_1_varvt_0820_ord11`,
    out: `sensor.${p}utetemperatur_pump_07d0`,
    ambient: `sensor.${p}utedel_omgivningstemperatur_0820`,
    room: `sensor.${p}rumstemperatur_080c`,
    target: `sensor.${p}rumsborvarde_03f4`,
    tank: `sensor.${p}tank_07d0`,
    top: `sensor.${p}varmvatten_topp_07d0`,
    mid: `sensor.${p}varmvatten_mitt_kandidat_07d0`,
    weighted: `sensor.${p}viktad_varmvattentemp_kandidat_0848_ord9`,
    start: `sensor.${p}meny_varmvatten_start_041d`,
    stop: `sensor.${p}meny_varmvatten_stopp_0424`,
    power: "",
    energy: "",
    forward: `sensor.${p}element_framledning`,
    ret: `sensor.${p}element_retur`,
    valid: `binary_sensor.${p}elementvatten_giltigt`,
    heat: `binary_sensor.${p}varme_aktiv_byggnad_0864_b0`,
    dhw: `binary_sensor.${p}varmvatten_aktiv_0864_b1`,
    topup: `binary_sensor.${p}varmvatten_topp_up_aktiv_0864_b2`,
    defrost: `binary_sensor.${p}avfrostning_pagar_alla`,
    valve: `binary_sensor.${p}varmvattenventil_07dd_b0`,
    dhw_block: `binary_sensor.${p}kalender_f1_varmvatten_blockerat_aktiv_05bb`,
    topstop: `sensor.${p}meny_varmvatten_toppv_stopp_0421`,
    phase: `sensor.${p}varmvatten_beredningsfas_indikering`,
    flowF: `binary_sensor.${p}lab_flodesvakt_kandidat_082e_b3`,
    bus: `binary_sensor.${p}bus_ok`,
    age: `sensor.${p}gateway_last_frame_age`,
    pa: `sensor.${p}cirkulationspump_klass_a_kondensor_kandidat_07d0_ord16`,
    pb: `sensor.${p}extra_cirkulationspump_varmekrets_kandidat_07d0_ord17`,
    pressure: `sensor.${p}meny_info_utedel_hogtryck_0820_ord16`,
    current: `sensor.${p}meny_info_utedel_strom_0820_ord10`,
  };
}
function thermiaOrbitLegacy(config) {
  const p = thermiaEntityPrefix(config);
  return {
    "sensor.thermia_elementvatten_fram": `sensor.${p}element_framledning`,
    "sensor.thermia_elementvatten_retur": `sensor.${p}element_retur`,
    "binary_sensor.thermia_elementvatten_giltigt": `binary_sensor.${p}elementvatten_giltigt`,
    [`sensor.${p}kondensorpump_flode_kandidat_07d0_ord16`]: `sensor.${p}cirkulationspump_klass_a_kondensor_kandidat_07d0_ord16`,
    [`sensor.${p}cirkulationspump_varvtal_kandidat_07d0_ord17`]: `sensor.${p}extra_cirkulationspump_varmekrets_kandidat_07d0_ord17`,
  };
}
class ThermiaOrbit extends HTMLElement {
 setConfig(c){
  this.cfg=c||{};
  const overrides={...(this.cfg.entities||{})};
  if(overrides.day_kwh && !overrides.energy) overrides.energy=overrides.day_kwh;
  this.entities={...thermiaOrbitDefaults(this.cfg),...overrides};
  const legacy=thermiaOrbitLegacy(this.cfg);
  for (const key of Object.keys(this.entities)) this.entities[key]=legacy[this.entities[key]]||this.entities[key]||"";
 }
 getCardSize(){return 7;}
 static getStubConfig(){return {prefix:"thermia_itec"};}
 set hass(h){this.h=h;if(!this.shadowRoot)this._build();this._update();}
 _build(){const root=this.attachShadow({mode:'open'});root.innerHTML=`<style>
 :host{display:block;--ink:#172b3b;--muted:#6d7f88;--accent:#e46d35} *{box-sizing:border-box} ha-card{overflow:hidden;border:1px solid #d6e0df;border-radius:26px;background:#f3f5ef;color:var(--ink);font-family:system-ui,-apple-system,sans-serif;box-shadow:0 12px 35px #152b3220} .wrap{padding:26px;max-width:1300px;margin:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:12px}.brand{font-size:11px;letter-spacing:.23em;font-weight:800;color:#718582}.brand b{color:#1a3e48}.pill{border-radius:100px;padding:8px 15px;background:#e8e4d8;font-size:12px;letter-spacing:.08em;font-weight:750;color:#8f4e2c}.layout{display:grid;grid-template-columns:1.12fr .88fr;gap:18px;margin-top:22px}.hero{background:#183c46;color:#eff8f2;border-radius:21px;padding:25px;min-height:320px;position:relative;overflow:hidden}.hero:after{content:'';position:absolute;right:-40px;bottom:-90px;width:350px;height:350px;border:1px solid #ffffff18;border-radius:50%;box-shadow:0 0 0 35px #ffffff08,0 0 0 75px #ffffff06,0 0 0 115px #ffffff04;pointer-events:none}.eyebrow{font-size:11px;letter-spacing:.16em;font-weight:700;color:#9eb8b3;text-transform:uppercase}.hero h2{font-size:clamp(28px,4vw,50px);line-height:1.1;margin:13px 0 7px;font-weight:650;letter-spacing:-.04em}.hero .hint{color:#b4ccc3;font-size:14px}.flow-line{position:relative;z-index:2;margin-top:25px;padding-top:13px;border-top:1px solid #ffffff24;max-width:70%}.flow-caption{font-size:10px;letter-spacing:.13em;color:#a6c4ba;text-transform:uppercase}.flow-steps{display:flex;align-items:center;gap:6px;margin-top:10px}.flow-node{font-size:10px;font-weight:700;letter-spacing:.04em;color:#e3f3ec;white-space:nowrap}.track{height:5px;border-radius:8px;flex:1;min-width:16px;background:#ffffff20;overflow:hidden}.track:after{content:"";display:block;width:40%;height:100%;border-radius:8px;background:linear-gradient(90deg,transparent,#9ee8d0,#f6bd7f,transparent);transform:translateX(-110%);animation:travel var(--flow-duration,2.4s) linear infinite;animation-play-state:var(--flow,paused);opacity:var(--flow-opacity,.25)}.track.second:after{animation-delay:calc(var(--flow-duration,2.4s) / -2)}@keyframes travel{to{transform:translateX(300%)}}.hero-bottom{display:flex;gap:35px;position:relative;z-index:1;margin-top:30px}.hero-bottom strong{display:block;font-size:29px;font-weight:650}.hero-bottom span{font-size:12px;color:#a6c4ba}.orbit{position:absolute;right:9%;top:30%;width:115px;height:115px;border:2px solid #88b8aa50;border-radius:50%;display:grid;place-items:center}.orbit:before{content:'';position:absolute;inset:-10px;border:2px solid transparent;border-top-color:#a7e6cb;border-right-color:#e8bd7c;border-radius:50%;animation:turn 5s linear infinite;animation-play-state:var(--anim,paused)}.orbit strong{font-size:31px}.orbit small{font-size:11px}.orbit div{text-align:center}.side{display:grid;gap:12px}.panel{background:#fff;border:1px solid #e1e9e5;border-radius:20px;padding:19px 21px;min-height:154px}.head{display:flex;justify-content:space-between;color:var(--muted);font-size:11px;font-weight:750;letter-spacing:.13em;text-transform:uppercase}.value{font-size:34px;letter-spacing:-.04em;font-weight:650;margin-top:13px}.note{font-size:12px;color:#718389;margin-top:3px}.split{display:flex;gap:28px;align-items:baseline}.split .value{font-size:27px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:13px}.metric{background:#e8eeea;border-radius:15px;padding:14px}.metric span{display:block;color:#71847f;font-size:11px}.metric strong{display:block;font-size:21px;margin-top:5px}.details{display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap;margin-top:19px;font-size:12px;color:#617774}.details b{color:#294c50}.bar{height:6px;border-radius:10px;background:#e7efeb;margin-top:13px;overflow:hidden}.bar i{display:block;height:100%;width:0;background:#de9864;border-radius:10px;transition:width 1s ease}.split #weighted{font-size:34px}.bar.waiting{height:8px;background:repeating-linear-gradient(135deg,#f1dfcf 0 5px,#f8f0e8 5px 10px);border:1px dashed #c9926a}.candidate{font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:#957655}.foot{font-size:11px;color:#8b9b95;margin-top:15px}@keyframes turn{to{transform:rotate(360deg)}}@media(max-width:700px){.wrap{padding:16px}.layout{grid-template-columns:1fr}.hero{min-height:250px}.hero-bottom{margin-top:22px}.orbit{right:7%;top:30%}.flow-line{max-width:65%}.side{grid-template-columns:1fr 1fr}.panel{padding:15px;min-height:140px}.split{gap:12px}.metrics{grid-template-columns:repeat(2,1fr)}}@media(max-width:400px){.side{grid-template-columns:1fr}.hero-bottom{gap:20px}.orbit{width:85px;height:85px}}@media(prefers-reduced-motion:reduce){.orbit:before,.track:after{animation:none}}
 </style><ha-card><div class="wrap"><div class="top"><div class="brand"><b>THERMIA</b> / ORBIT <span> · LIVE</span></div><div class="pill" id="pill">—</div></div><div class="layout"><section class="hero"><div class="eyebrow">Värmepumpens läge</div><h2 id="headline">—</h2><div class="hint" id="hint">—</div><div class="orbit" id="orb"><div><strong id="hz">–</strong><br><small>Hz</small></div></div><div class="flow-line" id="track"><div class="flow-caption" id="flowlabel">—</div><div class="flow-steps"><span class="flow-node">UTEDEL</span><span class="track"></span><span class="flow-node">PUMP</span><span class="track second"></span><span class="flow-node" id="flowtarget">—</span></div></div><div class="hero-bottom"><div><strong id="power">–</strong><span>effekt just nu</span></div><div><strong id="energy">–</strong><span>elanvändning idag</span></div></div></section><div class="side"><section class="panel"><div class="head"><span>Inomhus & värme</span><span id="held">—</span></div><div class="split"><div><div class="value" id="room">–</div><div class="note" id="target">—</div></div><div><div class="value" id="out">–</div><div class="note">ute · pump</div></div></div><div class="note" id="water">—</div></section><section class="panel"><div class="head"><span>Varmvatten</span><span id="dhwstate">—</span></div><div class="split"><div><div class="value" id="weighted">–</div><div class="note" id="weightedlabel">viktad</div></div><div class="note" id="dhwdetail">–</div></div><div class="bar" id="dhwbar"><i id="bar"></i></div><div class="note" id="dhwlevel">–</div></section></div></div><div class="metrics"><div class="metric"><span>TANK · värmekrets</span><strong id="tank">–</strong></div><div class="metric"><span>Fram / retur · element</span><strong id="flow">–</strong></div><div class="metric"><span>Utedel · omgivning</span><strong id="ambient">–</strong></div><div class="metric"><span>Fläkt</span><strong id="rpm">–</strong></div></div><div class="details"><span><span class="candidate">Cirkulationspumpar</span> &nbsp; kondensor <b id="pa">–</b> · värmekrets <b id="pb">–</b> · VV-ventil <b id="valve">–</b></span><span>Högtryck <b id="pressure">–</b> · ström <b id="current">–</b></span></div><div class="foot">Visar lästa värden · varmvattennivå uppskattad</div></div></ha-card>`;}
 _dhwPhaseLabel(value, uppercase = false) {
   const raw = String(value ?? "").trim();
   const normalized = raw.normalize("NFC").toLowerCase().split("(indikering)").join(" ").split(" ").filter(Boolean).join(" ").trim();
   const labels = [["vilar", "VILA"], ["ventil växlar", "VENTIL→VV"], ["ventil mot vv", "VENTIL PÅ VV"], ["förbereder", "FÖRBEREDER"], ["laddar", "LADDAR"], ["eftergång", "EFTERGÅNG"], ["okänt / gamla eller saknade värden", "DATA SAKNAS"], ["avfrostning", "AVFROSTNING"], ["avslutar", "AVSLUTAR"], ["varmvatten aktivt", "VV AKTIVT"], ["övergång", "ÖVERGÅNG"], ["väntar på kompressorstatus", "VÄNTAR"], ["direkt övergång till husvärme", "VV→VÄRME"]];
   const match = labels.find(([prefix]) => normalized.startsWith(prefix));
   if (match) return uppercase ? match[1] : match[1].toLowerCase();
   return raw || "–";
 }
 _dhwStoppedText(value) {
   const label = this._dhwPhaseLabel(value, true);
   if (label === "VENTIL→VV" || label === "FÖRBEREDER") return "Varmvatten · startar kompressorn";
   if (label === "EFTERGÅNG") return "Varmvatten · eftergång";
   return "Varmvatten · väntar";
 }
 _update(){const $=id=>this.shadowRoot.getElementById(id);const state=k=>{const id=this.entities[k];return id?this.h.states[id]?.state:undefined;};const on=k=>state(k)==='on';const known=k=>['on','off'].includes(state(k));const num=k=>{const x=state(k);if(x==null||x==='unknown'||x==='unavailable')return NaN;let n=Number(x);return Number.isFinite(n)?n:NaN;};const fmt=(n,d=0,u='')=>Number.isFinite(n)?n.toFixed(d)+u:'–';const set=(id,v)=>{const e=$(id);if(e.textContent!==String(v))e.textContent=v;};let hz=num('hz'),mode='unknown';if(on('defrost'))mode='defrost';else if(!known('defrost'))mode='unknown';else if(on('topup'))mode='topup';else if(!known('topup'))mode='unknown';else if(on('dhw'))mode='dhw';else if(!known('dhw'))mode='unknown';else if(!known('heat')||!Number.isFinite(hz))mode='unknown';else if(on('heat')&&hz>0)mode='heat';else if(hz===0)mode='idle';const names={heat:['VÄRME','Värmer ditt hem','Värmekretsen är aktiv'],dhw:['VARMVATTEN','Varmvatten laddas','Beredning pågår'],topup:['TOP-UP','Extra varmvatten','TOP-UP är aktiv'],defrost:['AVFROSTNING','Avfrostar utedelen','Avfrostning pågår'],idle:['VILA','Pumpen vilar','Kompressorn står still'],unknown:['OKÄNT','Väntar på data','Driftläget är inte känt']};set('pill',names[mode][0]);set('headline',names[mode][1]);set('hint',names[mode][2]);const flowlabels={heat:'ILLUSTRERAT FLÖDE',dhw:'ILLUSTRERAT FLÖDE',topup:'ILLUSTRERAT FLÖDE',defrost:'AVFROSTNING',idle:'VILA',unknown:'FLÖDE OKÄNT'};const flowtargets={heat:'VÄRME',dhw:'VARMVATTEN',topup:'VARMVATTEN',defrost:'AVFROSTNING',idle:'VILA',unknown:'OKÄNT'};const phase=state('phase')||'';const phaseLabel=on('topup')?'TOP-UP':on('defrost')?'avfrostning':this._dhwPhaseLabel(phase);const pump=num('pa'),age=num('age');const flow=on('bus')&&Number.isFinite(age)&&age>=0&&age<=45&&Number.isFinite(pump)&&pump>0&&pump<=100&&on('flowF')&&known('valve');if(mode==='dhw'){set('headline',phaseLabel==='laddar'?'Varmvatten laddas':phaseLabel==='förbereder'?'Förbereder varmvatten':phaseLabel==='eftergång'?'Varmvatten · eftergång':'Varmvatten');set('hint',!String(phase).trim()?'Fas saknas':'Varmvatten · '+phaseLabel);}else if(phaseLabel==='eftergång'){set('pill','VARMVATTEN');set('headline','Varmvatten · eftergång');set('hint','Cirkulation efter laddning');}if(on('valve')&&hz===0&&mode!=='defrost'&&mode!=='topup'){set('pill','VARMVATTEN');set('headline',this._dhwStoppedText(phase));}set('flowlabel',flow?'CIRKULATION INDIKERAD':on('flowF')?'CIRKULATION OKÄND':'INGEN CIRKULATION INDIKERAD');set('flowtarget',known('valve')?(on('valve')?'VARMVATTEN':'VÄRME'):'OKÄNT');$('track').style.setProperty('--flow',flow?'running':'paused');$('track').style.setProperty('--flow-opacity',flow?'1':'.2');$('track').style.setProperty('--flow-duration',flow?(120/pump)+'s':'2.4s');$('orb').style.setProperty('--anim',hz>0?'running':'paused');set('hz',fmt(hz));set('power',fmt(num('power'),0,' W'));set('energy',fmt(num('energy'),1,' kWh'));set('room',fmt(num('room'),1,'°'));set('target','mål '+fmt(num('target'),1,'°'));set('out',fmt(num('out'),0,'°'));let valid=on('valid');set('held',valid?'':'kvarhållet / okänt');set('water',valid?'Elementtemperaturer uppdateras':'Elementvärden kan vara kvarhållna');set('dhwstate',phaseLabel);const dn=k=>{const x=this.h.states[this.entities[k]];if(!x)return NaN;const v=parseFloat(x.state);return Number.isFinite(v)?v:NaN;};const w=dn('weighted'),t=dn('top'),m=dn('mid'),a=dn('start'),b=dn('stop'),ts=dn('topstop');const ref=Number.isFinite(w)?w:t;const lo=Number(this.cfg.dhw_min)||(Number.isFinite(a)?a:45);const hi=Number(this.cfg.dhw_max)||(this.cfg.full_at==='topup'&&Number.isFinite(ts)?ts:(Number.isFinite(b)?b:58));const percent=Number.isFinite(ref)&&hi>lo?Math.max(0,Math.min(100,(ref-lo)*100/(hi-lo))):NaN;const waiting=Number.isFinite(percent)&&ref<lo;set('weighted',fmt(ref,0,'°'));set('weightedlabel',Number.isFinite(w)||!Number.isFinite(t)?'viktad':'toppgivare');set('dhwdetail','topp '+fmt(t,0,'°')+' · mitt '+fmt(m,0,'°'));$('bar').style.width=Number.isFinite(percent)?percent+'%':'0%';$('dhwbar').classList.toggle('waiting',waiting);const vvTemp=Number.isFinite(ref)?String(Math.round(ref)):'–';set('dhwlevel',state('dhw_block')==='on'?'VV-blockering aktiv'+(Number.isFinite(ref)?' · '+vvTemp+'°':''):vvTemp+'° · start vid '+Math.round(lo)+'° · stopp '+Math.round(hi)+'°');set('tank',fmt(num('tank'),0,'°'));set('flow',fmt(num('forward'),0,'°')+' / '+fmt(num('ret'),0,'°'));set('ambient',fmt(num('ambient'),1,'°'));set('rpm',fmt(num('rpm'),0,' rpm'));set('pa',fmt(num('pa'),0,' %'));set('pb',fmt(num('pb'),0,' %'));set('valve',known('valve')?(on('valve')?'VV':'värme'):'–');set('pressure',fmt(num('pressure'),1,' bar'));set('current',fmt(num('current'),1,' A'));}
}
if(!customElements.get('thermia-orbit-card'))customElements.define('thermia-orbit-card',ThermiaOrbit);
window.customCards=window.customCards||[];window.customCards.push({type:'thermia-orbit-card',name:'Thermia Orbit',description:'En ny avläsningsvy för Thermia'});
