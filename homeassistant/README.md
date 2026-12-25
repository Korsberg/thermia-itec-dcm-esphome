# Home Assistant

| File | What it is |
|---|---|
| `thermia-dashboard-v80a.yaml` | The official V80a dashboard: nine views (Översikt, Värme, Varmvatten, Utedel och avfrostning, Driftstatistik, ESP32 och DCM, Larm och service, Diagnostik, Skriv). Labels are Swedish. |
| `graphs-view.yaml` | Optional single view with degree-minute, compressor and defrost graphs. |
| `esp32-status-view.yaml` | Optional single view with memory, chip, network and gateway status. |

All three use only entities provided by the V80a firmware. No energy meter or local helper sensors are needed.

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

## The Skriv view

This view writes to the heat pump. Write permission is off after every ESP restart, but anyone who can open the view can switch it on. Restrict access to the dashboard, or remove the view. See [../docs/write-function.md](../docs/write-function.md).
