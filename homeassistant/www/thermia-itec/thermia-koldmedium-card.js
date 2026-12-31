/*
 * thermia-koldmedium-card.js — Köldmediekretsen
 * Read-only schematic of the Thermia iTec refrigerant circuit (page 0820), plus a small ice trend.
 * Reads sensors only; writes nothing.
 * Install: copy to /config/www/thermia-itec/thermia-koldmedium-card.js, add Resource
 *          /local/thermia-itec/thermia-koldmedium-card.js (JavaScript module),
 *          card:  type: custom:thermia-koldmedium-card
 * Optional config: prefix (default "thermia_itec"; entity ids are built as {prefix}_thermia_...),
 *                  title, hours (trend, default 24), trend: false, width, max_height,
 *                  entities: { key: entity_id }
 * The ice sensor "ice" is a Home Assistant template sensor, see the example package.
 * Labels follow the entity names in Home Assistant (friendly_name), so renaming a sensor renames it here.
 * Compressor temperature uses the scaled ESPHome sensor; raw unitless overrides are converted.
 * 0820 mapping verified against the pump display 2026-12-28.
 */
function thermiaKoldmediumPrefix(config) {
  const raw = String((config && config.prefix) || "thermia_itec").trim().replace(/_+$/g, "");
  return (raw || "thermia_itec") + "_thermia_";
}
function thermiaKoldmediumDefaults(config) {
  const p = thermiaKoldmediumPrefix(config);
  return {
    cond_in: "sensor." + p + "condenser_in",
    cond_out: "sensor." + p + "condenser_out",
    koldm1: "sensor." + p + "koldmedium_1_0820",
    tryckror: "sensor." + p + "tryckror_temperatur_0820",
    koldm2: "sensor." + p + "koldmedium_2_0820",
    ambient: "sensor." + p + "utedel_omgivningstemperatur_0820",
    comp_temp: "sensor." + p + "compressor_temperature",
    set_temp: "sensor." + p + "info_utedel_bekraftad_temp_0820_ord7",
    hz: "sensor." + p + "compressor_frequency_oem",
    ratio: "sensor." + p + "meny_info_utedel_max_frek_ratio_0820_ord9",
    current: "sensor." + p + "meny_info_utedel_strom_0820_ord10",
    fan: "sensor." + p + "meny_info_utedel_flakt_1_varvt_0820_ord11",
    exv_steps: "sensor." + p + "meny_info_utedel_exp_vent_steg_0820_ord13",
    exv_pct: "sensor." + p + "meny_info_utedel_exp_vent_procent_0820_ord13",
    hp: "sensor." + p + "meny_info_utedel_hogtryck_0820_ord16",
    ice: "sensor.thermia_isbildning_omgivning_koldm_2",
    unit_on: "binary_sensor." + p + "utedel_i_drift_0820_b9",
    defrost: "binary_sensor." + p + "avfrostning_pagar_alla",
    fourway: "binary_sensor." + p + "lab_fyrvagsventil_kandidat_082e_b1",
    outdoor_age: "sensor." + p + "selected_sensor_data_age",
  };
}

