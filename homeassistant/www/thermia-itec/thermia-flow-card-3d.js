/*
 * thermia-flow-card-3d.js  v2.2.3
 * 3D version of thermia-flow-card (v1.5 logic). Read-only: reads sensors, writes nothing.
 *
 * Install:  copy to  /config/www/thermia-itec/thermia-flow-card-3d.js
 *           Settings > Dashboards > Resources > add  /local/thermia-itec/thermia-flow-card-3d.js  (JavaScript module)
 *           Card:  type: custom:thermia-flow-card-3d
 *
 * Options (all optional, same as the 2D card where they overlap):
 *   prefix: thermia_itec          (entity prefix; trailing underscores are trimmed)
 *   width: 70% | 700px            (default 100%)
 *   max_height: 600px | none      (default: screen height minus 150px)
 *   aspect: 0.6                   (height = width * aspect, before max_height)
 *   entities: { hz: sensor.xxx, power: sensor.xxx, energy: sensor.xxx, ... }
 *   test_defrost: true
 *   dhw_min / dhw_max / full_at: topup / level_sensor: weighted|top|mid|avg
 *   three_base: /local/three      (default CDN: https://cdn.jsdelivr.net/npm/three@0.128.0)
 *                                 local copy must keep the folder layout: build/ and examples/jsm/
 *   bloom: false                  (turn off glow, lighter for old tablets)
 *   sway: false                   (turn off the slow idle movement)
 *   pixel_ratio: 1.5              (max render resolution factor)
 *
 * New in 2.2 (all optional):
 *   views: false                  (hide the view buttons Översikt / Utedel / Inne / Hus)
 *   zoom: true                    (allow wheel / pinch zoom; off by default so the page scrolls)
 *   auto_reset: 120               (seconds without touch before the camera glides back; 0 = never)
 *   weather_fx: false             (turn off snow / rain / night sky / frost)
 *   test_weather: snowy | rainy   (force the weather effect for testing)
 *   test_night: true | false      (force night or day for testing)
 *   entities: { price: sensor.xxx, weather: weather.xxx, sun: sun.sun }
 *
 * Tap a unit, a label or a footer value to open the HA more-info pop-up for that sensor.
 * Drag to rotate, double-tap to glide back to the overview. Hover (mouse) shows the sensor.
 */
const VERSION = "2.2.3";
function thermiaEntityPrefix(config) {
  const raw = String((config && config.prefix) || "thermia_itec").trim().replace(/_+$/g, "");
  return (raw || "thermia_itec") + "_thermia_";
}
function thermiaFlowDefaults(config) {
  const p = thermiaEntityPrefix(config);
  return {
    hz: `sensor.${p}compressor_frequency_oem`,
    rpm: `sensor.${p}meny_info_utedel_flakt_1_varvt_0820_ord11`,
    current: `sensor.${p}meny_info_utedel_strom_0820_ord10`,
    hp: `sensor.${p}meny_info_utedel_hogtryck_0820_ord16`,
    exv: `sensor.${p}meny_info_utedel_exp_vent_procent_0820_ord13`,
    confirmed: `sensor.${p}info_utedel_bekraftad_temp_0820_ord7`,
    outdoor: `sensor.${p}utetemperatur_pump_07d0`,
    outdoor_unit: `sensor.${p}utedel_omgivningstemperatur_0820`,
    supply: `sensor.${p}framledning_07d0`,
    return: `sensor.${p}returledning_07d0`,
    dhw_mode: `sensor.${p}varmvatten_lage_042f`,
    flow_switch: `binary_sensor.${p}lab_flodesvakt_kandidat_082e_b3`,
    cond_dt: `sensor.${p}lab_dt_kondensor`,
    supply_target: `sensor.${p}borvarde_systemframledning_kandidat_0848`,
    dhw_top: `sensor.${p}varmvatten_topp_07d0`,
    dhw_w: `sensor.${p}viktad_varmvattentemp_kandidat_0848_ord9`,
    tank: `sensor.${p}tank_07d0`,
    dhw_mid: `sensor.${p}varmvatten_mitt_kandidat_07d0`,
    dhw_start: `sensor.${p}meny_varmvatten_start_041d`,
    dhw_stop: `sensor.${p}meny_varmvatten_stopp_0424`,
    dhw_topstop: `sensor.${p}meny_varmvatten_toppv_stopp_0421`,
    room: `sensor.${p}rumstemperatur_080c`,
    power: "",
    energy: "",
    heat_on: `binary_sensor.${p}varme_aktiv_byggnad_0864_b0`,
    dhw_on: `binary_sensor.${p}varmvatten_aktiv_0864_b1`,
    dhw_block: `binary_sensor.${p}kalender_f1_varmvatten_blockerat_aktiv_05bb`,
    dhw_phase: `sensor.${p}varmvatten_beredningsfas_indikering`,
    bus: `binary_sensor.${p}bus_ok`,
    data_age: `sensor.${p}gateway_last_frame_age`,
    dhw_valve: `binary_sensor.${p}varmvattenventil_07dd_b0`,
    topup_on: `binary_sensor.${p}varmvatten_topp_up_aktiv_0864_b2`,
    defrost_b: `binary_sensor.${p}avfrostning_byggnad_0864_b4`,
    defrost_dhw: `binary_sensor.${p}avfrostning_varmvatten_0864_b5`,
    defrost_all: `binary_sensor.${p}avfrostning_pagar_alla`,
    el_fram: `sensor.${p}element_framledning`,
    el_ret: `sensor.${p}element_retur`,
    el_valid: `binary_sensor.${p}elementvatten_giltigt`,
    pump_cond: `sensor.${p}cirkulationspump_klass_a_kondensor_kandidat_07d0_ord16`,
    pump_heat: `sensor.${p}extra_cirkulationspump_varmekrets_kandidat_07d0_ord17`,
    room_set: `sensor.${p}rumsborvarde_03f4`,
    day_kwh: "",
    cond_in: `sensor.${p}condenser_in`,
    cond_out: `sensor.${p}condenser_out`,
    unit_on: `binary_sensor.${p}utedel_i_drift_0820_b9`,
    heater1: `binary_sensor.${p}elpatron_1_kandidat_07dd_b7`,
    heater2: `binary_sensor.${p}elpatron_2_kandidat_07de_b4`,
    heater3: `binary_sensor.${p}elpatron_3_kandidat_07de_b3`,
    price: "",
    weather: "",
    sun: "sun.sun",
  };
}
// camera views: target, direction from target, distance as a function of aspect (w/h)
const VIEWS = {
  overview: { name: "Översikt", t: [0.1, 1.5, 0], d: [1.9, 5.5, 14.1], dist: (a) => Math.max(14.5, 26.5 / a) },
  out: { name: "Utedel", t: [-4, 1.25, 0.1], d: [1.7, 1.6, 5], dist: (a) => Math.max(6.5, 11 / a) },
  inne: { name: "Inne", t: [0.15, 1.6, 0], d: [1.4, 1.2, 5], dist: (a) => Math.max(7.5, 11.5 / a) },
  hus: { name: "Hus", t: [3.7, 1.5, -0.7], d: [-0.9, 1.5, 5], dist: (a) => Math.max(7.5, 12.5 / a) },
};
const WX = {
  "clear-night": "klart", sunny: "sol", partlycloudy: "halvklart", cloudy: "mulet", fog: "dimma",
  rainy: "regn", pouring: "skyfall", snowy: "snö", "snowy-rainy": "snöblandat regn", hail: "hagel",
  lightning: "åska", "lightning-rainy": "åska och regn", windy: "blåsigt", "windy-variant": "blåsigt", exceptional: "extremt väder",
};
function thermiaFlowLegacy(config) {
  const p = thermiaEntityPrefix(config);
  return {
    "sensor.thermia_elementvatten_fram": `sensor.${p}element_framledning`,
    "sensor.thermia_elementvatten_retur": `sensor.${p}element_retur`,
    "binary_sensor.thermia_elementvatten_giltigt": `binary_sensor.${p}elementvatten_giltigt`,
    [`sensor.${p}kondensorpump_flode_kandidat_07d0_ord16`]: `sensor.${p}cirkulationspump_klass_a_kondensor_kandidat_07d0_ord16`,
    [`sensor.${p}cirkulationspump_varvtal_kandidat_07d0_ord17`]: `sensor.${p}extra_cirkulationspump_varmekrets_kandidat_07d0_ord17`,
  };
}
// more-info fallbacks if the first entity is missing
const FALLBACK = { dhw_w: "dhw_top", el_fram: "supply", el_ret: "return", power: "hz", rpm: "outdoor" };

