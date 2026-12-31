# Home Assistant

The official TH2 dashboard is available in [Swedish](thermia-dashboard-v80a.yaml) and [English](thermia-dashboard-v80a-en.yaml). Both files use the V80a layout. For additional entities available with the V80b firmware, see [V80b](../docs/v80b.md).

| File | What it is |
|---|---|
| [thermia-dashboard-v80a.yaml](thermia-dashboard-v80a.yaml) | Official Swedish TH2 dashboard (nine views). |
| [thermia-dashboard-v80a-en.yaml](thermia-dashboard-v80a-en.yaml) | Official English TH2 dashboard (nine views). |
| `graphs-view.yaml` | Optional single view with degree-minute, compressor and defrost graphs. |
| `esp32-status-view.yaml` | Optional single view with memory, chip, network and gateway status. |
| [optional/pulse-v2-view.yaml](optional/pulse-v2-view.yaml) | Optional animated Pulse V2 panel view. |
| [optional/orbit-view.yaml](optional/orbit-view.yaml) | Optional animated Orbit panel view. |
| [optional/flow-3d-view.yaml](optional/flow-3d-view.yaml) | Optional animated 3D panel view. |
| [packages/thermia_isbildning.example.yaml](packages/thermia_isbildning.example.yaml) | Optional Home Assistant package: ice build-up template sensor for the refrigerant card. |

## TH2 dashboard setup

[Download the dashboard YAML](thermia-dashboard-v80a.yaml). The nine views are Översikt, Värme, Varmvatten, Utedel & avfrostning, Energi, ESP32 & DCM, Larm & service, LAB · signaler and Skriv. The file is the V80a dashboard layout and can also be used with V80b.

Replace `your_device` throughout the YAML with your ESPHome device's entity prefix. Check a few IDs in Developer tools → States, particularly after renaming a device. The dashboard also references these installation-specific HA sensors:

| Example sensor IDs | Used for |
| --- | --- |
| `sensor.thermia_power_sum`, `sensor.thermia_dagsforbrukning` | Measured power and daily energy history |
| `sensor.thermia_dag_*`, `sensor.thermia_manad_*`, `sensor.thermia_ar_*` | Daily, monthly and yearly energy. Each group uses the suffixes `totalt`, `varme`, `varmvatten`, `avfrostning` and `standby`. |
| `sensor.thermia_element_borvarde` | Heating circuit target in the Värme view |

Map these IDs to your own helpers or omit the corresponding cards or rows if you do not collect those values. Install Mushroom, button-card, expander-card, restriction-card, logbook-card and card-mod from HACS before importing the YAML.

## Required custom cards (HACS)

| File | Cards |
|---|---|
| `thermia-dashboard-v80a.yaml` | Mushroom, button-card, expander-card, restriction-card, logbook-card, card-mod |
| `graphs-view.yaml` | apexcharts-card |
| `esp32-status-view.yaml` | Mushroom |

## Set your entity prefix

The files use the placeholder `your_device`. Replace every occurrence with the prefix Home Assistant gave your device. Find it under **Settings → Devices & services → ESPHome → your device**: for `sensor.thermia_itec_thermia_…` the prefix is `thermia_itec`, which is the default for the friendly name `Thermia iTec`.

```sh
sed 's/your_device/thermia_itec/g' thermia-dashboard-v80a.yaml > my-dashboard.yaml
```

If you assigned the device to an area before adding it, or renamed it, your ids can differ. Check a few in **Developer tools → States**. If an existing installation has extra text between the prefix and `thermia_` in some ids (from an earlier device name), adjust those ids by hand.

## Install

1. Install the cards above with HACS and reload the browser.
2. **Settings → Dashboards → Add dashboard → New dashboard from scratch.**
3. Open it, choose **Edit → ⋮ → Raw configuration editor**, and paste your edited file. For the two single views, paste the content as a new item under `views:`.

Firmware status values and select options retain their original language in both versions.

## Optional Thermia cards

Pulse V2, Orbit, 3D and the refrigerant circuit card are optional. They are **not** part of the official dashboard, because each one needs a JavaScript file copied to Home Assistant and registered as a Lovelace resource. Fresh HACS-only installs of `thermia-dashboard-v80a.yaml` therefore never show "Custom element doesn't exist" for these cards.

The JavaScript cards live in [`www/thermia-itec/`](www/thermia-itec/). Each animated card builds default entity ids from `prefix` (default `thermia_itec`) as `{prefix}_thermia_…`. You can still override individual ids with `entities:`.