const CSS = [
"ha-card{display:block;background:radial-gradient(1400px 700px at 50% -10%,#14224a 0%,#080d1a 60%,#04060c 100%);color:#d7e6ff;overflow:hidden;border:1px solid #1b2a4d;border-radius:18px}",
".wrap{padding:6px 8px 4px}",
"svg{width:100%;height:auto;max-height:var(--tf-max-h,none);display:block}",
"text{font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;fill:#d7e6ff}",
".lbl{font-size:11px;letter-spacing:.16em;fill:#6f8fc4;text-transform:uppercase}",
".name{font-size:11.5px;fill:#8fb0e0}",
".sub{font-size:12px;fill:#8fb0e0}",
".val{font-size:20px;font-weight:600}",
".big{font-size:30px;font-weight:700}",
".unit{font-size:11px;fill:#6f8fc4}",
".box{fill:rgba(16,28,56,.6);stroke:#2a4380;stroke-width:1.2}",
".tile{fill:rgba(16,28,56,.5);stroke:#22376a;stroke-width:1}",
".hot{stroke:#ff8a3d}.warm{stroke:#f0c04a}.cold{stroke:#3df2ff}.liq{stroke:#b36bff}",
".pipe{fill:none;stroke-width:5;stroke-linecap:round;opacity:.18}",
".flow{fill:none;stroke-width:5;stroke-linecap:round;stroke-dasharray:3 14;opacity:0}",
".on .flow{opacity:1;animation:kmdash var(--spd,2s) linear infinite}",
".on .pipe{opacity:.4}",
".rev .reversible{animation-direction:reverse}",
".rev .indoor-gas{stroke:#3df2ff}.rev .outdoor-gas{stroke:#ff8a3d}",
".valve-normal,.valve-reversed{display:none}",
".normal .valve-normal,.rev .valve-reversed{display:inline}",
".valve-body{fill:#101c38;stroke:#6f8fc4;stroke-width:1.5}",
".rev .valve-body{stroke:#3df2ff}",
".valve-channel{fill:none;stroke-width:2.1;stroke-linecap:round}",
".valve-bridge{fill:none;stroke:#101c38;stroke-width:7}",
".valve-port{fill:#101c38;stroke:#afc5e9;stroke-width:1.2}",
".valve-port-label{font-size:9px;font-weight:700;fill:#d7e6ff}",
"@media(prefers-reduced-motion:reduce){.on .flow{animation:none}}",
"@keyframes kmdash{to{stroke-dashoffset:-34}}",
".badge-pill{transition:fill .4s,stroke .4s}",
".limit rect{stroke:#ff4d4d;fill:rgba(255,77,77,.18)}",
".limit .val{fill:#ff6b6b}",
".click{cursor:pointer}",
".trend text{font-size:11px}",
].join("\n");

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function box(x, y, w, cls, lines) {
  let s = '<g class="click" data-key="' + lines[0].k + '"><rect class="box ' + (cls || "") + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + (lines.length * 44 + 8) + '" rx="12"/>';
  lines.forEach((ln, i) => {
    const yy = y + 20 + i * 44;
    s += '<text id="n_' + ln.k + '" class="name" x="' + (x + 14) + '" y="' + yy + '">–</text>';
    s += '<text id="v_' + ln.k + '" class="val" x="' + (x + 14) + '" y="' + (yy + 24) + '">–</text>';
  });
  return s + "</g>";
}
function tile(y, k, extra) {
  return '<g id="g_' + k + '" class="click" data-key="' + k + '"><rect id="bg_' + k + '" class="tile" x="640" y="' + y + '" width="240" height="60" rx="12"/>' +
    '<text id="n_' + k + '" class="name" x="654" y="' + (y + 22) + '">–</text><text id="v_' + k + '" class="val" x="654" y="' + (y + 48) + '">–</text>' + (extra || "") + "</g>";
}

// Local schematic labels: P pressure, S suction, A indoor coil, B outdoor coil.
function valveConnections(reversed) {
  const discharge = reversed ? "M0 11 L50 33" : "M0 11 H50";
  const suction = reversed ? "M50 11 L0 33" : "M50 33 H0";
  const channel = (path, color) =>
    '<path class="valve-channel ' + color + '" d="' + path + '"/>';
  return channel(discharge, "hot") +
    (reversed ? '<path class="valve-bridge" d="' + suction + '"/>' : "") +
    channel(suction, "cold");
}

const VALVE_PORTS =
  '<circle class="valve-port" cx="0" cy="11" r="2.7"/>' +
  '<circle class="valve-port" cx="0" cy="33" r="2.7"/>' +
  '<circle class="valve-port" cx="50" cy="11" r="2.7"/>' +
  '<circle class="valve-port" cx="50" cy="33" r="2.7"/>' +
  '<g class="valve-port-label" text-anchor="middle">' +
  '<text x="7" y="8">P</text><text x="43" y="8">A</text>' +
  '<text x="7" y="42">S</text><text x="43" y="42">B</text></g>';