const CSS = `
:host{display:block}
ha-card{display:block;background:radial-gradient(1200px 600px at 50% 0%,#101a33 0%,#070b14 60%,#04060c 100%);color:#d7e6ff;overflow:hidden;border:1px solid #1b2a4d;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif}
.stage{position:relative;width:100%;height:480px;--s:1;user-select:none;-webkit-user-select:none}
canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;touch-action:none;outline:none}
.msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#6f8fc4;font-size:13px;letter-spacing:.12em;text-align:center;padding:20px}
.hud{position:absolute;left:calc(var(--s)*20px);top:calc(var(--s)*16px);pointer-events:none}
.title,.lt{font-size:calc(var(--s)*10.5px);letter-spacing:.18em;color:#6f8fc4;text-transform:uppercase}
.badge{font-size:calc(var(--s)*11.5px);letter-spacing:.2em;margin-top:4px;color:#6f8fc4;transition:color .6s;text-shadow:0 0 10px currentColor}
.lab{position:absolute;left:0;top:0;background:rgba(10,18,38,.62);border:1px solid #2a4380;border-radius:calc(var(--s)*12px);padding:calc(var(--s)*7px) calc(var(--s)*11px);min-width:calc(var(--s)*118px);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);cursor:pointer;will-change:transform;transition:border-color .6s,box-shadow .6s,opacity .4s;white-space:nowrap;visibility:hidden}
.ready .lab{visibility:visible}
.lab:hover{border-color:#4d6fb8}
.v{font-size:calc(var(--s)*20px);font-weight:600}
.big{font-size:calc(var(--s)*34px);font-weight:700;line-height:1;text-shadow:0 0 10px rgba(61,242,255,.55)}
.v2{font-size:calc(var(--s)*15px);font-weight:600}
.u{font-size:calc(var(--s)*11px);color:#6f8fc4}
.row{display:flex;align-items:baseline;gap:calc(var(--s)*6px)}
.row2{display:flex;justify-content:space-between;gap:calc(var(--s)*16px);align-items:baseline;margin-top:2px}
.ra{text-align:right}
.r{margin-left:calc(var(--s)*10px);letter-spacing:0;text-transform:none}
.held{opacity:.55}
#t_lvl.waiting{border:1px dashed rgba(107,208,255,.6);border-radius:8px;padding:1px 6px;background:rgba(107,208,255,.10);color:#a8dcff}
.sub{font-size:calc(var(--s)*12.5px);color:#d7e6ff;opacity:.85;margin-top:4px}
.modes{display:flex;flex-wrap:wrap;gap:calc(var(--s)*6px) calc(var(--s)*14px);margin-top:calc(var(--s)*10px);font-size:calc(var(--s)*11px);color:#6f8fc4}
.modes span{display:inline-flex;align-items:center;gap:calc(var(--s)*5px)}
.dot{display:inline-block;width:calc(var(--s)*8px);height:calc(var(--s)*8px);border-radius:50%;background:#1b2a4d;transition:background .5s,box-shadow .5s}
.dot.on{background:var(--c);box-shadow:0 0 8px var(--c)}
.pm{margin-top:3px}
.nohouse{display:none;font-size:calc(var(--s)*10px);color:#8fd8ff;letter-spacing:.06em;margin-top:2px}
.nodef .nohouse{display:block}
.running #L_cmp{border-color:#3df2ff;box-shadow:0 0 16px rgba(61,242,255,.22)}
.heating #L_house{border-color:#ff8a3d;box-shadow:0 0 16px rgba(255,138,61,.25)}
.charging #L_tank{border-color:#ff8a3d;box-shadow:0 0 16px rgba(255,138,61,.25)}
.defrost #L_out{border-color:#8fd8ff;box-shadow:0 0 16px rgba(143,216,255,.35)}
.nodef #L_house{opacity:.7}
.st{font-weight:700;letter-spacing:.14em;margin-left:calc(var(--s)*6px)}
.bolt{display:inline-block;width:calc(var(--s)*11px);height:calc(var(--s)*14px);opacity:0;vertical-align:-1px;margin-left:4px}
.topup .bolt{opacity:1;animation:pulse 1.1s ease-in-out infinite}
@keyframes pulse{50%{opacity:.35;transform:scale(1.15)}}
#L_def{background:none;border:none;color:#ffb27a;font-size:calc(var(--s)*10px);letter-spacing:.06em;padding:0;min-width:0;opacity:0;pointer-events:none;backdrop-filter:none;-webkit-backdrop-filter:none}
.defrost #L_def{opacity:1}
.foot{position:absolute;left:0;right:0;bottom:0;display:flex;flex-wrap:wrap;gap:calc(var(--s)*6px) calc(var(--s)*28px);padding:calc(var(--s)*10px) calc(var(--s)*20px) calc(var(--s)*12px);background:linear-gradient(rgba(4,6,12,0),rgba(4,6,12,.85))}
.foot>div{cursor:pointer}
.views{position:absolute;right:calc(var(--s)*16px);top:calc(var(--s)*14px);display:flex;gap:calc(var(--s)*6px);visibility:hidden}
.ready .views{visibility:visible}
.narrow .views{flex-direction:column;align-items:flex-end}
.noviews .views{display:none}
.vbtn{font:inherit;font-size:calc(var(--s)*10.5px);letter-spacing:.14em;text-transform:uppercase;color:#6f8fc4;background:rgba(10,18,38,.55);border:1px solid #1b2a4d;border-radius:calc(var(--s)*14px);padding:calc(var(--s)*5px) calc(var(--s)*11px);cursor:pointer;transition:color .3s,border-color .3s,box-shadow .3s;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.vbtn:hover{color:#d7e6ff;border-color:#4d6fb8}
.vbtn.on{color:#3df2ff;border-color:#3df2ff;box-shadow:0 0 12px rgba(61,242,255,.25)}
.tip{position:absolute;left:0;top:0;pointer-events:none;background:rgba(6,12,26,.88);border:1px solid #3df2ff;border-radius:8px;padding:6px 10px;font-size:12px;color:#d7e6ff;white-space:nowrap;opacity:0;transition:opacity .15s;box-shadow:0 0 14px rgba(61,242,255,.2);z-index:5}
.tip b{color:#3df2ff;font-weight:600}
.tip i{display:block;font-style:normal;font-size:10px;color:#6f8fc4;letter-spacing:.08em;margin-top:2px}
`;

const BOLT = `<svg class="bolt" viewBox="-13 -25 26 50"><path d="M3-24L-12 4H-1L-4 24L12-6H1Z" fill="#ffe14d"/></svg>`;

const HTML = `
<ha-card><div class="stage" id="stage">
 <div class="msg" id="msg">LADDAR 3D…</div>
 <div class="hud"><div class="title">THERMIA iTEC · LIVE 3D</div><div class="badge" id="badge">STANDBY</div><div class="sub" id="t_sub"></div><div class="modes"><span><i class="dot" id="m_comp" style="--c:#22c55e"></i>Kompressor</span><span><i class="dot" id="m_heat" style="--c:#ff8a3d"></i>Värme</span><span><i class="dot" id="m_dhw" style="--c:#6bd0ff"></i>Varmvatten</span><span><i class="dot" id="m_top" style="--c:#ff5d5d"></i>Top-up</span><span><i class="dot" id="m_def" style="--c:#8fd8ff"></i>Avfrostning</span></div></div>

 <div class="lab" id="L_out" data-k="outdoor">
  <div class="lt">UTEDEL<span class="u r" data-k="unit_on"><i class="dot" id="d_unit" style="--c:#22c55e"></i> <span id="t_unit">står</span></span></div>
  <div class="row"><span class="v" id="t_ute2">–</span><span class="u">ute (pump)</span></div>
  <div class="u" id="t_omg">–</div>
  <div class="u" id="t_rpm">–</div>
  <div class="u" id="t_wx" data-k="weather"></div>
 </div>

 <div class="lab" id="L_cmp" data-k="hz">
  <div class="lt">KOMPRESSOR</div>
  <div class="row"><span class="big" id="t_hz">0</span><span class="u">Hz</span></div>
  <div class="row2"><span class="v2" id="t_w">–</span><span class="u" id="t_hp">–</span></div>
  <div class="u pm" id="t_pc" data-k="pump_cond">–</div>
  <div class="u" id="t_pc_io" data-k="cond_in"></div>
  <div class="u" id="t_cond_dt" data-k="cond_dt">–</div>
  <div class="u" id="t_flow" data-k="flow_switch">–</div>
 </div>

 <div class="lab" id="L_house" data-k="el_fram">
  <div class="lt">VÄRME<span class="u r" id="t_rum">rum –</span></div>
  <div class="row2">
   <div><div class="v2" id="t_fram">–</div><div class="u" id="t_fram_l">element fram</div></div>
   <div class="ra"><div class="v2" id="t_ret">–</div><div class="u" id="t_ret_l">retur</div></div>
  </div>
  <div class="u" id="t_supply_target" data-k="supply_target">–</div>
  <div class="u pm" id="t_ph" data-k="pump_heat">–</div>
  <div class="u" id="t_buffer" data-k="tank">Bufferttank –</div>
  <div class="nohouse">ingen värme till huset</div>
 </div>

 <div class="lab" id="L_tank" data-k="dhw_w">
  <div class="lt">VARMVATTEN<span class="st" id="t_state">VILA</span>${BOLT}</div>
  <div class="row"><span class="v" id="t_dhw">–</span><span class="u" id="t_lvl">–</span></div>
  <div class="u" id="t_vtop"></div>
  <div class="u" id="t_vmid"></div>
  <div class="u" id="t_dmode" data-k="dhw_mode">–</div>
  <div class="u" id="t_dvalve" data-k="dhw_valve">–</div>
  <div class="u" id="t_vheat" style="color:#ffe14d"></div>
  <div class="u" id="t_vspi"></div>
  <div class="u" id="t_hilo"></div>
 </div>

 <div class="lab" id="L_def">← avfrostar</div>

 <div class="foot">
  <div data-k="el_fram"><div class="lt" id="t_dt_l">ΔT ELEMENT</div><div class="v2" id="t_dt">–</div></div>
  <div data-k="exv"><div class="lt">EXP.VENT</div><div class="v2" id="t_exv">–</div></div>
  <div data-k="current"><div class="lt">STRÖM</div><div class="v2" id="t_cur">–</div></div>
  <div data-k="day_kwh"><div class="lt">IDAG</div><div class="v2" id="t_day">–</div></div>
  <div data-k="heater1"><div class="lt">TILLSATS</div><div class="v2" id="t_heat">–</div></div>
  <div data-k="confirmed"><div class="lt">BEKRÄFTAD TEMP</div><div class="v2" id="t_sat">–</div></div>
  <div data-k="price"><div class="lt">KOSTAR NU</div><div class="v2" id="t_cost">–</div></div>
 </div>
 <div class="views" id="views"></div>
 <div class="tip" id="tip"></div>
</div></ha-card>`;

function stepMeltwater(effect, defrosting, belowFreezing, dt) {
  // The animation represents meltwater, independent of the frame rate.
  effect.level = Math.max(0, Math.min(1, effect.level + dt * (defrosting ? 1 / 24 : -1 / 55)));
  effect.water.visible = effect.level > 0;
  effect.water.scale.set(0.35 + effect.level * 0.65, 1, 0.28 + effect.level * 0.72);
  effect.water.material.opacity = Math.min(0.58, effect.level * 2.4);

  const iceTarget = belowFreezing ? (defrosting ? 0.24 : 0.78) : 0;
  effect.iceOpacity += (iceTarget - effect.iceOpacity) * Math.min(1, dt / 4);
  effect.icicles.visible = effect.iceOpacity > 0.015;
  effect.iceMaterial.opacity = effect.iceOpacity;

  for (const { drop, ripple, period, offset } of effect.drops) {
    const phase = ((effect.time + offset) % period) / period;
    const falling = phase < 0.42;
    drop.visible = defrosting && falling;
    if (drop.visible) {
      const progress = phase / 0.42;
      drop.position.y = 0.23 - 0.212 * progress * progress;
      drop.scale.y = 1 + 1.8 * progress;
    }

    ripple.visible = defrosting && !falling;
    if (ripple.visible) {
      const splash = (phase - 0.42) / 0.58;
      ripple.scale.setScalar(0.25 + 1.6 * splash);
      ripple.material.opacity = (1 - splash) * 0.54;
    }
  }
  effect.time += dt;
}

class ThermiaFlowCard3D extends HTMLElement {
  setConfig(config) {
    this._cfg = config || {};
    const overrides = { ...(this._cfg.entities || {}) };
    if (overrides.energy && !overrides.day_kwh) overrides.day_kwh = overrides.energy;
    if (overrides.day_kwh && !overrides.energy) overrides.energy = overrides.day_kwh;
    this._e = { ...thermiaFlowDefaults(this._cfg), ...overrides };
    const legacy = thermiaFlowLegacy(this._cfg);
    for (const key of Object.keys(this._e)) this._e[key] = legacy[this._e[key]] || this._e[key] || "";
    if (this._e.energy && !this._e.day_kwh) this._e.day_kwh = this._e.energy;
    if (this._e.day_kwh && !this._e.energy) this._e.energy = this._e.day_kwh;
    if (this.card) { this._applySize(); this._resize(true); }
  }
  getCardSize() { return 7; }
  static getStubConfig() { return {}; }

  set hass(h) {
    this._hass = h;
    if (!this._root) this._build();
    this._update();
  }

  connectedCallback() { this._alive = true; if (this._g) this._startLoop(); }
  disconnectedCallback() { this._alive = false; }