External power and energy meters are optional. Leave them unset and the cards show `–` for those values.

### Step 1 — Copy the JavaScript files

Copy the `.js` file(s) you want from `homeassistant/www/thermia-itec/` to `/config/www/thermia-itec/` on the Home Assistant machine:

- `thermia-pulse-v2.js`
- `thermia-orbit.js`
- `thermia-flow-card-3d.js`
- `thermia-koldmedium-card.js` (Ice)
- `thermia-curve-history.js` (heating curve history)

Create the `thermia-itec` folder under `/config/www/` if it does not exist yet.

### Step 2 — Register each file as a Lovelace resource

1. Open **Settings → Dashboards**.
2. Open the three-dot menu (**⋮**) and choose **Resources**.
3. Click **Add resource**.
4. Set **URL** to `/local/thermia-itec/<filename>.js` (for example `/local/thermia-itec/thermia-pulse-v2.js`).
5. Set **Resource type** to **JavaScript Module**.
6. Save, then hard-reload the browser (Ctrl+Shift+R or Cmd+Shift+R).

Repeat for every card you copied.

### Step 3 — Add a view

1. Open the dashboard and choose **Edit → ⋮ → Raw configuration editor**.
2. Pick one of [optional/pulse-v2-view.yaml](optional/pulse-v2-view.yaml), [optional/orbit-view.yaml](optional/orbit-view.yaml) or [optional/flow-3d-view.yaml](optional/flow-3d-view.yaml).
3. Replace `your_device` with your ESPHome device prefix (for example `thermia_itec`).
4. Paste the view as a new item under `views:` and save.

The 3D card loads Three.js (`three@0.128.0`) automatically from the jsDelivr CDN. To host Three.js yourself, copy it to `/config/www/three/` (keep the `build/` and `examples/jsm/` folders) and set `three_base: /local/three` on the card.

If you have an external power meter and a daily energy sensor, add them under `entities:`:

```yaml
entities:
  power: sensor.your_power_meter
  energy: sensor.your_daily_energy
```

Pulse V2, Orbit and 3D show the hot water block when the calendar block signal is active. The tank level is a temperature-based estimate. The phase indicator distinguishes preparation, charging and pump overrun when those states are available.

### Köldmediekort (refrigerant circuit card)

`thermia-koldmedium-card.js` is an optional read-only card. It draws the refrigerant circuit from page `0820`:

compressor (Hz) → hot gas (Tryckrör, compressor temperature) → condenser (Condenser out/in, Koldmedium 1, high pressure) → expansion valve (steps and %) → outdoor evaporator coil (Koldmedium 2, ambient, fan rpm, ice build-up) → back to the compressor.

The schematic shows the four-way valve connections in normal and reverse operation when the V81b candidate signal is fresh.

It also shows current, max frequency ratio (highlighted when it is 0 while the compressor runs, which is likely limiting) and confirmed temperature, plus a defrost badge. The lower part shows a 24 h trend of ambient, Koldmedium 2 and the ice build-up sensor, with defrost periods shaded in purple and marked by triangles. Labels follow the entity names in Home Assistant.

Install it like the other JavaScript cards: copy it to `/config/www/thermia-itec/`, add the resource `/local/thermia-itec/thermia-koldmedium-card.js` as a JavaScript module, then add the card:

```yaml
type: custom:thermia-koldmedium-card
# prefix: thermia_itec   # default; entity ids are built as {prefix}_thermia_…
# hours: 24              # trend length
# entities:
#   ice: sensor.thermia_isbildning_omgivning_koldm_2
```

The ice build-up sensor is a Home Assistant template sensor. An example package is in [`packages/thermia_isbildning.example.yaml`](packages/thermia_isbildning.example.yaml). Put that file in a packages folder included from `configuration.yaml`, replace `thermia_itec` with your ESPHome device prefix, then reload template entities. Without the sensor the card shows "saknas" for ice build-up, and the rest still works.

The `0820` mapping was checked against the pump display on 2026-12-28. See [registers.md](../docs/registers.md) for the outdoor unit page.

### Heating curve history

Register `thermia-curve-history.js` as described above, then add a manual card to display seven days of heating curve history. Use your device prefix.

```yaml
type: custom:thermia-curve-history
prefix: thermia_itec
```

## The Skriv view

This view writes to the heat pump. Write permission is off after every ESP restart, but anyone who can open the view can switch it on. Restrict access to the dashboard, or remove the view. See [../docs/write-function.md](../docs/write-function.md).