const SVG = '<svg viewBox="0 0 1000 800" xmlns="http://www.w3.org/2000/svg">' +
'<defs>' +
' <filter id="kmglow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
' <pattern id="kmgrid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#10204a" stroke-width=".6"/></pattern>' +
'</defs>' +
'<rect width="1000" height="800" fill="url(#kmgrid)" opacity=".8"/>' +
'<text id="title" x="30" y="34" class="lbl">THERMIA · KÖLDMEDIEKRETS</text>' +
'<text id="sub" x="30" y="56" class="sub">–</text>' +
'<g class="click" data-key="fourway"><text id="fourway_status" x="30" y="76" class="sub">Fyrvägsventil · kandidat: –</text></g>' +
'<g id="badge"><rect id="badgebg" class="badge-pill" x="770" y="14" width="200" height="34" rx="17" fill="rgba(111,143,196,.15)" stroke="#6f8fc4" stroke-width="1.5"/>' +
'<text id="badgetxt" x="870" y="36" text-anchor="middle" class="lbl" style="letter-spacing:.12em">–</text></g>' +
'<g id="pipes">' +
'<path class="pipe hot" d="M169 141 H215"/><path class="flow hot" d="M169 141 H215"/>' +
'<path class="pipe cold" d="M215 163 H190 V199 H146"/><path class="flow cold" d="M215 163 H190 V199 H146"/>' +
'<path class="pipe hot indoor-gas" d="M265 141 H300 M520 141 H640"/><path class="flow hot indoor-gas reversible" d="M265 141 H300 M520 141 H640"/>' +
'<path class="pipe cold outdoor-gas" d="M140 300 V258 H278 V163 H265"/><path class="flow cold outdoor-gas reversible" d="M140 300 V258 H278 V163 H265"/>' +
'<path class="pipe warm" d="M760 254 V276 H608 V354 H585"/><path class="flow warm reversible" d="M760 254 V276 H608 V354 H585"/>' +
'<path class="pipe cold" d="M415 354 H360"/><path class="flow cold reversible" d="M415 354 H360"/>' +
'<g class="click" data-key="fourway">' +
'<title>P: hetgas · S: sugledning · A: innedel · B: utedel. Normalläge: P–A, B–S. Omvänd drift: P–B, A–S.</title>' +
 '<text x="240" y="116" text-anchor="middle" class="lbl">4-VÄGSVENTIL</text>' +
 '<text id="fourway_position" x="240" y="194" text-anchor="middle" class="unit">–</text>' +
 '<g transform="translate(215 130)">' +
 '<rect class="valve-body" width="50" height="44" rx="6"/>' +
 '<g class="valve-normal">' + valveConnections(false) + '</g>' +
 '<g class="valve-reversed">' + valveConnections(true) + '</g>' +
 VALVE_PORTS + '</g>' +
 '</g></g>' +
