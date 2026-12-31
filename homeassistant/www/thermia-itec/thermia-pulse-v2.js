/*
 * thermia-pulse-v2.js — Pulse V2
 * Animated live-flow card for the read-only Thermia iTec XT10 ESPHome gateway. Reads sensors only; writes nothing.
 * Install: copy to /config/www/thermia-itec/thermia-pulse-v2.js, add Resource /local/thermia-itec/thermia-pulse-v2.js (JavaScript module),
 *          card:  type: custom:thermia-pulse-v2-card   (panel view recommended)
 * Optional config: prefix (default "thermia_itec"), width, max_height, entities: { key: entity_id },
 *          test_mode: idle|heat|dhw|topup|defrost (forces a view, no pump needed)
 * Optional external meters: entities.power and entities.energy (empty by default).
 * The two circulation pumps (07D0 word 16 / word 17) and the electric heater steps are CANDIDATES (not verified) and are labelled so.
 */
function thermiaEntityPrefix(config) {
  const raw = String((config && config.prefix) || "thermia_itec").trim().replace(/_+$/g, "");
  return (raw || "thermia_itec") + "_thermia_";
}
function thermiaPulseDefaults(config) {
  const p = thermiaEntityPrefix(config);
  return {
    bus: `binary_sensor.${p}bus_ok`,
    age: `sensor.${p}gateway_last_frame_age`,
    hz: `sensor.${p}compressor_frequency_oem`,
    rpm: `sensor.${p}meny_info_utedel_flakt_1_varvt_0820_ord11`,
    current: `sensor.${p}meny_info_utedel_strom_0820_ord10`,
    hp: `sensor.${p}meny_info_utedel_hogtryck_0820_ord16`,
    exv: `sensor.${p}meny_info_utedel_exp_vent_procent_0820_ord13`,
    outdoor: `sensor.${p}utetemperatur_pump_07d0`,
    outdoor_unit: `sensor.${p}utedel_omgivningstemperatur_0820`,
    supply: `sensor.${p}framledning_07d0`,
    return: `sensor.${p}returledning_07d0`,
    dhw_block: `binary_sensor.${p}kalender_f1_varmvatten_blockerat_aktiv_05bb`,
    dhw_start: `sensor.${p}meny_varmvatten_start_041d`,
    dhw_stop: `sensor.${p}meny_varmvatten_stopp_0424`,
    dhw_topstop: `sensor.${p}meny_varmvatten_toppv_stopp_0421`,
    dhw_phase: `sensor.${p}varmvatten_beredningsfas_indikering`,
    dhw_mode: `sensor.${p}varmvatten_lage_042f`,
    flow_switch: `binary_sensor.${p}lab_flodesvakt_kandidat_082e_b3`,
    cond_dt: `sensor.${p}lab_dt_kondensor`,
    supply_target: `sensor.${p}borvarde_systemframledning_kandidat_0848`,
    dhw_top: `sensor.${p}varmvatten_topp_07d0`,
    dhw_valve: `binary_sensor.${p}varmvattenventil_07dd_b0`,
    dhw_w: `sensor.${p}viktad_varmvattentemp_kandidat_0848_ord9`,
    dhw_mid: `sensor.${p}varmvatten_mitt_kandidat_07d0`,
    tank: `sensor.${p}tank_07d0`,
    room: `sensor.${p}rumstemperatur_080c`,
    room_set: `sensor.${p}rumsborvarde_03f4`,
    power: "",
    energy: "",
    day_kwh: "",
    heat_on: `binary_sensor.${p}varme_aktiv_byggnad_0864_b0`,
    dhw_on: `binary_sensor.${p}varmvatten_aktiv_0864_b1`,
    topup_on: `binary_sensor.${p}varmvatten_topp_up_aktiv_0864_b2`,
    defrost_all: `binary_sensor.${p}avfrostning_pagar_alla`,
    el_fram: `sensor.${p}element_framledning`,
    el_ret: `sensor.${p}element_retur`,
    el_valid: `binary_sensor.${p}elementvatten_giltigt`,
    cond_in: `sensor.${p}condenser_in`,
    cond_out: `sensor.${p}condenser_out`,
    unit_on: `binary_sensor.${p}utedel_i_drift_0820_b9`,
    pump_a: `sensor.${p}cirkulationspump_klass_a_kondensor_kandidat_07d0_ord16`,
    pump_b: `sensor.${p}extra_cirkulationspump_varmekrets_kandidat_07d0_ord17`,
    heater1: `binary_sensor.${p}elpatron_1_kandidat_07dd_b7`,
    heater2: `binary_sensor.${p}elpatron_2_kandidat_07de_b4`,
    heater3: `binary_sensor.${p}elpatron_3_kandidat_07de_b3`,
  };
}
function thermiaPulseLegacy(config) {
  const p = thermiaEntityPrefix(config);
  return {
    "sensor.thermia_elementvatten_fram": `sensor.${p}element_framledning`,
    "sensor.thermia_elementvatten_retur": `sensor.${p}element_retur`,
    "binary_sensor.thermia_elementvatten_giltigt": `binary_sensor.${p}elementvatten_giltigt`,
    [`sensor.${p}kondensorpump_flode_kandidat_07d0_ord16`]: `sensor.${p}cirkulationspump_klass_a_kondensor_kandidat_07d0_ord16`,
    [`sensor.${p}cirkulationspump_varvtal_kandidat_07d0_ord17`]: `sensor.${p}extra_cirkulationspump_varmekrets_kandidat_07d0_ord17`,
  };
}
const MODES = {
  idle: ["VILA", "#6f8fc4"], heat: ["VÄRME", "#ff8a3d"], dhw: ["VARMVATTEN", "#ffc21a"],
  topup: ["TOP-UP", "#ff5d5d"], defrost: ["AVFROSTNING", "#8fd8ff"],
};
const CSS = `
:host{display:block}
ha-card{display:block;background:radial-gradient(1400px 700px at 50% -10%,#14224a 0%,#080d1a 60%,#04060c 100%);color:#d7e6ff;overflow:hidden;border:1px solid #1b2a4d;border-radius:18px}
.wrap{padding:6px 8px 4px}
svg{width:100%;height:auto;max-height:var(--tf-max-h,calc(100vh - 120px));display:block}
text{font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;fill:#d7e6ff}
.lbl{font-size:11px;letter-spacing:.16em;fill:#6f8fc4;text-transform:uppercase}
.cand{font-size:9px;letter-spacing:.1em;fill:#b78cff}
.val{font-size:21px;font-weight:600}
.big{font-size:40px;font-weight:700}
.unit{font-size:11px;fill:#6f8fc4}
.box{fill:rgba(16,28,56,.6);stroke:#2a4380;stroke-width:1.2}
.tile{fill:rgba(16,28,56,.5);stroke:#22376a;stroke-width:1}
.pipe{fill:none;stroke-width:4;stroke-linecap:round;opacity:.16}
.flow{fill:none;stroke-width:4;stroke-linecap:round;stroke-dasharray:3 14;opacity:0;filter:url(#glowl)}
.on .flow{opacity:1;animation:dash var(--spd,2s) linear infinite}
.on .pipe{opacity:.34}
.standby .flow,.standby .pipe{stroke:#90b3d0}
.rev .flow{animation-direction:reverse}
@keyframes dash{to{stroke-dashoffset:-34}}
.hot{stroke:#ff8a3d}.cold{stroke:#3df2ff}
.sp{transform-box:fill-box;transform-origin:center;animation:spin var(--d,0s) linear infinite;animation-play-state:var(--p,paused)}
.sp2{transform-box:fill-box;transform-origin:center;animation:spin var(--d,0s) linear infinite reverse;animation-play-state:var(--p,paused)}
@keyframes spin{to{transform:rotate(360deg)}}
.ice{opacity:0;transition:opacity .9s}
.mode-defrost .ice{opacity:1}
.snow{opacity:0;transform-box:fill-box;transform-origin:center}
.mode-defrost .snow{opacity:1;animation:pulse 1.6s ease-in-out infinite}
@keyframes pulse{50%{opacity:.35;transform:scale(1.12)}}
.drop{opacity:0}
.mode-defrost .drop{animation:drip 2.4s ease-in infinite;animation-delay:var(--dd,0s)}
@keyframes drip{0%{transform:translateY(0) scale(.5);opacity:0}15%{opacity:1}85%{transform:translateY(24px);opacity:.9}100%{transform:translateY(28px) scale(.4);opacity:0}}
#house{stroke:#4d6190;opacity:.5;transition:opacity .4s}
.mode-heat #house{stroke:#ff8a3d;opacity:1;filter:url(#glow)}
.badge-pill{transition:fill .4s,stroke .4s}
.bolt{opacity:.22;transition:opacity .3s}
.bolt.on{opacity:1;animation:pulse 1.1s ease-in-out infinite;filter:url(#glow)}
.dot{fill:#22376a;transition:fill .3s}
.dot.on{fill:var(--c,#3df2ff);filter:url(#glow)}
.pumpbody{fill:rgba(7,11,20,.8);stroke:#2a4380;stroke-width:2}
.mode-idle .pumpbody{stroke:#26396b}
.imp{fill:#3df2ff;opacity:.9;filter:url(#glow)}
.impb{fill:#b36bff;opacity:.9;filter:url(#glow)}
.dim .imp,.dim .impb{opacity:.45}
.held{opacity:.55}
.wave{animation:wave 3s ease-in-out infinite alternate}
@keyframes wave{to{transform:translateX(-14px)}}
.glowtxt{filter:url(#glow)}
#dhwoutline.waiting{stroke:#6bd0ff;stroke-dasharray:5 4}
#dhwbarbg.waiting{fill:rgba(107,208,255,.14);stroke:rgba(107,208,255,.65);stroke-dasharray:4 3}
`;
const impeller = (cls) => `<g class="${cls}"><path d="M0-26C10-26 12-14 6-6L0 0Z"/><path d="M0 26C-10 26 -12 14 -6 6L0 0Z"/><path d="M-26 0C-26-10 -14-12 -6-6L0 0Z"/><path d="M26 0C26 10 14 12 6 6L0 0Z"/></g>`;
const SVG = `
<svg viewBox="0 0 1000 750" xmlns="http://www.w3.org/2000/svg">
<defs>
 <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="glowl" filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height="590"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#10204a" stroke-width=".6"/></pattern>
 <linearGradient id="tankg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a3d"/><stop offset="1" stop-color="#3a7bff"/></linearGradient>
 <radialGradient id="frostg" cx="50%" cy="50%" r="75%"><stop offset=".35" stop-color="#eaf7ff" stop-opacity=".05"/><stop offset=".8" stop-color="#eaf7ff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></radialGradient>
 <clipPath id="tankclip"><rect x="758" y="258" width="62" height="80" rx="12"/></clipPath>
</defs>
<rect width="1000" height="750" fill="url(#grid)" opacity=".8"/>
<text x="30" y="34" class="lbl">THERMIA · PULSE V2</text>
<text id="sub" x="30" y="54" class="unit">–</text>
<rect id="badgebg" class="badge-pill" x="760" y="12" width="210" height="34" rx="17" fill="rgba(111,143,196,.15)" stroke="#6f8fc4" stroke-width="1.5"/>
<text id="badge" x="865" y="34" text-anchor="middle" style="font:700 13px system-ui;letter-spacing:.22em">VILA</text>
<!-- Utedel -->
<g><rect class="box" x="30" y="75" width="260" height="210" rx="18"/>
 <text x="48" y="100" class="lbl">UTEDEL</text><text id="t_ute" x="48" y="128" class="val">–</text><text x="48" y="143" class="unit">ute (pump)</text>
 <circle id="unitdot" class="dot" style="--c:#22c55e" cx="215" cy="115" r="5"/><text id="t_unit" x="269" y="119" text-anchor="end" class="unit">–</text>
 <g transform="translate(160 190) scale(.8)"><circle r="54" fill="none" stroke="#2a4380" stroke-width="2"/><g class="sp" id="fan"><g class="imp"><ellipse cx="0" cy="-27" rx="11" ry="24"/><ellipse cx="0" cy="27" rx="11" ry="24"/><ellipse cx="-27" cy="0" rx="24" ry="11"/><ellipse cx="27" cy="0" rx="24" ry="11"/></g></g><circle r="7" fill="#070b14" stroke="#3df2ff"/></g>
 <g class="ice"><rect x="30" y="75" width="260" height="210" rx="18" fill="url(#frostg)" stroke="#e6f6ff" stroke-width="2"/></g>
 <text id="t_omg" x="160" y="251" text-anchor="middle" class="unit">–</text><text id="t_cond_water" x="160" y="269" text-anchor="middle" class="unit">–</text>
</g>
<!-- Samlad kompressor och kondensorpump -->
<g id="g_pumps"><rect class="box" x="365" y="75" width="260" height="210" rx="18"/>
 <text x="383" y="100" class="lbl">KOMPRESSOR · UTEDEL</text>
 <g transform="translate(495 164) scale(.70)"><circle r="68" fill="none" stroke="#1b2a4d" stroke-width="2"/><g class="sp" id="ring"><circle r="62" fill="none" stroke="#3df2ff" stroke-width="3" stroke-dasharray="38 22" filter="url(#glow)"/></g><g class="sp2" id="ring2"><circle r="52" fill="none" stroke="#b36bff" stroke-width="2" stroke-dasharray="10 17"/></g><text id="t_hz" y="8" text-anchor="middle" class="big glowtxt">0</text><text y="28" text-anchor="middle" class="unit">Hz</text></g>
 <rect class="tile" x="391" y="229" width="208" height="40" rx="10"/><g transform="translate(416 249) scale(.46)"><circle class="pumpbody" r="28"/><g id="pa_g">${impeller("sp imp")}</g></g><text x="435" y="244" class="unit">Kondensorpump</text><text id="t_pa" x="435" y="261" class="val" style="font-size:15px">–</text>
</g>
<!-- Buffert -->
<g><rect class="box" x="700" y="75" width="270" height="210" rx="18"/><text x="718" y="100" class="lbl">BUFFERTTANK</text><text x="718" y="119" class="unit">värmekrets · 60 liter</text><rect x="807" y="138" width="60" height="90" rx="24" fill="#14295e" stroke="#3df2ff" stroke-width="2"/><path d="M814 209 Q825 202 837 209 T860 209" fill="none" stroke="#3df2ff" stroke-width="2" opacity=".55"/><text id="t_buffer" x="837" y="187" text-anchor="middle" class="val">–</text><text x="837" y="258" text-anchor="middle" class="unit">temperatur</text>
 <rect class="tile" x="710" y="145" width="88" height="75" rx="10"/><text x="754" y="162" class="unit" text-anchor="middle" style="font-size:9px">CIRKPUMP · KAND.</text><g transform="translate(730 192) scale(.40)"><circle class="pumpbody" r="28"/><g id="pb_g">${impeller("sp2 impb")}</g></g><text id="t_pb" x="747" y="198" class="val" style="font-size:15px">–</text>
</g>
<!-- Warm water -->
<g><rect class="box" x="30" y="355" width="430" height="145" rx="18"/><text x="48" y="380" class="lbl">VARMVATTEN</text>
 <g transform="translate(-700 132)"><rect id="dhwoutline" x="758" y="258" width="62" height="80" rx="12" fill="rgba(7,11,20,.8)" stroke="#2a4380" stroke-width="2"/><g clip-path="url(#tankclip)"><rect x="758" y="258" width="62" height="80" fill="#14295e"/><rect id="tankhot" x="758" y="258" width="62" height="0" fill="url(#tankg)" opacity=".92"/><path class="wave" id="wave" d="M742 262q8-5 16 0t16 0 16 0 16 0 16 0 16 0 16 0v8H742z" fill="rgba(255,255,255,.22)"/></g></g>
 <text id="t_dhw" x="89" y="436" text-anchor="middle" style="font:700 16px system-ui;fill:#fff;paint-order:stroke;stroke:#050a19;stroke-width:3px">–</text>
 <text id="t_dstate" x="145" y="402" style="font:700 11px system-ui;letter-spacing:.14em;fill:#6f8fc4">VILA</text><text id="t_dmode" x="145" y="418" class="unit">–</text><text id="t_dmid" x="145" y="434" class="unit">–</text><text id="t_dtank" x="145" y="450" class="unit">–</text><text id="t_dvalve" x="145" y="466" class="unit">–</text>
  <text id="t_dlvl" x="58" y="488" class="unit" style="fill:#d7e6ff">–</text><rect id="dhwbarbg" x="310" y="481" width="132" height="7" rx="3.5" fill="#1b2a4d"/><rect id="dhwbar" x="310" y="481" width="0" height="7" rx="3.5" fill="#6bd0ff"/>
</g>
<!-- Värme -->
<g><rect class="box" x="500" y="355" width="470" height="145" rx="18"/><text x="518" y="380" class="lbl">VÄRME</text><text id="t_rum" x="952" y="380" class="unit" text-anchor="end">–</text><text id="t_supply_target" x="518" y="398" class="unit">–</text>
 <g transform="translate(590 435)" fill="none" stroke-width="3" stroke-linejoin="round" id="house"><path d="M-34 4L0-26L34 4M-24 0V28H24V0"/><rect x="-7" y="10" width="14" height="18"/></g><text id="t_hstate" x="590" y="485" class="unit" text-anchor="middle" style="font-size:10px;text-transform:uppercase">–</text>
 <text id="t_fram" x="670" y="427" class="val">–</text><text x="670" y="442" class="unit">element fram</text><text id="t_ret" x="765" y="427" class="val">–</text><text x="765" y="442" class="unit">element retur</text>

</g>
<!-- Symbolisk koppling: valet och returvägar är schematiska -->
<g id="p_ref"><path class="pipe hot" d="M290 175 H365"/><path class="flow hot" d="M290 175 H365"/></g>
<g id="p_comp"><path class="pipe hot" d="M625 175 H662"/><path class="flow hot" d="M625 175 H662"/></g>
<g id="p_valve_buffer"><path class="pipe hot" d="M662 175 H700"/><path class="flow hot" d="M662 175 H700"/></g>
<g id="p_buffer_return"><path class="pipe cold" d="M700 199 H674 C674 187 650 187 650 199 H630"/><path class="flow cold" d="M700 199 H674 C674 187 650 187 650 199 H630"/></g>
<g id="p_cond_return"><path class="pipe cold" d="M630 199 H625 M365 199 H290"/><path class="flow cold" d="M630 199 H625 M365 199 H290"/></g>
<g id="p_dhw"><path class="pipe hot" d="M662 175 V289 Q662 300 650 300 H245 Q220 300 220 355"/><path class="flow hot" d="M662 175 V289 Q662 300 650 300 H245 Q220 300 220 355"/><path class="pipe cold" d="M180 355 V340 Q180 330 190 330 H610 Q630 330 630 310 V307 M630 293 V210 Q630 199 625 199"/><path class="flow cold" d="M180 355 V340 Q180 330 190 330 H610 Q630 330 630 310 V307 M630 293 V210 Q630 199 625 199"/></g>
<g id="p_heat"><path class="pipe hot" d="M820 285 V355"/><path class="flow hot" d="M820 285 V355"/><path class="pipe cold" d="M850 355 V285"/><path class="flow cold" d="M850 355 V285"/></g>
<g><circle cx="662" cy="175" r="12" fill="#101c38" stroke="#9ab4e4" stroke-width="1.5"/><path id="valve_mark" d="M656 175 H670" stroke="#ff8a3d" stroke-width="2" stroke-linecap="round"/><text x="662" y="133" text-anchor="middle" style="font:9px system-ui;fill:#9ab4e4">VÄXEL</text><text id="t_valve_branch" x="662" y="147" text-anchor="middle" style="font:9px system-ui;fill:#9ab4e4">–</text></g>
<!-- Nyckeltal -->
<g><rect class="tile" x="30" y="520" width="148" height="66" rx="12"/><text x="44" y="540" class="lbl">FLÖDESVAKT · F</text><text id="s_flow" x="44" y="570" class="val">–</text>
<rect class="tile" x="188" y="520" width="148" height="66" rx="12"/><text x="202" y="540" class="lbl">HÖGTRYCK</text><text id="s_hp" x="202" y="570" class="val">–</text>
<rect class="tile" x="346" y="520" width="148" height="66" rx="12"/><text x="360" y="540" class="lbl">EXP.VENT</text><text id="s_exv" x="360" y="570" class="val">–</text>
<rect class="tile" x="504" y="520" width="148" height="66" rx="12"/><text x="518" y="540" class="lbl">STRÖM</text><text id="s_cur" x="518" y="570" class="val">–</text>
<rect class="tile" x="662" y="520" width="148" height="66" rx="12"/><text x="676" y="540" class="lbl">ΔT ELEMENT</text><text id="s_dt" x="676" y="570" class="val">–</text>
<rect class="tile" x="820" y="520" width="150" height="66" rx="12"/><text x="834" y="540" class="lbl">FLÄKT</text><text id="s_rpm" x="834" y="570" class="val">–</text></g>
<g><rect class="box" x="30" y="604" width="300" height="118" rx="18"/><text x="48" y="630" class="lbl">TILLSATS</text><text x="312" y="630" class="cand" text-anchor="end">KANDIDAT</text><g id="bolts">${[0,1,2].map(i=>`<g transform="translate(${90+i*80} 672)"><path class="bolt" id="bolt${i}" fill="#ffe14d" d="M4-26L-14 4H-2L-6 26L14-7H2Z"/><text y="38" text-anchor="middle" class="unit">steg ${i+1}</text></g>`).join("")}</g></g>
<g><rect class="box" x="350" y="604" width="300" height="118" rx="18"/><text x="368" y="630" class="lbl">EFFEKT</text><text id="t_pw" x="368" y="680" style="font:700 40px system-ui">–</text><text id="t_day" x="632" y="704" class="unit" text-anchor="end">–</text></g>
<g><rect class="box" x="670" y="604" width="300" height="118" rx="18"/><text x="688" y="630" class="lbl">LÄGEN</text><g id="dots">${[["Kompressor","c_comp","#22c55e"],["Värme","c_heat","#ff8a3d"],["Varmvatten","c_dhw","#ffc21a"],["Top-up","c_topup","#ff5d5d"],["Avfrostning","c_defr","#8fd8ff"]].map((d,i)=>`<g transform="translate(${694+(i%3)*96} ${658+Math.floor(i/3)*38})"><circle class="dot" id="${d[1]}" style="--c:${d[2]}" r="7"/><text x="13" y="4" class="unit">${d[0]}</text></g>`).join("")}</g></g>
</svg>`;
const fmt = (v, d = 0, u = "") => (Number.isFinite(v) ? v.toFixed(d) + u : "–");