  // ---------- DOM ----------
  _build() {
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `<style>${CSS}</style>${HTML}`;
    const $ = (id) => this._root.getElementById(id);
    this.$ = $;
    this.card = this._root.querySelector("ha-card");
    this.stage = $("stage");
    this._applySize();
    this._root.querySelectorAll("[data-k]").forEach((el) => {
      el.addEventListener("click", (ev) => { ev.stopPropagation(); this._moreInfo(el.dataset.k); });
    });
    this._view = "overview";
    const vb = $("views");
    for (const [k, v] of Object.entries(VIEWS)) {
      const b = document.createElement("button");
      b.className = "vbtn" + (k === "overview" ? " on" : "");
      b.textContent = v.name;
      b.dataset.v = k;
      b.addEventListener("click", (ev) => { ev.stopPropagation(); this._touch(); this._flyTo(k); });
      vb.appendChild(b);
    }
    this._vis = true;
    this._alive = this.isConnected;
    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this.stage);
    window.addEventListener("resize", () => this._resize(true));
    this._io = new IntersectionObserver((e) => { this._vis = e[0].isIntersecting; });
    this._io.observe(this.stage);
    this._resize(true);
    this._init3d();
  }

  _applySize() {
    const c = this._cfg || {};
    this.card.style.width = c.width || "100%";
    this.card.style.margin = "0 auto";
    this.stage.classList.toggle("noviews", c.views === false);
  }

  _resize(force) {
    if (!this.stage) return;
    const W = this.stage.clientWidth || 600;
    if (!force && W === this._W) return;
    const c = this._cfg || {};
    const mh = c.max_height;
    const top = Math.max(56, Math.min(300, this.stage.getBoundingClientRect().top || 150));
    const maxH = !mh ? window.innerHeight - top - 12 : (mh === "none" ? Infinity : parseFloat(mh) || Infinity);
    const H = Math.round(Math.max(280, Math.min(W * (Number(c.aspect) || 0.6), maxH)));
    this._W = W; this._H = H;
    this.stage.style.height = H + "px";
    this.stage.classList.toggle("narrow", W < 640);
    this.stage.style.setProperty("--s", Math.max(0.62, Math.min(1.45, W / 1050)).toFixed(3));
    const g = this._g;
    if (g) {
      g.R.setSize(W, H, false);
      g.cam.aspect = W / H;
      g.cam.updateProjectionMatrix();
      if (g.composer) g.composer.setSize(W, H);
      this._fitCamera();
    }
  }

  // camera position and target for a named view at the current aspect ratio
  _viewPose(name) {
    const T = this._T, v = VIEWS[name] || VIEWS.overview;
    const a = this._W / this._H;
    const t = new T.Vector3(...v.t), d = new T.Vector3(...v.d).normalize();
    return { t, p: t.clone().addScaledVector(d, v.dist(a)) };
  }

  // jump to the current view (used on start and resize)
  _fitCamera() {
    const g = this._g;
    if (!g) return;
    g.fly = null;
    const o = this._viewPose(this._view || "overview");
    g.cam.position.copy(o.p);
    g.ctl.target.copy(o.t);
    g.ctl.maxDistance = Math.max(30, this._viewPose("overview").p.distanceTo(new this._T.Vector3(...VIEWS.overview.t)) * 1.3);
    g.ctl.enabled = true;
    g.ctl.update();
  }

  // glide the camera to a named view
  _flyTo(name) {
    const g = this._g;
    if (!g || !VIEWS[name]) return;
    this._view = name;
    this._moved = name !== "overview";
    this._root.querySelectorAll(".vbtn").forEach((b) => b.classList.toggle("on", b.dataset.v === name));
    const o = this._viewPose(name);
    g.fly = { t: 0, dur: 1.4, p0: g.cam.position.clone(), q0: g.ctl.target.clone(), p1: o.p, q1: o.t };
    g.ctl.enabled = false;
  }

  _touch() { this._lastTouch = Date.now(); }

  _moreInfo(key) {
    if (!this._hass || !key) return;
    let id = this._e[key];
    if ((!id || !this._hass.states[id]) && FALLBACK[key]) id = this._e[FALLBACK[key]];
    if (!id) return;
    const ev = new Event("hass-more-info", { bubbles: true, composed: true });
    ev.detail = { entityId: id };
    this.dispatchEvent(ev);
  }

  // ---------- data (same logic as the 2D card v1.5) ----------
  _id(key) {
    const id = this._e && this._e[key];
    return id ? id : "";
  }
  _num(key) {
    const id = this._id(key);
    const s = id && this._hass && this._hass.states[id];
    if (!s) return null;
    const v = parseFloat(s.state);
    return isNaN(v) ? null : v;
  }
  _state(key) {
    const id = this._id(key);
    return id ? this._hass?.states[id]?.state : undefined;
  }
  _on(key) {
    const id = this._id(key);
    const s = id && this._hass && this._hass.states[id];
    return !!s && s.state === "on";
  }
  _f(v, d = 1, u = "") { return v === null ? "–" : v.toFixed(d) + u; }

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
    const $ = this.$;
    if (!$) return;
    const hz = this._num("hz") || 0;
    const rpm = this._num("rpm") || 0;
    const power = this._num("power");
    const fram = this._num("supply"), ret = this._num("return");
    const dhw = this._num("dhw_top"), tank = this._num("tank");
    const defrost = !!this._cfg.test_defrost || this._on("defrost_b") || this._on("defrost_dhw") || this._on("defrost_all");
    const phase = this._state("dhw_phase") || "";
    const dhwPhase = this._on("topup_on") ? "TOP-UP" : defrost ? "AVFROSTNING" : this._dhwPhaseLabel(phase);
    const defrostAll = this._on("defrost_all");
    const defrostBld = !!this._cfg.test_defrost || this._on("defrost_b") || (defrostAll && !this._on("defrost_dhw"));
    const running = hz > 0;
    let heat = this._on("heat_on"), hot = this._on("dhw_on");
    const topup = this._on("topup_on");
    const now = Date.now();
    this._dh = (this._dh || []).filter((x) => now - x.t < 600000);
    if (dhw !== null) this._dh.push({ t: now, v: dhw });
    if (running && dhw !== null && this._dh.length > 1 && dhw - Math.min(...this._dh.map((x) => x.v)) >= 1) this._hotUntil = now + 300000;
    if (!running) this._hotUntil = 0;
    if (!hot && running && this._hotUntil && now < this._hotUntil) { hot = true; heat = false; }
    if (!heat && !hot && running && fram !== null && ret !== null && fram - ret > 2) heat = true;

    const spd = Math.max(0.7, 3.4 - hz * 0.075);
    const fanDur = rpm > 0 ? Math.max(0.45, 5 - rpm / 150) : 0;
    const ringDur = running ? Math.max(0.8, 6 - hz * 0.14) : 0;

    const heatOn = running && heat && !defrostBld;
    const dhwOn = running && hot;
    const charging = running && hot && !defrost;

    const st = this.stage.classList;
    st.toggle("running", running);
    st.toggle("heating", heatOn);
    st.toggle("charging", dhwOn);
    st.toggle("defrost", defrost);
    st.toggle("nodef", defrostBld);
    st.toggle("topup", topup);

    // badge
    let b = "STANDBY", col = "#6f8fc4";
    if (defrost) { b = "AVFROSTNING"; col = "#8fd8ff"; }
    else if (running && hot) { b = topup ? "VARMVATTEN · TOPPVÄRMNING" : "VARMVATTEN"; col = "#ff8a3d"; }
    else if (running && heat) { b = "VÄRME"; col = "#ff8a3d"; }
    else if (running) { b = "KOMPRESSOR IGÅNG"; col = "#3df2ff"; }
    $("badge").textContent = b; $("badge").style.color = col;

    const t = (id, v) => { const el = $(id); if (el.textContent !== v) el.textContent = v; };
    t("t_hz", hz.toFixed(0));
    t("t_w", power === null ? "–" : power.toFixed(0) + " W");
    t("t_hp", this._f(this._num("hp"), 1, " bar"));
    t("t_sat", this._f(this._num("confirmed"), 1, " °C"));
    t("t_ute2", this._f(this._num("outdoor"), 0, " °C"));
    t("t_omg", "utedel " + this._f(this._num("outdoor_unit"), 1, " °C"));
    t("t_rpm", "fläkt " + (rpm > 0 ? rpm.toFixed(0) + " rpm" : "stilla"));

    const elF = this._num("el_fram"), elR = this._num("el_ret");
    const hF = elF, hR = elR;
    const valid = this._on("el_valid");
    t("t_fram", this._f(hF, 0, " °C"));
    t("t_ret", this._f(hR, 0, " °C"));
    const held = !valid || defrostBld || (hot && running);
    $("t_fram").classList.toggle("held", held);
    $("t_ret").classList.toggle("held", held);
    t("t_fram_l", held ? "fram (senast)" : "element fram");
    t("t_ret_l", held ? "retur (senast)" : "retur");
    t("t_vspi", charging ? "spiral " + this._f(fram, 0, "") + "→" + this._f(ret, 0, " °C") : "");
    { const rs = this._num("room_set"); t("t_rum", "rum " + this._f(this._num("room"), 1, "°") + (rs !== null ? " · mål " + this._f(rs, 1, "°") : "")); }
    const dA = charging ? fram : hF, dB = charging ? ret : hR;
    t("t_dt_l", charging ? "ΔT VV-SPIRAL" : "ΔT ELEMENT");
    t("t_dt", dA !== null && dB !== null ? (dA - dB).toFixed(1) + " K" : "–");
    t("t_exv", this._f(this._num("exv"), 0, " %"));
    t("t_cur", this._f(this._num("current"), 1, " A"));
    const pc = this._num("pump_cond"), ph = this._num("pump_heat");
    t("t_pc", "Kondensorpump " + this._f(pc, 0, " %"));
    t("t_ph", "Värmekretspump " + this._f(ph, 0, " %"));
    t("t_supply_target", "Fram bör " + this._f(this._num("supply_target"), 0, " °C"));
    const flow = this._state("flow_switch");
    t("t_flow", "Flödesvakt: " + (flow === "on" ? "på" : flow === "off" ? "av" : "–"));
    const ci = this._num("cond_in"), co = this._num("cond_out");
    {
      let condDt = this._num("cond_dt");
      if (condDt === null && ci !== null && co !== null) condDt = Math.abs(ci - co);
      t("t_cond_dt", "ΔT kondensor " + this._f(condDt, 1, " K"));
    }
    t("t_pc_io", ci !== null ? "kondensor in " + this._f(ci, 0, "°") + " · ut " + this._f(co, 0, "°") : "");
    const unitOn = this._on("unit_on") || running;
    $("d_unit").classList.toggle("on", unitOn); t("t_unit", unitOn ? "i drift" : "står");
    const steps = [1, 2, 3].filter((i) => this._on("heater" + i));
    t("t_heat", steps.length ? "steg " + steps.join("+") : "av");
    t("t_vheat", steps.length ? "tillsats steg " + steps.join("+") + " (kandidat)" : "");
    t("t_day", this._f(this._num("energy") ?? this._num("day_kwh"), 1, " kWh"));
    t("t_buffer", "Bufferttank " + this._f(tank, 0, " °C"));
    const dhwMode = this._state("dhw_mode");
    t("t_dmode", ["KOMFORT", "EKO", "ECO", "BORTA", "AWAY", "COMFORT"].includes(dhwMode) ? dhwMode : dhwMode && !["n/a", "unknown", "unavailable"].includes(dhwMode) ? dhwMode : "Läge –");
    const valve = this._state("dhw_valve");
    t("t_dvalve", "Ventil: " + (valve === "on" ? "VV" : valve === "off" ? "värme" : "–"));
    {
      const sub = defrost ? "Avfrostning pågår" : this._on("dhw_valve") && this._num("hz") === 0 && !topup ? this._dhwStoppedText(phase) : dhwPhase === "TOP-UP" ? "Top-up (extra hög temperatur)" : dhwPhase === "LADDAR" ? "Laddar varmvatten" : dhwPhase === "EFTERGÅNG" ? "Varmvatten · eftergång" : dhwPhase === "FÖRBEREDER" ? "Varmvatten · förbereder" : heatOn ? "Värmer huset" : running ? "Kompressorn går" : "Pumpen vilar";
      t("t_sub", sub + (this._on("dhw_valve") ? " · ventil till VV" : "") + (steps.length ? " · tillsats steg " + steps.length + "" : ""));
      const dot = (id, on) => $(id).classList.toggle("on", !!on);
      dot("m_comp", running); dot("m_heat", heatOn); dot("m_dhw", running && hot); dot("m_top", topup); dot("m_def", defrost);
    }

    // tank colors: top = DHW top, bottom = mid (or tank)
    const c = (v) => {
      if (v === null) return [58, 123, 255];
      const k = Math.min(1, Math.max(0, (v - 25) / 25));
      return [Math.round(58 + k * 197), Math.round(123 + k * 15), Math.round(255 - k * 194)];
    };
    const mid = this._num("dhw_mid");
    const topC = c(dhw), botC = c(mid !== null ? mid : tank);

    // tank level (same as 2D card)
    const sStart = this._num("dhw_start"), sStop = this._num("dhw_stop");
    const lo = Number(this._cfg.dhw_min) || (sStart !== null ? sStart : 45);
    const sTop = this._num("dhw_topstop");
    const fullTop = this._cfg.full_at === "topup";
    const hi = Number(this._cfg.dhw_max) || (fullTop && sTop !== null ? sTop : (sStop !== null ? sStop : 58));
    const src = this._cfg.level_sensor || "weighted";
    const dhwW = this._num("dhw_w");
    let ref = null;
    if (src === "weighted") ref = dhwW !== null ? dhwW : dhw;
    else if (src === "top") ref = dhw;
    else if (src === "avg") ref = dhw !== null && mid !== null ? (dhw + mid) / 2 : (dhw !== null ? dhw : mid);
    else if (src === "mid") ref = mid !== null ? mid : dhw;
    else ref = dhw !== null ? dhw : mid;
    let lvl = null;
    if (ref !== null && hi > lo) lvl = Math.min(1, Math.max(0, (ref - lo) / (hi - lo)));
    t("t_dhw", this._f(dhwW !== null ? dhwW : dhw, 0, " °C"));
    $("t_dhw").title = dhwW !== null ? "Viktad varmvattentemperatur" : dhw !== null ? "Toppgivare" : "Temperatur saknas";
    const dhwWaiting = lvl !== null && ref < lo;
    const vvMain = dhwW !== null ? dhwW : dhw;
    const vvTemp = vvMain === null ? "–" : String(Math.round(vvMain));
    t("t_lvl", this._state("dhw_block") === "on" ? "VV-blockering aktiv" + (vvMain === null ? "" : " · " + vvTemp + "°") : vvTemp + "° · start vid " + Math.round(lo) + "° · stopp " + Math.round(hi) + "°");
    $("t_lvl").classList.toggle("waiting", dhwWaiting);
    t("t_hilo", "start " + Math.round(lo) + "° · full " + Math.round(hi) + "°");
    t("t_vtop", "topp " + this._f(dhw, 0, " °C"));
    t("t_vmid", "mitt " + this._f(mid, 0, " °C"));
    {
      const s = [dhwPhase, dhwPhase === "AVFROSTNING" ? "#bfe9ff" : dhwPhase === "TOP-UP" ? "#ff7a45" : ["LADDAR", "EFTERGÅNG", "FÖRBEREDER", "VENTIL→VV"].includes(dhwPhase) ? "#6bd0ff" : "#6f8fc4"];
      t("t_state", s[0]); $("t_state").style.color = s[1];
    }

    // weather, day/night, frost
    const fx = this._cfg.weather_fx !== false;
    const ws = this._id("weather") ? this._hass.states[this._id("weather")] : undefined;
    const cond = this._cfg.test_weather || (ws ? ws.state : "");
    const precip = !fx ? null : /snow|hail/.test(cond) ? "snow" : /rain|pouring/.test(cond) ? "rain" : null;
    const sunS = this._id("sun") ? this._hass.states[this._id("sun")] : undefined;
    const night = !fx ? false : this._cfg.test_night !== undefined ? !!this._cfg.test_night : !!sunS && sunS.state === "below_horizon";
    const outT = this._num("outdoor");
    const frost = fx && ((outT !== null && outT <= 0) || precip === "snow");
    const ambient = this._num("outdoor_unit") ?? outT;
    const belowFreezing = ambient !== null && ambient <= 0;
    t("t_wx", ws || this._cfg.test_weather ? "väder " + (WX[cond] || cond) + (night ? " · natt" : "") : "");

    // cost right now = power x price
    const price = this._num("price");
    const costEl = $("t_cost");
    if (power !== null && price !== null) {
      t("t_cost", ((power / 1000) * price).toFixed(2) + " kr/h");
      const lv = this._priceLevel(price);
      costEl.style.color = lv === null ? "" : lv < 0.34 ? "#4ade80" : lv < 0.67 ? "#ffb27a" : "#ff6b6b";
      costEl.title = price.toFixed(2) + " kr/kWh";
    } else { t("t_cost", "–"); costEl.style.color = ""; }

    const colKey = topC.join() + "|" + botC.join();
    const dataAge = this._num("data_age");
    const houseCirculation = this._on("bus") && dataAge !== null && dataAge >= 0 && dataAge <= 45 && ph !== null && ph > 0 && ph <= 100;
    const condenserCirculation = this._on("bus") && dataAge !== null && dataAge >= 0 && dataAge <= 45 && pc !== null && pc > 0 && pc <= 100 && flow === "on";
    this._s = { precip, night, frost, belowFreezing, heaters: steps.length, pc: pc !== null && pc > 0 && pc <= 100 ? pc : 0, ph: houseCirculation ? ph : 0, houseCirculation, condenserCirculation, valve, hz, rpm, running, heatOn, dhwOn, refOn: running || defrost, defrost, defrostBld, topup, spd, fanDur, ringDur, lvl, topC, botC };
    if (colKey !== this._colKey) { this._colKey = colKey; this._applyTank(); }
  }

  // where today's price sits between today's min (0) and max (1); null if no price list
  _priceLevel(price) {
    const s = this._id("price") ? this._hass.states[this._id("price")] : undefined;
    if (!s) return null;
    if (this._plKey !== s.last_updated) {
      this._plKey = s.last_updated;
      this._pl = null;
      const a = s.attributes || {};
      const list = a["prislista_med_påslag"] || a.raw_today || a.today || [];
      const d = new Date();
      const today = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      const vals = [];
      if (Array.isArray(list)) {
        for (const r of list) {
          if (r === null) continue;
          if (typeof r === "number") { vals.push(r); continue; }
          const when = String(r.tid || r.start || "");
          const v = parseFloat(r.pris !== undefined ? r.pris : r.value);
          if (!isNaN(v) && (!when || when.slice(0, 10) === today)) vals.push(v);
        }
      }
      if (vals.length > 1) this._pl = [Math.min(...vals), Math.max(...vals)];
    }
    if (!this._pl || this._pl[1] - this._pl[0] < 0.01) return null;
    return Math.min(1, Math.max(0, (price - this._pl[0]) / (this._pl[1] - this._pl[0])));
  }

  // friendly text for the hover tooltip
  _describe(key) {
    if (!this._hass || !key) return null;
    let id = this._id(key);
    if ((!id || !this._hass.states[id]) && FALLBACK[key]) id = this._id(FALLBACK[key]);
    const s = id && this._hass.states[id];
    if (!s) return null;
    const name = String(s.attributes.friendly_name || id)
      .replace(/^thermia\s+itec\s+thermia\s+/i, "").replace(/^thermia\s+itec\s+/i, "");
    let val = s.state;
    if (id.startsWith("binary_sensor.")) val = s.state === "on" ? "på" : s.state === "off" ? "av" : s.state;
    else if (id.startsWith("weather.")) val = (WX[s.state] || s.state) + (s.attributes.temperature !== undefined ? " · " + s.attributes.temperature + " °C" : "");
    else if (!isNaN(parseFloat(val)) && s.attributes.unit_of_measurement) val = val + " " + s.attributes.unit_of_measurement;
    return { name, val };
  }

  // ---------- 3D ----------
  async _init3d() {
    const cfg = this._cfg || {};
    // try configured base first, then a local copy in /config/www/three, then the CDN
    const bases = [cfg.three_base, "/local/three", "https://cdn.jsdelivr.net/npm/three@0.128.0"]
      .filter(Boolean).map((b) => b.replace(/\/$/, ""))
      .filter((b, i, a) => a.indexOf(b) === i);
    let T, OrbitControls, EffectComposer = null, RenderPass = null, UnrealBloomPass = null, base = null;
    const errs = [];
    // the three.js addons import the bare name "three"; HA has no import map, so they are
    // fetched, their imports rewritten to absolute URLs, and loaded as blob modules
    const cache = (ThermiaFlowCard3D._mods = ThermiaFlowCard3D._mods || {});
    const re = /(\bfrom\s*|\bimport\s+)(['"])([^'"]+)\2/g;
    const loadMod = (url, threeUrl) => {
      if (cache[url]) return cache[url];
      cache[url] = (async () => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(res.status + " " + url);
        const src = await res.text();
        const map = {};
        for (const m of src.matchAll(re)) {
          const s = m[3];
          if (map[s]) continue;
          if (s === "three") map[s] = threeUrl;
          else if (/^(\.|\/|https?:)/.test(s)) {
            const abs = new URL(s, url).href;
            map[s] = abs === threeUrl ? abs : await loadMod(abs, threeUrl);
          } else map[s] = s;
        }
        const out = src.replace(re, (all, a, q, s) => a + q + map[s] + q);
        return URL.createObjectURL(new Blob([out], { type: "text/javascript" }));
      })();
      cache[url].catch(() => { delete cache[url]; });
      return cache[url];
    };
    const addon = async (b, path) => import(await loadMod(new URL(`${b}/examples/jsm/${path}`, location.href).href, new URL(`${b}/build/three.module.js`, location.href).href));
    let ab = null;
    for (const b of bases) {
      try {
        T = await import(new URL(`${b}/build/three.module.js`, location.href).href);
        ({ OrbitControls } = await addon(b, "controls/OrbitControls.js"));
        base = b; ab = b; break;
      } catch (e) { errs.push(b + ": " + (e && e.message ? e.message : e)); }
    }
    if (!base) {
      this.$("msg").innerHTML = "KUNDE INTE LADDA THREE.JS<br><span style='font-size:11px;letter-spacing:0;opacity:.8'>" +
        errs.map((x) => x.replace(/</g, "&lt;")).join("<br>") + "</span>";
      console.error("thermia-flow-card-3d", errs);
      return;
    }
    console.info("thermia-flow-card-3d: three.js from " + base);
    if (cfg.bloom !== false) {
      try {
        ({ EffectComposer } = await addon(base, "postprocessing/EffectComposer.js"));
        ({ RenderPass } = await addon(base, "postprocessing/RenderPass.js"));
        ({ UnrealBloomPass } = await addon(base, "postprocessing/UnrealBloomPass.js"));
      } catch (e) { EffectComposer = null; }
    }
    this._T = T;
    const W = this._W, H = this._H;
    const R = new T.WebGLRenderer({ antialias: true, alpha: true });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, Number(cfg.pixel_ratio) || 2));
    R.setSize(W, H, false);
    R.setClearColor(0x000000, 0);
    this.stage.prepend(R.domElement);
    this.$("msg").style.display = "none";

    const scene = new T.Scene();
    scene.fog = new T.Fog(0x05080f, 22, 42);
    const cam = new T.PerspectiveCamera(28, W / H, 0.1, 120);
    const ctl = new OrbitControls(cam, R.domElement);
    ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.dampingFactor = 0.06;
    ctl.minPolarAngle = 0.35; ctl.maxPolarAngle = 1.45;

    const hemi = new T.HemisphereLight(0xbfd4ff, 0x0a0f1e, 0.7); scene.add(hemi);
    const dl = new T.DirectionalLight(0xffffff, 0.75); dl.position.set(-3, 8, 6); scene.add(dl);
    const warm = new T.PointLight(0xff8a3d, 0, 6); warm.position.set(3.95, 1.3, -0.2); scene.add(warm);
    const cool = new T.PointLight(0x3df2ff, 0, 6); cool.position.set(-4, 1.2, 1.6); scene.add(cool);
    const yel = new T.PointLight(0xffe14d, 0, 4); yel.position.set(2.5, 1.2, 1); scene.add(yel);
    const root = new T.Group(); scene.add(root);
    const pick = [];

    const std = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, metalness: 0.35, roughness: 0.4 }, o));
    const add = (geo, m, x, y, z, par = root, k = null) => {
      const o = new T.Mesh(geo, m); o.position.set(x, y, z); par.add(o);
      if (k) { o.userData.k = k; pick.push(o); }
      return o;
    };
    const glowTex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const x = c.getContext("2d"); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
    })();
    const rbox = (w, h, d, r) => {
      const b = r * 0.6, ww = w - 2 * b, hh = h - 2 * b, rr = r - b, s = new T.Shape();
      s.moveTo(-ww / 2 + rr, -hh / 2); s.lineTo(ww / 2 - rr, -hh / 2); s.quadraticCurveTo(ww / 2, -hh / 2, ww / 2, -hh / 2 + rr);
      s.lineTo(ww / 2, hh / 2 - rr); s.quadraticCurveTo(ww / 2, hh / 2, ww / 2 - rr, hh / 2);
      s.lineTo(-ww / 2 + rr, hh / 2); s.quadraticCurveTo(-ww / 2, hh / 2, -ww / 2, hh / 2 - rr);
      s.lineTo(-ww / 2, -hh / 2 + rr); s.quadraticCurveTo(-ww / 2, -hh / 2, -ww / 2 + rr, -hh / 2);
      const geo = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 10 });
      geo.translate(0, 0, -(d - 2 * b) / 2); return geo;
    };

    // floor
    const floorM = new T.MeshBasicMaterial({ map: glowTex, color: 0x1b3a7a, transparent: true, opacity: 0.55, depthWrite: false });
    const floor = new T.Mesh(new T.PlaneGeometry(18, 10), floorM);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0.1, 0.002, 0); root.add(floor);
    // soft contact shadows under the outdoor unit and the indoor cabinet
    const shadow = (x, y, z, w, d, o) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: o, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; root.add(m);
    };
    shadow(-4, 0.006, 0.05, 3.4, 2.2, 0.75);
    shadow(0, 0.086, 0.05, 2.4, 1.9, 0.6);
    // frost patch on the ground around the outdoor unit
    const frostGM = new T.MeshBasicMaterial({ map: glowTex, color: 0xdff1ff, transparent: true, opacity: 0, depthWrite: false });
    const frostG = new T.Mesh(new T.PlaneGeometry(7, 5), frostGM);
    frostG.rotation.x = -Math.PI / 2; frostG.position.set(-4.2, 0.004, 0.3); root.add(frostG);
    const grid = new T.GridHelper(18, 36, 0x1b2a4d, 0x12203f); grid.material.transparent = true; grid.material.opacity = 0.35; root.add(grid);

    // ---- outdoor unit
    add(rbox(2, 1.6, 1, 0.22), std(0x7d879c, { roughness: 0.55 }), -4, 1.0, 0, root, "outdoor");
    [-4.7, -3.3].forEach((x) => add(new T.BoxGeometry(0.16, 0.2, 0.9), std(0x3a4256), x, 0.1, 0));
    const fan = new T.Group(); fan.position.set(-4, 1.0, 0.53); root.add(fan);
    add(new T.TorusGeometry(0.58, 0.05, 12, 48), std(0x2a4380), -4, 1.0, 0.53);
    add(new T.CircleGeometry(0.56, 40), std(0x0b1222, { roughness: 0.9 }), -4, 1.0, 0.5);
    const bladeM = std(0x3df2ff, { emissive: 0x3df2ff, emissiveIntensity: 0.7 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const bl = add(new T.SphereGeometry(1, 16, 10), bladeM, Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0, fan, "rpm");
      bl.scale.set(0.13, 0.27, 0.02); bl.rotation.z = -a - 0.35;
    }
    add(new T.SphereGeometry(0.07, 16, 10), std(0xd7e6ff), 0, 0, 0.01, fan);
    const frostM = std(0xffffff, { transparent: true, opacity: 0, emissive: 0x8fd8ff, emissiveIntensity: 0.45, roughness: 0.95, metalness: 0, depthWrite: false });
    add(rbox(2.08, 1.68, 1.08, 0.25), frostM, -4, 1.0, 0);
    const waterOutline = new T.Shape();
    const edge = [[0.92, 0], [1.01, 0.29], [0.66, 0.65], [0.14, 0.78],
      [-0.38, 0.64], [-1.03, 0.51], [-1.13, 0.13], [-0.85, -0.29],
      [-0.44, -0.35], [0.03, -0.47], [0.51, -0.36]];
    const [lastX, lastY] = edge[edge.length - 1];
    waterOutline.moveTo((lastX + edge[0][0]) / 2, (lastY + edge[0][1]) / 2);
    edge.forEach(([x, y], i) => {
      const [nextX, nextY] = edge[(i + 1) % edge.length];
      waterOutline.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    });
    waterOutline.closePath();
    const water = add(new T.ShapeGeometry(waterOutline), std(0x3e91be, {
      emissive: 0x31758f, emissiveIntensity: 0.35, metalness: 0.25,
      roughness: 0.19, transparent: true, opacity: 0, depthWrite: false,
    }), -4, 0.011, 0.42);
    water.rotation.x = -Math.PI / 2;
    water.renderOrder = 2;
    water.visible = false;

    const icicles = new T.Group();
    const iceMaterial = std(0xa6e1f7, { roughness: 0.24, transparent: true, opacity: 0, depthWrite: false });
    icicles.visible = false;
    root.add(icicles);
    [[-4.77, 0.11, 0.48], [-4.56, 0.17, 0.49], [-4.29, 0.10, 0.46],
      [-3.91, 0.16, 0.5], [-3.54, 0.09, 0.49]].forEach(([x, length, z]) => {
      const tip = add(new T.ConeGeometry(0.037, length, 7), iceMaterial, x, 0.23 - length / 2, z, icicles);
      tip.rotation.z = Math.PI;
    });

    const dropGeometry = new T.SphereGeometry(0.024, 8, 6);
    const dropMaterial = new T.MeshBasicMaterial({ color: 0xa2deff });
    const rippleGeometry = new T.RingGeometry(0.07, 0.09, 24);
    const drops = [[-4.72, 0.39], [-4.49, 0.47], [-4.27, 0.38],
      [-4.02, 0.46], [-3.8, 0.34], [-3.55, 0.46], [-3.35, 0.39]].map(([x, z], i) => {
      const drop = add(dropGeometry, dropMaterial, x, 0.23, z);
      const ripple = add(rippleGeometry, new T.MeshBasicMaterial({
        color: 0x9edbff, transparent: true, opacity: 0, depthWrite: false,
      }), x, 0.016, z);
      ripple.rotation.x = -Math.PI / 2;
      ripple.renderOrder = 3;
      drop.visible = ripple.visible = false;
      return { drop, ripple, period: 0.73 + i * 0.061, offset: i * 0.137 };
    });
    const meltwater = { water, icicles, iceMaterial, drops, level: 0, iceOpacity: 0, time: 0 };

    // wall

    // Outdoor compressor, shown through an illustrative cutaway beside the fan.
    const compressorCutaway = new T.Group();
    compressorCutaway.position.set(-3.29, 0.62, 0.53);
    root.add(compressorCutaway);
    add(rbox(0.39, 0.64, 0.08, 0.07), std(0x17253b, { roughness: 0.6 }), 0, 0, 0, compressorCutaway, "hz");
    const cmp = new T.Group();
    cmp.position.z = 0.075;
    cmp.scale.setScalar(0.42);
    compressorCutaway.add(cmp);
    const cmpM = std(0xba7517, { emissive: 0xff8a3d, emissiveIntensity: 0, metalness: 0.6, roughness: 0.3 });
    add(new T.CylinderGeometry(0.27, 0.27, 0.55, 24), cmpM, 0, 0, 0, cmp, "hz");
    add(new T.SphereGeometry(0.27, 24, 12), cmpM, 0, 0.275, 0, cmp, "hz");
    add(new T.SphereGeometry(0.27, 24, 12), cmpM, 0, -0.275, 0, cmp, "hz");
    const pulseM = new T.MeshBasicMaterial({ color: 0x3df2ff, transparent: true, opacity: 0 });
    const pulse = add(new T.TorusGeometry(0.12, 0.007, 6, 40), pulseM, 0, 0, 0.075, compressorCutaway);
    pulse.rotation.x = Math.PI / 2;

    // Indoor cabinet with distinct water tanks.
    const TX = 0, TB = 1.15, TH = 1.55, TR = 0.5;
    add(new T.PlaneGeometry(1.35, 2.85), std(0x2a3550, { emissive: 0x4d6190, emissiveIntensity: 0.12 }), 0, 1.5, -0.51);
    const bufferMaterial = std(0x427291, { metalness: 0.5, roughness: 0.32 });
    add(new T.CylinderGeometry(0.31, 0.31, 0.45, 28), bufferMaterial, -0.20, 0.48, 0, root, "tank");
    for (const y of [0.255, 0.705]) {
      const dome = add(new T.SphereGeometry(0.31, 28, 12), bufferMaterial, -0.20, y, 0, root, "tank");
      dome.scale.y = 0.28;
    }

    // Schematic mounting and branch for the 12 litre expansion vessel.
    const expansionX = -0.43, expansionZ = 0.38, expansionTop = 0.69;
    const vesselMaterial = std(0xab3440, { metalness: 0.4, roughness: 0.31 });
    add(new T.CylinderGeometry(0.17, 0.17, 0.30, 24), vesselMaterial, expansionX, 0.43, expansionZ);
    for (const y of [0.28, 0.58]) {
      const dome = add(new T.SphereGeometry(0.17, 24, 12), vesselMaterial, expansionX, y, expansionZ);
      dome.scale.y = 0.48;
    }
    add(new T.CylinderGeometry(0.035, 0.035, 0.09, 16), std(0xa6aeb8), expansionX, 0.655, expansionZ);

    // tank
    add(new T.CylinderGeometry(TR - 0.04, TR - 0.04, TH, 40, 1, true), std(0x14295e, { transparent: true, opacity: 0.6, depthWrite: false, side: T.BackSide }), TX, TB + TH / 2, 0);
    const liqGeo = new T.CylinderGeometry(TR - 0.05, TR - 0.05, 1, 40, 6);
    liqGeo.setAttribute("color", new T.BufferAttribute(new Float32Array(liqGeo.attributes.position.count * 3), 3));
    const liqM = std(0xffffff, { vertexColors: true, emissive: 0xff8a3d, emissiveIntensity: 0.3, metalness: 0, roughness: 0.3, transparent: true, opacity: 0.92 });
    const liq = add(liqGeo, liqM, TX, TB + 0.5, 0, root, "dhw_w");
    const surfM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
    const surf = add(new T.CircleGeometry(TR - 0.05, 40), surfM, TX, TB + 1, 0); surf.rotation.x = -Math.PI / 2;
    add(new T.CylinderGeometry(TR, TR, TH, 40, 1, true), std(0xaac8ff, { transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide, metalness: 0.1, roughness: 0.05 }), TX, TB + TH / 2, 0, root, "dhw_w");
    const capM = std(0x9aa6bd, { metalness: 0.7, roughness: 0.25 });
    const dome = add(new T.SphereGeometry(TR, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), capM, TX, TB + TH, 0, root, "dhw_top"); dome.scale.y = 0.4;
    const bot = add(new T.SphereGeometry(TR, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), capM, TX, TB, 0); bot.rotation.x = Math.PI; bot.scale.y = 0.4;
    const hel = []; for (let i = 0; i <= 80; i++) { const an = i / 80 * Math.PI * 7; hel.push(new T.Vector3(TX + Math.cos(an) * 0.32, TB + 0.08 + i / 80 * 0.5, Math.sin(an) * 0.32)); }
    const coilM = std(0x4d6190, { emissive: 0xffc21a, emissiveIntensity: 0 });
    root.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hel), 300, 0.03, 10, false), coilM));
    const rodM = std(0x4d5670, { emissive: 0xffe14d, emissiveIntensity: 0 });
    add(new T.CylinderGeometry(0.02, 0.02, 0.7, 12), rodM, TX + 0.12, TB + 0.45, 0.12);
    yel.position.set(TX, TB + 0.6, 0.9);

    // cabinet shell around everything
    add(rbox(1.5, 3.0, 1.1, 0.18), std(0xb8c6e6, { transparent: true, opacity: 0.18, emissive: 0x4d6190, emissiveIntensity: 0.08, roughness: 0.25, depthWrite: false }), 0, 1.5, 0, root, "power");
    const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.44, 2.94, 1.04)), new T.LineBasicMaterial({ color: 0x8fb0ff, transparent: true, opacity: 0.55 }));
    edges.position.set(0, 1.5, 0); root.add(edges);
    add(new T.BoxGeometry(1.4, 0.02, 1.0), std(0x8fb0ff, { transparent: true, opacity: 0.12, depthWrite: false }), 0, 0.98, 0);
    const inner = new T.PointLight(0xcfe0ff, 0.3, 2.5); inner.position.set(0, 1.9, 0.3); root.add(inner);
    const dispM = new T.MeshBasicMaterial({ color: 0x3df2ff, transparent: true, opacity: 0.55 });
    add(rbox(0.52, 0.3, 0.04, 0.05), std(0x1b2333, { metalness: 0.5 }), 0, 2.72, 0.56, root, "hz");
    add(new T.PlaneGeometry(0.42, 0.2), dispM, 0, 2.72, 0.585, root, "hz");

    // ---- circulation pumps (housing + spinning impeller)
    const mkPump = (x, y, z, k) => {
      const grp = new T.Group(); grp.position.set(x, y, z); root.add(grp);
      const hm = std(0x2a6f9a, { emissive: 0x3df2ff, emissiveIntensity: 0, metalness: 0.5, roughness: 0.3 });
      const hs = add(new T.CylinderGeometry(0.16, 0.16, 0.14, 28), hm, 0, 0, 0, grp, k); hs.rotation.x = Math.PI / 2;
      const mo = add(new T.CylinderGeometry(0.11, 0.11, 0.22, 24), std(0x3a4256, { metalness: 0.6 }), 0, 0, -0.17, grp, k); mo.rotation.x = Math.PI / 2;
      add(new T.TorusGeometry(0.16, 0.018, 8, 32), std(0x8fb0ff, { metalness: 0.7 }), 0, 0, 0.07, grp);
      const imp = new T.Group(); imp.position.z = 0.075; grp.add(imp);
      const im = std(0xd7e6ff, { emissive: 0x3df2ff, emissiveIntensity: 0.3 });
      for (let i = 0; i < 5; i++) { const bl = add(new T.BoxGeometry(0.025, 0.11, 0.01), im, 0, 0, 0, imp); bl.rotation.z = i * Math.PI * 2 / 5; bl.translateY(0.055); }
      return { imp, hm, w: 0 };
    };
    const condenserPumpPosition = [0.42, 0.34, 0.24];
    const heatingPumpPosition = [0.42, 0.76, 0.24];
    const pumpC = mkPump(...condenserPumpPosition, "pump_cond");
    const pumpH = mkPump(...heatingPumpPosition, "pump_heat");

    // ---- house (cut-away): indoor unit, tank and radiator are inside, outdoor unit outside
    const x0 = -1.6, x1 = 5.25, z0 = -1.6, z1 = 1.6, HH = 3.1, HR = 4.3, HX = (x0 + x1) / 2, HW = x1 - x0, HD = z1 - z0;
    add(rbox(HW + 0.1, 0.08, HD + 0.1, 0.04), std(0x16213d, { roughness: 0.85 }), HX, 0.04, 0);
    const wallM = std(0x8fb0ff, { transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide, roughness: 0.1, emissive: 0xff8a3d, emissiveIntensity: 0 });
    add(new T.BoxGeometry(HW, HH, 0.03), wallM, HX, HH / 2, z0, root, "room");
    const gab = new T.Shape(); gab.moveTo(z0, 0); gab.lineTo(z1, 0); gab.lineTo(z1, HH); gab.lineTo(0, HR); gab.lineTo(z0, HH); gab.lineTo(z0, 0);
    for (const gx of [x0, x1]) { const m = add(new T.ShapeGeometry(gab), wallM, gx, 0, 0, root, "room"); m.rotation.y = -Math.PI / 2; }
    const roofM = std(0x2a3550, { transparent: true, opacity: 0.45, depthWrite: false, metalness: 0.3, roughness: 0.5, emissive: 0xff8a3d, emissiveIntensity: 0, side: T.DoubleSide });
    const rl = Math.hypot(HD / 2, HR - HH) + 0.25;
    const roof = add(new T.BoxGeometry(HW + 0.3, 0.05, rl), roofM, HX, (HH + HR) / 2 + 0.03, z0 / 2 - 0.05, root, "room");
    roof.rotation.x = -Math.atan2(HR - HH, HD / 2);
    const winM = new T.MeshBasicMaterial({ color: 0x14295e, transparent: true, opacity: 0.85 });
    add(new T.PlaneGeometry(0.8, 0.55), winM, 3.95, 2.4, z0 + 0.03);
    const hp = [], seg = (a, b) => hp.push(...a, ...b);
    for (const z of [z0, z1]) { seg([x0, 0.08, z], [x1, 0.08, z]); seg([x0, HH, z], [x1, HH, z]); }
    for (const x of [x0, x1]) { for (const z of [z0, z1]) seg([x, 0.08, z], [x, HH, z]); seg([x, HH, z0], [x, HR, 0]); seg([x, HH, z1], [x, HR, 0]); seg([x, 0.08, z0], [x, 0.08, z1]); }
    seg([x0, HR, 0], [x1, HR, 0]);
    for (const [a, b, c, d] of [[3.55, 4.35, 2.125, 2.675]]) { seg([a, c, z0 + 0.04], [b, c, z0 + 0.04]); seg([a, d, z0 + 0.04], [b, d, z0 + 0.04]); seg([a, c, z0 + 0.04], [a, d, z0 + 0.04]); seg([b, c, z0 + 0.04], [b, d, z0 + 0.04]); seg([3.95, c, z0 + 0.04], [3.95, d, z0 + 0.04]); }
    const houseGeo = new T.BufferGeometry(); houseGeo.setAttribute("position", new T.Float32BufferAttribute(hp, 3));
    const houseM = new T.LineBasicMaterial({ color: 0x4d6190, transparent: true, opacity: 0.5 });
    root.add(new T.LineSegments(houseGeo, houseM));
    const radM = std(0x8f97a8, { emissive: 0xff8a3d, emissiveIntensity: 0, metalness: 0.45, roughness: 0.35 });
    const radiatorSections = new T.CylinderGeometry(0.053, 0.053, 1.2, 20);
    const radiatorHeaders = new T.CylinderGeometry(0.062, 0.062, 0.76, 20);
    const radiatorPositions = [3.05, 4.6];
    const radiatorInlet = (x) => [x - 0.38, 1.7, -1.0];
    const radiatorOutlet = (x) => [x + 0.38, 0.5, -1.0];
    for (const x of radiatorPositions) {
      for (let i = -3; i <= 3; i++) add(radiatorSections, radM, x + i * 0.105, 1.1, -1.0, root, "el_fram");
      for (const y of [1.7, 0.5]) {
        const header = add(radiatorHeaders, radM, x, y, -1.0, root, "el_fram");
        header.rotation.z = Math.PI / 2;
      }
    }

    // ---- pipes with flowing particles
    const pointsSys = (n, color, size) => {
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
      const m = new T.PointsMaterial({ size, map: glowTex, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 });
      const p = new T.Points(geo, m); p.frustumCulled = false; root.add(p); return p;
    };
    const rpath = (pts, r) => {
      const v = pts.map((p) => new T.Vector3(...p)), path = new T.CurvePath(); let cur = v[0].clone();
      for (let i = 1; i < v.length - 1; i++) {
        const a = v[i - 1], b = v[i], c = v[i + 1];
        const d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize();
        const rr = Math.min(r, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
        const p1 = b.clone().sub(d1.multiplyScalar(rr)), p2 = b.clone().add(d2.multiplyScalar(rr));
        path.add(new T.LineCurve3(cur, p1)); path.add(new T.QuadraticBezierCurve3(p1, b, p2)); cur = p2;
      }
      path.add(new T.LineCurve3(cur, v[v.length - 1])); return path;
    };
    const HOT = 0xff5a1f, COLD = 0x2f8cff;
    const pipe = (pts, col, k) => {
      const path = rpath(pts, 0.28), len = path.getLength();
      const tubeM = std(col, { transparent: true, opacity: 0.45, emissive: col, emissiveIntensity: 0.15, roughness: 0.15, depthWrite: false });
      add(new T.TubeGeometry(path, Math.ceil(len * 50), 0.075, 12, false), tubeM, 0, 0, 0, root, k);
      const S = []; for (let i = 0; i < 400; i++) S.push(path.getPointAt(i / 399));
      const n = Math.ceil(len * 7);
      return { S, n, len, tubeM, p: pointsSys(n, col, 0.26), ph: Math.random(), act: 0 };
    };
    const expansionBranch = rpath([
      [0.55, 0.76, 0.24], [0.55, 0.86, 0.24],
      [expansionX, 0.86, 0.24], [expansionX, 0.86, expansionZ], [expansionX, expansionTop, expansionZ],
    ], 0.1);
    add(new T.TubeGeometry(expansionBranch, 32, 0.029, 8, false), std(0x48739e), 0, 0, 0);
    const ref = [
      pipe([[-3, 1.0, 0], [-0.75, 1.0, 0]], HOT, "hp"),
      pipe([
        condenserPumpPosition, [0.42, 0.34, -0.26], [-0.58, 0.34, -0.26],
        [-0.75, 0.55, 0], [-3, 0.55, 0],
      ], COLD, "hp"),
    ];
    const [inlet1, inlet2] = radiatorPositions.map(radiatorInlet);
    const [outlet1, outlet2] = radiatorPositions.map(radiatorOutlet);
    const supplyFirstTee = [inlet1[0], 1.94, -1.0];
    const supplyLastTee = [inlet2[0], 1.94, -1.0];
    const returnFirstTee = [outlet1[0], 0.26, -1.0];
    const returnLastTee = [outlet2[0], 0.26, -1.0];
    const heat = [
      pipe([
        [0.5, 0.95, -0.35], [1.1, 0.95, -0.35], [1.1, 0.95, -1.0],
        [1.1, 1.94, -1.0], supplyFirstTee, supplyLastTee,
      ], HOT, "supply"),
      pipe([supplyFirstTee, inlet1], HOT, "supply"),
      pipe([supplyLastTee, inlet2], HOT, "supply"),
      pipe([
        returnLastTee, returnFirstTee, [2.4, 0.26, -1.0], [2.2, 0.5, -1.05],
        [1.25, 0.5, -1.05], [1.25, 0.5, -0.35], [0.82, 0.5, -0.35],
        [0.62, 0.76, 0.24], [0.55, 0.76, 0.24], heatingPumpPosition,
      ], COLD, "return"),
      pipe([outlet1, returnFirstTee], COLD, "return"),
      pipe([outlet2, returnLastTee], COLD, "return"),
    ];
    const dhw = [pipe([[0.15, 0.62, 0.36], [0.15, 1.0, 0.36], [0.2, 1.2, 0.3]], HOT, "dhw_top"), pipe([[-0.2, 1.2, 0.3], [-0.15, 1.0, 0.36], [-0.15, 0.75, 0.36]], COLD, "dhw_top")];

    // ---- particle emitters
    const rnd = (a, b) => a + Math.random() * (b - a);
    const emitter = (n, color, size, reset, vel) => {
      const p = pointsSys(n, color, size), L = new Float32Array(n), a = p.geometry.attributes.position.array;
      for (let i = 0; i < n; i++) { const r = reset(); a.set(r.slice(0, 3), i * 3); L[i] = Math.random() * r[3]; }
      return {
        step(dt, act, t) {
          for (let i = 0; i < n; i++) {
            L[i] -= dt;
            if (L[i] <= 0) { const r = reset(); a.set(r.slice(0, 3), i * 3); L[i] = r[3]; }
            else { a[i * 3] += vel[0] * dt + Math.sin(t * 2 + i) * 0.002; a[i * 3 + 1] += vel[1] * dt; a[i * 3 + 2] += vel[2] * dt; }
          }
          p.geometry.attributes.position.needsUpdate = true;
          p.material.opacity += (act - p.material.opacity) * Math.min(1, dt * 2);
        },
      };
    };
    const air = emitter(50, 0x3df2ff, 0.12, () => { const a = rnd(0, 6.28), r = rnd(0, 0.5); return [-4 + Math.cos(a) * r, 1.0 + Math.sin(a) * r, 0.6, rnd(0.8, 1.4)]; }, [0, 0, 1.6]);
    const snow = emitter(70, 0xe6f6ff, 0.14, () => [rnd(-5.3, -2.7), rnd(2.0, 3.0), rnd(-0.7, 1), rnd(2, 3.5)], [0, -0.7, 0]);
    const bub = emitter(30, 0xffe3c4, 0.1, () => [rnd(-0.3, 0.3), 1.2, rnd(-0.3, 0.3), rnd(0.8, 1.9)], [0, 0.75, 0]);
    const shim = emitter(40, 0xff8a3d, 0.22, () => {
      const x = radiatorPositions[Math.floor(Math.random() * radiatorPositions.length)];
      return [rnd(x - 0.38, x + 0.38), 1.75, rnd(-1.2, -0.8), rnd(1, 1.6)];
    }, [0, 0.55, 0]);

    // ---- night sky: stars and moon behind the scene (outside the fog)
    const starGrp = [];
    for (let k = 0; k < 2; k++) {
      const n = 110, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const side = Math.random();
        if (side < 0.7) pos.set([rnd(-26, 26), rnd(0.6, 11), rnd(-24, -11)], i * 3);
        else pos.set([(Math.random() < 0.5 ? -1 : 1) * rnd(13, 24), rnd(1.5, 11), rnd(-10, 6)], i * 3);
      }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
      const m = new T.PointsMaterial({ size: k ? 0.32 : 0.2, map: glowTex, color: k ? 0xcfe2ff : 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const p = new T.Points(geo, m); p.frustumCulled = false; scene.add(p); starGrp.push(m);
    }
    const moonM = new T.SpriteMaterial({ map: glowTex, color: 0xdfe9ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    const moon = new T.Sprite(moonM); moon.scale.set(3.2, 3.2, 1); moon.position.set(-17, 4.2, -18); scene.add(moon);
    const moonCoreM = new T.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const moonCore = new T.Sprite(moonCoreM); moonCore.scale.set(0.9, 0.9, 1); moonCore.position.copy(moon.position); scene.add(moonCore);

    // ---- weather: snowfall and rain outside the house
    const outside = () => {
      const r = Math.random();
      if (r < 0.55) return [rnd(-7.5, -1.9), rnd(-3.2, 3.2)];
      if (r < 0.8) return [rnd(-1.6, 5.3), rnd(1.9, 3.6)];
      if (r < 0.9) return [rnd(-1.6, 5.3), rnd(-3.6, -1.9)];
      return [rnd(5.5, 7.5), rnd(-3.2, 3.2)];
    };
    const snowfall = emitter(170, 0xf2f8ff, 0.11, () => { const [x, z] = outside(), y = rnd(3, 5.5); return [x, y, z, y / 0.55]; }, [0.12, -0.55, 0]);
    const rainN = 140, rainPos = new Float32Array(rainN * 6), rainY = new Float32Array(rainN);
    const rainReset = (i, top) => {
      const [x, z] = outside(); rainY[i] = top ? rnd(3.5, 5.5) : rnd(0, 5.5);
      rainPos.set([x, rainY[i], z, x - 0.04, rainY[i] - 0.3, z], i * 6);
    };
    for (let i = 0; i < rainN; i++) rainReset(i, false);
    const rainGeo = new T.BufferGeometry(); rainGeo.setAttribute("position", new T.BufferAttribute(rainPos, 3));
    const rainM = new T.LineBasicMaterial({ color: 0x8fb8ff, transparent: true, opacity: 0, depthWrite: false });
    const rain = new T.LineSegments(rainGeo, rainM); rain.frustumCulled = false; root.add(rain);

    // ---- hover glow
    const hoverM = new T.SpriteMaterial({ map: glowTex, color: 0x7fdcff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending });
    const hover = new T.Sprite(hoverM); hover.renderOrder = 10; scene.add(hover);

    // ---- bloom
    let composer = null;
    if (EffectComposer && RenderPass && UnrealBloomPass) {
      composer = new EffectComposer(R);
      composer.addPass(new RenderPass(scene, cam));
      composer.addPass(new UnrealBloomPass(new T.Vector2(W, H), 0.55, 0.4, 0.55));
      composer.setSize(W, H);
    }

    // ---- labels anchored in 3D
    const L = (id, x, y, z) => ({ el: this.$(id), v: new T.Vector3(x, y, z) });
    const labels = [L("L_out", -4, 2.1, 0), L("L_cmp", -2.55, 2.9, 0), L("L_house", 3.95, 2.35, -0.4), L("L_tank", 1.7, 2.6, 0.5), L("L_def", -1.85, 1.2, 0)];

    this._g = {
      R, scene, cam, ctl, root, composer, pick, labels, fan, bladeM, frostM, meltwater, cmp, cmpM, pulse, pulseM,
      liq, liqGeo, liqM, surf, surfM, coilM, rodM, radM, houseM, wallM, roofM, warm, cool, yel, dispM,
      ref, heat, dhw, air, snow, bub, shim, pumpC, pumpH, TB, TH,
      hemi, floorM, frostGM, winM, starGrp, moonM, moonCoreM, snowfall, rain, rainM, rainPos, rainY, rainReset, rainN, hover, hoverM,
      hoverObj: null, fly: null,
      cFloor: new T.Color(0x1b3a7a), cFloorFrost: new T.Color(0x6f9fd8), cWin: new T.Color(0x14295e), cWinLit: new T.Color(0x8a5420),
      cCyan: new T.Color(COLD), cDefr: new T.Color(0x8fd8ff), cHouse: new T.Color(0x4d6190), cHot: new T.Color(HOT),
      tmpV: new T.Vector3(), tmpV2: new T.Vector3(), ray: new T.Raycaster(), ndc: new T.Vector2(), ringPh: 0,
    };
    this._C = { htr: 0, run: 0, heat: 0, dhw: 0, def: 0, nodef: 0, top: 0, hz: 0, lvl: 0, fanW: 0, night: 0, snowf: 0, rainf: 0, frost: 0, hov: 0 };
    this._t = 0;
    this._touch();
    ctl.enableZoom = cfg.zoom === true;
    ctl.minDistance = 4;
    ctl.addEventListener("start", () => {
      this._touch(); this._moved = true;
      if (this._g.fly) { this._g.fly = null; ctl.enabled = true; }
      this._root.querySelectorAll(".vbtn").forEach((b) => b.classList.remove("on"));
    });
    this._fitCamera();
    this._applyTank();
    this._setupPicking();
    this.stage.classList.add("ready");
    this._startLoop();
  }

  _applyTank() {
    const g = this._g, s = this._s;
    if (!g || !s) return;
    const T = this._T;
    const vivid = (a) => { const c0 = new T.Color(a[0] / 255, a[1] / 255, a[2] / 255), h = {}; c0.getHSL(h); return c0.setHSL(h.h, 0.95, 0.55); };
    const top = vivid(s.topC), bot = vivid(s.botC);
    const pos = g.liqGeo.attributes.position, col = g.liqGeo.attributes.color, c = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      c.copy(bot).lerp(top, Math.min(1, Math.max(0, pos.getY(i) + 0.5)));
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
    g.liqM.emissive.copy(bot).lerp(top, 0.6);
    g.surfM.color.copy(top);
  }

  _setupPicking() {
    const g = this._g, el = this._g.R.domElement;
    let down = null, lastTap = 0;
    const tip = this.$("tip");
    el.style.cursor = "grab";
    el.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; this._touch(); });
    // hover (mouse only): picked in the next frame, tooltip follows the pointer
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || down) { if (down) this._hoverAt = null; return; }
      const r = el.getBoundingClientRect();
      this._hoverAt = { nx: ((e.clientX - r.left) / r.width) * 2 - 1, ny: -((e.clientY - r.top) / r.height) * 2 + 1, x: e.clientX - r.left, y: e.clientY - r.top };
    });
    el.addEventListener("pointerleave", () => { this._hoverAt = null; g.hoverObj = null; tip.style.opacity = "0"; });
    el.addEventListener("pointerup", (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]); down = null;
      if (moved > 6) return;
      const now = Date.now();
      if (now - lastTap < 320) { this._flyTo("overview"); lastTap = 0; return; }
      lastTap = now;
      const r = el.getBoundingClientRect();
      g.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      g.ray.setFromCamera(g.ndc, g.cam);
      const hits = g.ray.intersectObjects(g.pick, false);
      if (!hits.length) return;
      const h = hits.find((x) => x.object.userData.k !== "power") || hits[0];
      const key = h.object.userData.k;
      setTimeout(() => { if (Date.now() - lastTap >= 300 && lastTap === now) this._moreInfo(key); }, 330);
    });
  }

  _startLoop() {
    if (this._raf || !this._g) return;
    this._last = performance.now();
    const loop = (now) => {
      if (!this._alive) { this._raf = null; return; }
      this._raf = requestAnimationFrame(loop);
      this._frame(now);
    };
    this._raf = requestAnimationFrame(loop);
  }

  // raycast the hover point once per frame and place the tooltip
  _hoverPick() {
    const g = this._g, tip = this.$("tip");
    const h = this._hoverAt;
    if (!h || g.fly) { g.hoverObj = null; tip.style.opacity = "0"; g.R.domElement.style.cursor = "grab"; return; }
    g.ndc.set(h.nx, h.ny);
    g.ray.setFromCamera(g.ndc, g.cam);
    const hits = g.ray.intersectObjects(g.pick, false);
    const hit = hits.find((x) => x.object.userData.k !== "power") || hits[0];
    const info = hit ? this._describe(hit.object.userData.k) : null;
    if (!hit || !info) { g.hoverObj = null; tip.style.opacity = "0"; g.R.domElement.style.cursor = "grab"; return; }
    g.hoverObj = hit.object.userData.k === "power" ? null : hit.object;
    g.R.domElement.style.cursor = "pointer";
    const html = "<b>" + info.val.replace(/</g, "&lt;") + "</b> " + info.name.replace(/</g, "&lt;") + "<i>KLICKA FÖR DETALJER</i>";
    if (tip.innerHTML !== html) tip.innerHTML = html;
    const x = Math.min(h.x + 14, this._W - tip.offsetWidth - 6), y = Math.max(6, h.y - tip.offsetHeight - 10);
    tip.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
    tip.style.opacity = "1";
  }

  _stepPipe(o, target, dir, dt, spd, speedFactor = 1) {
    o.act += (target - o.act) * Math.min(1, dt * 2.5);
    o.ph += dir * dt * (1.6 / spd) * o.act * speedFactor / o.len;
    const a = o.p.geometry.attributes.position.array;
    for (let i = 0; i < o.n; i++) {
      const u = (((i / o.n + o.ph) % 1) + 1) % 1;
      const s = o.S[Math.floor(u * 399)];
      a[i * 3] = s.x; a[i * 3 + 1] = s.y; a[i * 3 + 2] = s.z;
    }
    o.p.geometry.attributes.position.needsUpdate = true;
    o.p.material.opacity = 0.08 + 0.92 * o.act;
    o.tubeM.emissiveIntensity = 0.12 + 0.5 * o.act;
  }

  _frame(now) {
    const g = this._g, s = this._s || {}, C = this._C;
    const dt = Math.max(0, Math.min(0.05, (now - this._last) / 1000)); this._last = now;
    if (!this._vis || document.hidden) return;
    this._t += dt; const t = this._t;
    const k = (key, target, sp = 2) => { C[key] += (target - C[key]) * Math.min(1, dt * sp); };
    k("run", s.running ? 1 : 0); k("heat", s.heatOn ? 1 : 0); k("dhw", s.dhwOn ? 1 : 0);
    k("def", s.defrost ? 1 : 0, 1.2); k("nodef", s.defrostBld ? 1 : 0, 1.2); k("top", s.topup ? 1 : 0); k("htr", (s.heaters || 0) / 3);
    k("hz", s.hz || 0, 1.5); k("lvl", s.lvl == null ? 0 : s.lvl, 1.5);
    const spd = Math.max(0.7, 3.4 - C.hz * 0.075);

    g.ref.forEach((o) => this._stepPipe(o, s.condenserCirculation ? 1 : 0, s.defrost ? -1 : 1, dt, 2, s.condenserCirculation ? s.pc / 100 : 0));
    const rc = g.ref[1];
    rc.p.material.color.copy(g.cCyan).lerp(g.cDefr, C.def);
    rc.tubeM.color.copy(rc.p.material.color); rc.tubeM.emissive.copy(rc.p.material.color);
    g.heat.forEach((o) => this._stepPipe(o, s.houseCirculation ? 1 : 0, 1, dt, 2, s.houseCirculation ? s.ph / 100 : 0));
    g.dhw.forEach((o) => this._stepPipe(o, s.condenserCirculation && s.valve === "on" ? 1 : 0, 1, dt, 2, s.condenserCirculation && s.valve === "on" ? s.pc / 100 : 0));

    const fw = s.fanDur > 0 ? (2 * Math.PI) / s.fanDur : 0;
    C.fanW += (fw - C.fanW) * Math.min(1, dt * 1.2);
    g.fan.rotation.z -= dt * C.fanW;
    g.bladeM.emissiveIntensity = 0.12 + 0.6 * Math.min(1, C.fanW / 5);
    g.air.step(dt, 0.7 * Math.min(1, C.fanW / 5), t);
    g.snow.step(dt, C.def * 0.9, t);
    stepMeltwater(g.meltwater, s.defrost === true, s.belowFreezing === true, dt);
    g.bub.step(dt, C.dhw * 0.8, t);
    g.shim.step(dt, C.heat * 0.5, t);

    g.frostM.opacity = C.def * 0.55;
    g.cool.intensity = C.def * 1.2 + C.run * 0.25;

    g.cmp.position.x = Math.sin(t * 90) * 0.01 * C.run;
    g.cmpM.emissiveIntensity = C.run * (0.1 + (C.hz / 90) * 0.7) * (0.85 + 0.15 * Math.sin(t * 6));
    const rf = s.ringDur > 0 ? 1 / s.ringDur : 0;
    g.ringPh = (g.ringPh + dt * rf * 1.5) % 1;
    g.pulse.scale.setScalar(1 + g.ringPh * 0.9);
    g.pulseM.opacity = C.run * (1 - g.ringPh) * 0.7;
    g.dispM.opacity = 0.35 + 0.3 * C.run;

    g.radM.emissiveIntensity = C.heat * (0.12 + 0.05 * Math.sin(t * 1.6));
    g.houseM.color.copy(g.cHouse).lerp(g.cHot, C.heat);
    g.houseM.opacity = (0.35 + 0.4 * C.heat) * (1 - 0.5 * C.nodef);
    g.warm.intensity = C.heat * 0.6 + C.dhw * 0.4;
    g.wallM.emissiveIntensity = C.heat * 0.18; g.roofM.emissiveIntensity = C.heat * 0.12;

    g.coilM.emissiveIntensity = C.dhw * (0.75 + 0.25 * Math.sin(t * 4));
    g.rodM.emissiveIntensity = Math.max(C.top, C.htr) * (0.8 + 0.6 * Math.sin(t * 5.7));
    g.yel.intensity = Math.max(C.top, C.htr) * 1.2;
    const h = Math.max(0.001, C.lvl * g.TH);
    g.liq.scale.y = h; g.liq.position.y = g.TB + h / 2;
    g.surf.position.y = g.TB + h + 0.002; g.surf.visible = C.lvl > 0.01;
    g.surf.rotation.set(-Math.PI / 2 + Math.sin(t * 1.3) * 0.03, Math.cos(t * 1.1) * 0.03, 0);

    for (const [pm, pct] of [[g.pumpC, s.pc || 0], [g.pumpH, s.ph || 0]]) {
      pm.w += ((pct / 100) * 16 - pm.w) * Math.min(1, dt * 1.5);
      pm.imp.rotation.z -= dt * pm.w;
      pm.hm.emissiveIntensity = Math.min(1, pm.w / 16) * (0.35 + 0.1 * Math.sin(t * 5));
    }
    // night sky, lit window, softer light at night
    k("night", s.night ? 1 : 0, 0.6);
    g.starGrp.forEach((m, i) => { m.opacity = C.night * (0.55 + 0.35 * Math.sin(t * (0.7 + i * 0.5) + i * 2)); });
    g.moonM.opacity = C.night * 0.45; g.moonCoreM.opacity = C.night * 0.9;
    g.winM.color.copy(g.cWin).lerp(g.cWinLit, C.night * 0.7);
    g.hemi.intensity = 0.78 - 0.16 * C.night;

    // weather and frost
    k("snowf", s.precip === "snow" ? 1 : 0, 0.8); k("rainf", s.precip === "rain" ? 1 : 0, 0.8); k("frost", s.frost ? 1 : 0, 0.4);
    g.snowfall.step(dt, C.snowf * 0.95, t);
    if (C.rainf > 0.01) {
      const a = g.rainPos;
      for (let i = 0; i < g.rainN; i++) {
        g.rainY[i] -= dt * 9;
        if (g.rainY[i] < 0) g.rainReset(i, true);
        else { a[i * 6 + 1] = g.rainY[i]; a[i * 6 + 4] = g.rainY[i] - 0.3; a[i * 6 + 3] = a[i * 6] - 0.04; }
      }
      g.rain.geometry.attributes.position.needsUpdate = true;
    }
    g.rainM.opacity = C.rainf * 0.5;
    g.rain.visible = C.rainf > 0.01;
    g.floorM.color.copy(g.cFloor).lerp(g.cFloorFrost, C.frost * 0.6);
    g.frostGM.opacity = C.frost * 0.22;

    // camera glide between views, and the slow return to the overview when idle
    if (g.fly) {
      const f = g.fly;
      f.t = Math.min(1, f.t + dt / f.dur);
      const e = f.t < 0.5 ? 4 * f.t * f.t * f.t : 1 - Math.pow(-2 * f.t + 2, 3) / 2;
      g.cam.position.copy(f.p0).lerp(f.p1, e);
      g.ctl.target.copy(f.q0).lerp(f.q1, e);
      if (f.t >= 1) { g.fly = null; g.ctl.enabled = true; }
    }
    const idle = this._cfg.auto_reset === undefined ? 120 : Number(this._cfg.auto_reset) || 0;
    if (idle > 0 && this._moved && !g.fly && Date.now() - (this._lastTouch || 0) > idle * 1000) this._flyTo("overview");

    if (this._cfg.sway !== false) { g.root.rotation.y = Math.sin(t * 0.18) * 0.1; g.root.position.y = Math.sin(t * 0.5) * 0.03; }
    g.ctl.update();
    g.root.updateMatrixWorld();

    // hover glow follows the hovered part
    this._hoverPick();
    k("hov", g.hoverObj ? 1 : 0, 8);
    if (g.hoverObj) {
      const o = g.hoverObj;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const bs = o.geometry.boundingSphere;
      g.hover.position.copy(bs.center).applyMatrix4(o.matrixWorld);
      const sc = o.getWorldScale(g.tmpV2);
      const r = Math.min(2.2, Math.max(0.35, bs.radius * Math.max(sc.x, sc.y, sc.z) * 2.4));
      g.hover.scale.set(r, r, 1);
    }
    g.hoverM.opacity = C.hov * (0.32 + 0.08 * Math.sin(t * 6));
    this._placeLabels();
    if (g.composer) g.composer.render(); else g.R.render(g.scene, g.cam);
  }

  _placeLabels() {
    const g = this._g, W = this._W, H = this._H, v = g.tmpV;
    for (const l of g.labels) {
      v.copy(l.v).applyMatrix4(g.root.matrixWorld).project(g.cam);
      if (v.z > 1) { l.el.style.opacity = "0"; continue; }
      const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H;
      l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
}

if (!customElements.get("thermia-flow-card-3d")) customElements.define("thermia-flow-card-3d", ThermiaFlowCard3D);
window.customCards = window.customCards || [];
window.customCards.push({ type: "thermia-flow-card-3d", name: "Thermia flow 3D", description: "Animated read-only 3D flow view for the Thermia iTec gateway." });
console.info(`%c THERMIA-FLOW-CARD-3D %c v${VERSION} `, "background:#ff8a3d;color:#070b14;font-weight:700", "background:#101a33;color:#d7e6ff");