'<g id="g_comp" class="click" data-key="hz">' +
' <circle class="box" cx="110" cy="150" r="60"/>' +
' <text x="110" y="126" text-anchor="middle" class="lbl">KOMPRESSOR</text>' +
' <text id="v_hz" class="big" x="110" y="162" text-anchor="middle">–</text>' +
' <text id="n_hz" class="name" x="110" y="228" text-anchor="middle">–</text>' +
'</g>' +
box(300, 95, 220, "", [{ k: "tryckror" }, { k: "comp_temp" }]) +
'<text x="410" y="88" text-anchor="middle" class="lbl">HETGAS</text>' +
box(640, 70, 240, "", [{ k: "cond_out" }, { k: "cond_in" }, { k: "koldm1" }, { k: "hp" }]) +
'<text x="760" y="62" text-anchor="middle" class="lbl">KONDENSOR</text>' +
box(415, 310, 170, "", [{ k: "exv_steps" }, { k: "exv_pct" }]) +
'<text x="500" y="302" text-anchor="middle" class="lbl">EXP.VENTIL</text>' +
box(120, 300, 240, "", [{ k: "koldm2" }, { k: "ambient" }, { k: "fan" }, { k: "ice" }]) +
'<text x="240" y="292" text-anchor="middle" class="lbl">FÖRÅNGARE · UTEDEL</text>' +
tile(300, "current") +
tile(372, "ratio", '<text id="ratio_note" x="866" y="420" text-anchor="end" class="unit" style="fill:#ff6b6b"></text>') +
tile(444, "set_temp") +
'<g class="trend" id="trend">' +
' <rect class="tile" x="30" y="530" width="940" height="250" rx="12"/>' +
' <text id="trend_title" x="48" y="556" class="lbl">ISBILDNING · SENASTE 24 H</text>' +
' <g id="legend"></g>' +
' <g id="plot"></g>' +
' <text id="trend_msg" x="500" y="660" text-anchor="middle" class="sub"></text>' +
'</g>' +
'</svg>';

const UNITS = { tryckror: ["°C", 1], comp_temp: ["°C", 1], cond_in: ["°C", 1], cond_out: ["°C", 1], koldm1: ["°C", 1], koldm2: ["°C", 1], ambient: ["°C", 1], set_temp: ["°C", 1], hp: [" bar", 1], exv_steps: [" steg", 0], exv_pct: [" %", 0], fan: [" rpm", 0], ice: [" K", 1], current: [" A", 1], ratio: ["", 0], hz: [" Hz", 0] };