class ThermiaPulseV2Card extends HTMLElement {
  setConfig(config) {
    this._cfg = config || {};
    const overrides = { ...(this._cfg.entities || {}) };
    if (overrides.energy && !overrides.day_kwh) overrides.day_kwh = overrides.energy;
    if (overrides.day_kwh && !overrides.energy) overrides.energy = overrides.day_kwh;
    this._e = { ...thermiaPulseDefaults(this._cfg), ...overrides };
    const legacy = thermiaPulseLegacy(this._cfg);
    for (const key of Object.keys(this._e)) this._e[key] = legacy[this._e[key]] || this._e[key] || "";
    if (this._e.energy && !this._e.day_kwh) this._e.day_kwh = this._e.energy;
    if (this._e.day_kwh && !this._e.energy) this._e.energy = this._e.day_kwh;
    if (this.card) this._applySize();
  }
  _applySize() { const c = this._cfg || {}; this.card.style.width = c.width || "100%"; this.card.style.margin = "0 auto"; const mh = c.max_height; this.card.style.setProperty("--tf-max-h", !mh ? "calc(100vh - 120px)" : (mh === "none" ? "none" : mh)); }
  getCardSize() { return 7; }
  static getStubConfig() { return {}; }
  set hass(h) { this._hass = h; if (!this._root) this._build(); this._update(); }
  _build() {
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `<style>${CSS}</style><ha-card><div class="wrap">${SVG}</div></ha-card>`;
    this.$ = (id) => this._root.getElementById(id);
    this.svg = this._root.querySelector("svg"); this.card = this._root.querySelector("ha-card"); this._applySize();
  }
  _id(k) { const id = this._e && this._e[k]; return id ? id : ""; }
  _n(k) { const id = this._id(k); if (!id || !this._hass) return NaN; const s = this._hass.states[id]; if (!s) return NaN; const v = parseFloat(s.state); return Number.isFinite(v) ? v : NaN; }
  _state(key) {
    const id = this._id(key);
    return id ? this._hass?.states[id]?.state : undefined;
  }
  _on(k) { const id = this._id(k); if (!id || !this._hass) return false; const s = this._hass.states[id]; return !!s && s.state === "on"; }
  _set(id, txt) { const el = this.$(id); if (el && el.textContent !== txt) el.textContent = txt; }
  _dhwPhaseLabel(value) {
    const raw = String(value ?? "").trim();
    const normalized = raw.normalize("NFC").toLowerCase().split("(indikering)").join(" ").split(" ").filter(Boolean).join(" ").trim();
    const labels = [["vilar", "VILA"], ["ventil växlar", "VENTIL→VV"], ["ventil mot vv", "VENTIL PÅ VV"], ["förbereder", "FÖRBEREDER"], ["laddar", "LADDAR"], ["eftergång", "EFTERGÅNG"], ["okänt / gamla eller saknade värden", "DATA SAKNAS"], ["avfrostning", "AVFROSTNING"], ["avslutar", "AVSLUTAR"], ["varmvatten aktivt", "VV AKTIVT"], ["övergång", "ÖVERGÅNG"], ["väntar på kompressorstatus", "VÄNTAR"], ["direkt övergång till husvärme", "VV→VÄRME"]];
    const match = labels.find(([prefix]) => normalized.startsWith(prefix));
    if (match) return match[1];
    return raw || "–";
  }
  _dhwStoppedText(value) {
    const label = this._dhwPhaseLabel(value);
    if (label === "VENTIL→VV" || label === "FÖRBEREDER") return "Varmvatten · startar kompressorn";
    if (label === "EFTERGÅNG") return "Varmvatten · eftergång";
    return "Varmvatten · väntar";
  }
  _update() {
    const $ = this.$, cfg = this._cfg;
    const hz = this._n("hz"), pw = this._n("power");
    let mode = "idle";
    if (this._on("defrost_all")) mode = "defrost"; else if (this._on("topup_on")) mode = "topup"; else if (this._on("dhw_on")) mode = "dhw"; else if (this._on("heat_on") && hz > 0) mode = "heat";
    if (cfg.test_mode && MODES[cfg.test_mode]) mode = cfg.test_mode;
    const running = (hz > 0) || mode === "defrost" || !!cfg.test_mode && mode !== "idle";
    this.svg.setAttribute("class", `mode-${mode}`);
    const [mt, mc] = MODES[mode];
    this._set("badge", mt); $("badge").style.fill = mc; $("badgebg").style.stroke = mc; $("badgebg").style.fill = mc + "26";
    // flows
    const pa = Number(this._state("pump_a")), pb = this._n("pump_b");
    const age = Number(this._state("age"));
    const fresh = this._on("bus") && !!this._state("age")?.trim() && age>=0 && age<=45;
    const validPump = fresh && pa>0 && pa<=100;
    const indicate = validPump && this._on("flow_switch") && hz>=0 && this._state("defrost_all")==="off";
    const flag = (id, on, standby=false) => {
      const g = $(id);
      g.setAttribute("class",on?(standby?"on standby":"on"):"");
      g.style.setProperty("--spd", (id==="p_heat"?2.5:validPump?140/(20+pa):2.5)+"s");
    };
    const valveState = this._state("dhw_valve");
    const valveKnown = valveState === "on" || valveState === "off";
    const valveDhw = valveState === "on";
    this._set("t_valve_branch", valveKnown ? (valveDhw ? "VV" : "VÄRME") : "OKÄNT");
    $("valve_mark").setAttribute("d", !valveKnown ? "" : valveDhw ? "M656 175 H662 V183" : "M656 175 H670");
    const primary = indicate && valveKnown;
    for(const id of ["p_ref","p_cond_return","p_comp"]) flag(id,primary,hz===0);
    for(const id of ["p_buffer_return","p_valve_buffer"]) flag(id,primary && !valveDhw,hz===0);
    flag("p_dhw", primary && valveDhw,hz===0);
    // fan + compressor ring + pumps
    const sp = (id, v, active) => { const el = $(id); if (!el) return; if (!active || !(v > 0)) { el.style.setProperty("--p", "paused"); return; } el.style.setProperty("--d", v + "s"); el.style.setProperty("--p", "running"); };
    const rpm = this._n("rpm"); sp("fan", Number.isFinite(rpm) && rpm > 0 ? Math.max(0.35, 60 / rpm * 4) : (running ? 1.2 : 0), running || rpm > 0);
    const ringd = running ? Math.max(0.7, 5 - (Number.isFinite(hz) ? hz : 20) / 14) : 0; sp("ring", ringd, running); sp("ring2", ringd * 1.6, running);

    const pd = (v) => (Number.isFinite(v) ? 12 / (1 + v / 10) : 0);
    sp("pa_g", pd(pa), validPump); sp("pb_g", pd(pb), fresh && pb>0 && pb<=100);
    this._set("t_pa", fmt(pa, 0, " %"));
    this._set("t_pb", fmt(pb, 0, " %"));
    const condIn = this._n("cond_in"), condOut = this._n("cond_out");
    let condDt = this._n("cond_dt");
    if (!Number.isFinite(condDt) && Number.isFinite(condIn) && Number.isFinite(condOut)) condDt = Math.abs(condIn - condOut);
    this._set("t_cond_water",
      "Vatten " + fmt(condIn, 0, "°") + " → " + fmt(condOut, 0, "°") + " · ΔT " + fmt(condDt, 1, " K"));
    const unitOn = this._on("unit_on") || hz > 0;
    $("unitdot").setAttribute("class", "dot" + (unitOn ? " on" : ""));
    this._set("t_unit", unitOn ? "i drift" : "står");
    $("g_pumps").setAttribute("class", running || primary || (fresh && pb>0 && pb<=100) ? "" : "dim");
    // texts
    $("ring").style.opacity = running ? 1 : 0.3; $("ring2").style.opacity = running ? 1 : 0.3; $("fan").style.opacity = (running || rpm > 0) ? 1 : 0.4;
    this._set("t_ute", fmt(this._n("outdoor"), 0, "°")); this._set("t_omg", "utedel " + fmt(this._n("outdoor_unit"), 1, "°"));
    this._set("t_hz", Number.isFinite(hz) ? Math.round(hz) : "–");
    this._set("t_supply_target", "Fram bör " + fmt(this._n("supply_target"), 0, "°"));
    const fram = this._n("el_fram"), ret = this._n("el_ret"), valid = this._on("el_valid");
    // Pump command controls motion independently of the observed temperature difference.
    flag("p_heat", fresh && pb>0 && pb<=100);
    this._set("t_fram", fmt(fram, 0, "°")); this._set("t_ret", fmt(ret, 0, "°"));
    $("t_fram").setAttribute("class", "val" + (valid ? "" : " held")); $("t_ret").setAttribute("class", "val" + (valid ? "" : " held"));
    this._set("t_rum", "rum " + fmt(this._n("room"), 1, "°") + " · mål " + fmt(this._n("room_set"), 1, "°"));
    this._set("t_hstate", mode === "heat" ? "v\u00e4rmer" : mode === "defrost" ? "avfrostar" : (fresh && pb>0 && pb<=100) ? "" : "vilar"); $("t_hstate").style.fill = mode === "heat" ? "#ff8a3d" : mode === "defrost" ? "#8fdcff" : "#6f8fc4";
    // varmvatten
    const top = this._n("dhw_top"), mid = this._n("dhw_mid"), tank = this._n("tank");
    const dhwW = this._n("dhw_w"), dhwRef = Number.isFinite(dhwW) ? dhwW : top;
    const sStart = this._n("dhw_start"), sStop = this._n("dhw_stop"), sTop = this._n("dhw_topstop");
    const lo = Number(cfg.dhw_min) || (Number.isFinite(sStart) ? sStart : 45);
    const hi = Number(cfg.dhw_max) || (cfg.full_at === "topup" && Number.isFinite(sTop) ? sTop : (Number.isFinite(sStop) ? sStop : 58));
    const dhwKnown = Number.isFinite(dhwRef) && hi > lo;
    const lvl = dhwKnown ? Math.min(1, Math.max(0, (dhwRef - lo) / (hi - lo))) : 0; const h = 80 * lvl;
    const dhwWaiting = dhwKnown && dhwRef < lo;
    $("dhwoutline").classList.toggle("waiting", dhwWaiting);
    $("dhwbarbg").classList.toggle("waiting", dhwWaiting);
    $("wave").setAttribute("visibility", h > 0 ? "visible" : "hidden");
    $("dhwbar").setAttribute("width", 132 * lvl);
    const vvTemp = Number.isFinite(dhwRef) ? String(Math.round(dhwRef)) : "–";
    this._set("t_dlvl", this._state("dhw_block") === "on" ? "VV-blockering aktiv" + (Number.isFinite(dhwRef) ? " · " + vvTemp + "°" : "") : vvTemp + "° · start vid " + Math.round(lo) + "° · stopp " + Math.round(hi) + "°");
    const th = $("tankhot"); th.setAttribute("y", 258 + 4 + 80 - h); th.setAttribute("height", h);
    $("wave").setAttribute("transform", `translate(0 ${80 - h})`);
    this._set("t_dhw", fmt(dhwRef, 0, "°"));
    const dhwMode = this._state("dhw_mode");
    this._set("t_dmode", ["KOMFORT", "EKO", "ECO", "BORTA", "AWAY", "COMFORT"].includes(dhwMode) ? dhwMode : dhwMode && !["n/a", "unknown", "unavailable"].includes(dhwMode) ? dhwMode : "Läge –");
    this._set("t_dmid", "topp " + fmt(top, 0, "°") + " · mitt " + fmt(mid, 0, "°"));
    this._set("t_dtank", (mode === "dhw" || mode === "topup") ? "Spiral fram/retur " + fmt(this._n("supply"), 0, "°") + " / " + fmt(this._n("return"), 0, "°") : "Spiral fram/retur – / –");
    this._set("t_buffer", fmt(tank, 0, " °C"));
    this._set("t_dvalve", "Ventil: " + (valveKnown ? (valveDhw ? "VV" : "värme") : "–"));
    const phase = this._state("dhw_phase") || "";
    const ds = mode === "topup" ? "TOP-UP" : mode === "defrost" ? "AVFROSTNING" : this._dhwPhaseLabel(phase); this._set("t_dstate", ds); $("t_dstate").style.fill = mode === "topup" ? "#ff5d5d" : mode === "dhw" ? "#ffc21a" : "#6f8fc4";
    // nyckeltal
    const flow = this._state("flow_switch");
    this._set("s_flow", flow === "on" ? "På" : flow === "off" ? "Av" : "–"); this._set("s_hp", fmt(this._n("hp"), 1, " bar")); this._set("s_exv", fmt(this._n("exv"), 0, " %"));
    this._set("s_cur", fmt(this._n("current"), 1, " A")); this._set("s_dt", Number.isFinite(fram) && Number.isFinite(ret) ? (fram - ret).toFixed(1) + " K" : "–"); this._set("s_rpm", fmt(rpm, 0, " rpm"));
    // effekt
    this._set("t_pw", Number.isFinite(pw) ? fmt(pw, 0, " W") : "–");
    const day = Number.isFinite(this._n("energy")) ? this._n("energy") : this._n("day_kwh");
    this._set("t_day", Number.isFinite(day) ? "idag " + fmt(day, 1, " kWh") : "–");
    // tillsats + lägen
    ["heater1", "heater2", "heater3"].forEach((k, i) => { const b = $("bolt" + i); b.setAttribute("class", "bolt" + (this._on(k) ? " on" : "")); });
    const dot = (id, on) => $(id).setAttribute("class", "dot" + (on ? " on" : ""));
    dot("c_comp", hz > 0); dot("c_heat", this._on("heat_on") || mode === "heat"); dot("c_dhw", this._on("dhw_on") || mode === "dhw" || mode === "topup"); dot("c_topup", this._on("topup_on") || mode === "topup"); dot("c_defr", this._on("defrost_all") || mode === "defrost");
    const bits = [this._on("heater1"), this._on("heater2"), this._on("heater3")].filter(Boolean).length;
    this._set("sub", this._on("dhw_valve") && hz === 0 && mode !== "defrost" && mode !== "topup" ? this._dhwStoppedText(phase) : mode === "idle" ? (hz===0 && primary ? "Kompressor vilar · cirkulation indikerad" : hz===0 ? "Kompressor vilar" : "Driftstatus oklar") : mode === "defrost" ? "Avfrostning pågår" : mode === "dhw" ? (ds === "LADDAR" ? "Laddar varmvatten" : ds === "EFTERGÅNG" ? "Varmvatten · eftergång" : ds === "FÖRBEREDER" ? "Varmvatten · förbereder" : "Varmvatten · " + ds) : mode === "topup" ? "Top-up (extra hög temperatur)" : "Värmer huset") ;
    if (bits) this._set("sub", $("sub").textContent + " · tillsats steg " + bits + "");
  }
}
if (!customElements.get("thermia-pulse-v2-card")) customElements.define("thermia-pulse-v2-card", ThermiaPulseV2Card);
window.customCards = window.customCards || [];
window.customCards.push({ type: "thermia-pulse-v2-card", name: "Thermia Pulse V2", description: "Animated live flow for the Thermia iTec XT10 gateway (read only)" });