class ThermiaKoldmediumCard extends HTMLElement {
  setConfig(config) {
    this._cfg = config || {};
    this._e = Object.assign({}, thermiaKoldmediumDefaults(this._cfg), this._cfg.entities || {});
    if (this.card) this._applySize();
    this._lastLoad = 0;
  }
  static getStubConfig() { return {}; }
  getCardSize() { return 9; }
  set hass(h) {
    this._hass = h;
    if (!this._root) this._build();
    this._update();
    if (this._cfg.trend !== false && (!this._lastLoad || Date.now() - this._lastLoad > 300000)) {
      this._lastLoad = Date.now();
      this._loadTrend();
    }
  }
  _applySize() {
    const c = this._cfg || {};
    this.card.style.width = c.width || "100%";
    this.card.style.margin = "0 auto";
    this.card.style.setProperty("--tf-max-h", !c.max_height ? "none" : c.max_height);
  }
  _build() {
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = "<style>" + CSS + "</style><ha-card><div class=\"wrap\">" + SVG + "</div></ha-card>";
    this.$ = (id) => this._root.getElementById(id);
    this.svg = this._root.querySelector("svg");
    this.card = this._root.querySelector("ha-card");
    this._applySize();
    this._root.querySelectorAll("[data-key]").forEach((g) => g.addEventListener("click", () => {
      const id = this._e[g.getAttribute("data-key")];
      if (id) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
    }));
  }
  _st(k) { return this._hass && this._hass.states[this._e[k]]; }
  _n(k) {
    const s = this._st(k);
    if (!s || s.state === "unknown" || s.state === "unavailable" || s.state === "") return NaN;
    let v = parseFloat(s.state);
    if (!Number.isFinite(v)) return NaN;
    if (k === "comp_temp") {
      const unit = s.attributes && s.attributes.unit_of_measurement;
      if (!unit) { if (v >= 32768) v -= 65536; v = v / 10; }
    }
    return v;
  }
  _on(k) { const s = this._st(k); return !!s && s.state === "on"; }
  _name(k) {
    const s = this._st(k);
    if (s && s.attributes && s.attributes.friendly_name) return s.attributes.friendly_name;
    return this._e[k] || "–";
  }
  _set(id, txt) { const el = this.$(id); if (el && el.textContent !== String(txt)) el.textContent = String(txt); }
  _fmt(k) {
    const v = this._n(k);
    if (!Number.isFinite(v)) return "–";
    const u = UNITS[k] || ["", 1];
    return v.toFixed(u[1]) + u[0];
  }
  _fit(id, maxChars) {
    const el = this.$(id);
    if (!el) return;
    const n = el.textContent.length;
    const size = n > maxChars ? Math.max(8, 11.5 * maxChars / n) : 11.5;
    el.style.fontSize = n > maxChars ? size.toFixed(1) + "px" : "";
    // Long entity names: squeeze horizontally so the label stays inside its box.
    const budget = maxChars * 6.1;
    const est = n * size * 0.56;
    if (est > budget) { el.setAttribute("textLength", budget.toFixed(0)); el.setAttribute("lengthAdjust", "spacingAndGlyphs"); }
    else { el.removeAttribute("textLength"); el.removeAttribute("lengthAdjust"); }
  }
  _update() {
    const c = this._cfg;
    if (c.title) this._set("title", c.title);
    const hz = this._n("hz");
    const unitState = this._st("unit_on")?.state;
    const running = this._on("unit_on") || hz > 0;
    const stopped = unitState === "off" && hz === 0;
    const defrost = this._on("defrost");
    const valveState = this._st("fourway")?.state;
    const age = this._n("outdoor_age");
    const valveKnown = Number.isFinite(age) && age >= 0 && age <= 30 &&
      (valveState === "on" || valveState === "off");
    const reversed = valveKnown && valveState === "on";
    this.$("pipes").setAttribute("class", (running && valveKnown ? "on " : "") + (valveKnown ? (reversed ? "rev" : "normal") : ""));
    this._set("fourway_position", valveKnown ? (reversed ? "Omvänd drift" : "Normalläge") : "Läge okänt");
    this._set("fourway_status", "Fyrvägsventil · kandidat: " +
      (valveKnown ? (reversed ? "På · omvänd drift" : "Av") : "okänd"));
    const sub = defrost ? "Avfrostning pågår · flödet är illustrerat" :
      running ? "Kompressorn går · flödet är illustrerat" :
      stopped ? "Kompressorn står still" : "Driftstatus okänd";
    this._set("sub", sub);
    const bg = this.$("badgebg");
    if (defrost) { this._set("badgetxt", "AVFROSTNING"); bg.setAttribute("stroke", "#3df2ff"); bg.setAttribute("fill", "rgba(61,242,255,.15)"); }
    else if (running) { this._set("badgetxt", "DRIFT"); bg.setAttribute("stroke", "#ff8a3d"); bg.setAttribute("fill", "rgba(255,138,61,.15)"); }
    else { this._set("badgetxt", stopped ? "VILA" : "OKÄNT"); bg.setAttribute("stroke", "#6f8fc4"); bg.setAttribute("fill", "rgba(111,143,196,.15)"); }

    for (const k of Object.keys(UNITS)) {
      this._set("v_" + k, this._fmt(k));
      if (this.$("n_" + k)) this._set("n_" + k, this._name(k));
    }
    this._fit("n_hz", 30);
    ["tryckror", "comp_temp", "cond_out", "koldm1", "hp", "cond_in", "koldm2", "ambient", "fan", "ice", "current", "ratio", "set_temp"].forEach((k) => this._fit("n_" + k, 32));
    ["exv_steps", "exv_pct"].forEach((k) => this._fit("n_" + k, 24));

    const ratio = this._n("ratio");
    const limiting = running && ratio === 0;
    this.$("g_ratio").setAttribute("class", "click" + (limiting ? " limit" : ""));
    this._set("ratio_note", limiting ? "begränsar" : "");

    const iceS = this._st("ice");
    if (!iceS) this._set("v_ice", "saknas");
    else if (iceS.state === "unavailable" || iceS.state === "unknown") this._set("v_ice", running ? "–" : "– (vila)");
  }

  async _loadTrend() {
    const hours = Number(this._cfg.hours) > 0 ? Number(this._cfg.hours) : 24;
    this._set("trend_title", "ISBILDNING · SENASTE " + hours + " H");
    const ids = ["ice", "ambient", "koldm2", "defrost"].map((k) => this._e[k]).filter(Boolean);
    try {
      const start = Date.now() - hours * 3600000;
      const url = "history/period/" + encodeURIComponent(new Date(start).toISOString()) +
        "?filter_entity_id=" + encodeURIComponent(ids.join(",")) + "&minimal_response&no_attributes";
      const hist = await this._hass.callApi("GET", url);
      const series = {};
      for (const list of hist || []) {
        const id = list[0] && list[0].entity_id;
        if (!id) continue;
        series[id] = list.map((x) => ({ t: Date.parse(x.last_changed || x.last_updated), v: x.state })).filter((x) => Number.isFinite(x.t)).sort((a, b) => a.t - b.t);
      }
      this._drawTrend(series, start, Date.now());
    } catch (e) {
      this._set("trend_msg", "Kunde inte läsa historiken.");
      console.error("Köldmediekort historik", e);
    }
  }

  _drawTrend(series, start, end) {
    const X0 = 80, X1 = 880, Y0 = 592, Y1 = 740;
    const hours = (end - start) / 3600000;
    const num = (v) => { if (v === "unavailable" || v === "unknown" || v === "" || v == null) return null; const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
    const get = (k) => series[this._e[k]] || [];
    const lines = [
      { k: "ambient", color: "#8fb0e0", axis: "t" },
      { k: "koldm2", color: "#3df2ff", axis: "t" },
      { k: "ice", color: "#f0c04a", axis: "i" },
    ];
    const tVals = [], iVals = [];
    for (const ln of lines) for (const p of get(ln.k)) { const n = num(p.v); if (n === null) continue; (ln.axis === "t" ? tVals : iVals).push(n); }
    const plot = this.$("plot");
    if (!tVals.length && !iVals.length) { plot.innerHTML = ""; this._set("trend_msg", "Ingen historik ännu."); return; }
    this._set("trend_msg", "");
    let tMin = Math.floor(Math.min(-5, ...tVals) / 5) * 5, tMax = Math.ceil(Math.max(10, ...tVals) / 5) * 5;
    let iMin = Math.floor(Math.min(0, ...iVals)), iMax = Math.ceil(Math.max(5, ...iVals) / 5) * 5;
    const x = (t) => X0 + (Math.max(start, Math.min(end, t)) - start) / (end - start) * (X1 - X0);
    const yT = (v) => Y1 - (v - tMin) / (tMax - tMin) * (Y1 - Y0);
    const yI = (v) => Y1 - (v - iMin) / (iMax - iMin) * (Y1 - Y0);
    let s = "";
    const defrostColor = "#c69aff";
    let defrostMarkers = "";
    const dfr = get("defrost");
    for (let i = 0; i < dfr.length; i++) {
      if (dfr[i].v !== "on") continue;
      const t0 = dfr[i].t, t1 = i + 1 < dfr.length ? dfr[i + 1].t : end;
      if (t1 <= start || t0 >= end) continue;
      const left = x(t0), right = x(t1), middle = (left + right) / 2;
      const clock = (time) => new Date(time).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      const timing = "Avfrostningsflagga · " + clock(t0) + (i + 1 < dfr.length ? "–" + clock(t1) : " · pågår");
      s += '<rect x="' + left.toFixed(1) + '" y="' + Y0 + '" width="' + (right - left).toFixed(1) + '" height="' + (Y1 - Y0) + '" fill="' + defrostColor + '" opacity=".38"/>';
      defrostMarkers += '<path d="M' + (middle - 4).toFixed(1) + ' ' + (Y0 - 8) + 'h8l-4 8z" fill="' + defrostColor + '"><title>' + esc(timing) + '</title></path>';
    }
    for (let i = 0; i <= 4; i++) {
      const v = tMin + (tMax - tMin) * i / 4, y = yT(v);
      s += '<line x1="' + X0 + '" y1="' + y + '" x2="' + X1 + '" y2="' + y + '" stroke="#1b2a4d" stroke-width="1"/>';
      s += '<text x="' + (X0 - 8) + '" y="' + (y + 4) + '" text-anchor="end" fill="#8fb0e0">' + v.toFixed(0) + '°</text>';
      const vi = iMin + (iMax - iMin) * i / 4;
      s += '<text x="' + (X1 + 8) + '" y="' + (y + 4) + '" fill="#f0c04a">' + vi.toFixed(0) + ' K</text>';
    }
    const step = hours <= 12 ? 2 : hours <= 24 ? 4 : 12;
    const d0 = new Date(start); d0.setMinutes(0, 0, 0);
    for (let t = d0.getTime(); t <= end; t += 3600000) {
      const dt = new Date(t);
      if (dt.getHours() % step !== 0 || t < start) continue;
      s += '<text x="' + x(t).toFixed(1) + '" y="' + (Y1 + 18) + '" text-anchor="middle" fill="#6f8fc4">' + String(dt.getHours()).padStart(2, "0") + '</text>';
    }
    if (tMin < 0 && tMax > 0) s += '<line x1="' + X0 + '" y1="' + yT(0).toFixed(1) + '" x2="' + X1 + '" y2="' + yT(0).toFixed(1) + '" stroke="#3df2ff" stroke-width="1" stroke-dasharray="2 4" opacity=".6"/>';
    for (const ln of lines) {
      const pts = get(ln.k);
      const y = ln.axis === "t" ? yT : yI;
      let d = "", pen = false, prev = null;
      for (const p of pts) {
        const n = num(p.v);
        if (p.t < start) { prev = n; continue; }
        if (n === null) { pen = false; prev = null; continue; }
        if (!pen) {
          d += (d ? " " : "") + "M" + x(prev !== null ? start : p.t).toFixed(1) + " " + y(prev !== null ? prev : n).toFixed(1);
          if (prev !== null) d += "L" + x(p.t).toFixed(1) + " " + y(prev).toFixed(1);
          pen = true;
        } else {
          d += "L" + x(p.t).toFixed(1) + " " + y(prev).toFixed(1);
        }
        d += "L" + x(p.t).toFixed(1) + " " + y(n).toFixed(1);
        prev = n;
      }
      if (pen && prev !== null) d += "L" + x(end).toFixed(1) + " " + y(prev).toFixed(1);
      if (d) s += '<path d="' + d + '" fill="none" stroke="' + ln.color + '" stroke-width="' + (ln.k === "ice" ? 2.4 : 1.6) + '"/>';
    }
    plot.innerHTML = s + defrostMarkers;
    let lg = "";
    const labels = { ambient: "Omgivning", koldm2: "Köldmedium 2", ice: "Temperaturskillnad" };
    const positions = [48, 240, 460, 745];
    const items = lines.map((ln) => ({
      color: ln.color,
      name: labels[ln.k] + (this._st(ln.k) ? "" : " (saknas)"),
    }));
    items.push({ color: defrostColor, name: "Avfrostning", shade: true });
    items.forEach((it, index) => {
      const lx = positions[index];
      lg += it.shade ? '<rect x="' + lx + '" y="567" width="18" height="10" fill="' + it.color + '" opacity=".65"/>' : '<line x1="' + lx + '" y1="572" x2="' + (lx + 18) + '" y2="572" stroke="' + it.color + '" stroke-width="3"/>';
      lg += '<text x="' + (lx + 24) + '" y="576" fill="#d7e6ff">' + esc(it.name) + '</text>';
    });
    this.$("legend").innerHTML = lg;
  }
}
if (!customElements.get("thermia-koldmedium-card")) customElements.define("thermia-koldmedium-card", ThermiaKoldmediumCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "thermia-koldmedium-card", name: "Thermia köldmediekrets", description: "Köldmediekretsen (0820) med isbildning och trend, endast läsning" });
