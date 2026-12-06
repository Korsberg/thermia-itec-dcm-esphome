# Inside the indoor unit (Total EQ)

Notes from photos taken inside the indoor unit on 6 December 2026. They give the hardware behind some of the register candidates. Nothing here is a register finding by itself; where it affects a candidate this is said explicitly.

## Circulation pumps

Two identical **Grundfos UPM2 25-75 180** pumps, 230 V, 50/60 Hz, type plate marked **PWM**. Plate values: 0.54 A and 70 W at maximum, 0.04 A and 3 W at minimum.

- A PWM-controlled pump is speed controlled in per cent. This fits reading `07D0` words 16 and 17 as pump percentages (see [registers.md](registers.md)).
- Each pump draws 70 W at most, so the pumps are a small part of the electrical power compared with the compressor and the electric heater.
- The pipe diagram on the sticker shows one pump on the main line and one pump on a branch with a three-way valve (coil symbol) and the electric heater. The photos agree: the upper pump sits on its own pipe, the lower pump sits directly under the pipe coming from the three-way valve. The extra circulation pump (word 17) is therefore probably the lower one, which fits it standing still during hot water charging. No photo shows which physical pump is driven by word 16 or word 17 (that needs the PWM cables followed to the board), so both stay candidates.

## Electric heater

A black insulated cylinder. Sticker (read from a photo, partly upside down): "Panna 3/6+6 kW 400/230 V", leakage test date 2023-05-08, number 0465. The sticker does not say how the 3, 6 and 6 kW are combined into steps, so the step sizes are not stated here. It is wired from the three-phase terminals (L1, L2, L3, N, PE). A single three-phase energy meter on the supply therefore measures the compressor and the heater together.

Next to the terminals sits a small grey metal box marked **T1** with a red button, most likely the overheat protection with manual reset (not verified).

## Vessels

- A built-in **60 litre** volume (buffer) vessel behind the pumps, matching the datasheet and the TANK row (`07D0` word 9) described in [registers.md](registers.md).
- A red **Winkelmann ROM 12** expansion vessel, 12 litres, made 27/2023, maximum 3 bar.

## Terminal sticker

The wiring sticker shows the mains supply (L1, L2, L3, N, PE), the **outdoor sensor** (50), the **outdoor unit communication** (5) with BUS_A and BUS_B and CN80.1 and CN80.2 with fuses F1 to F4, and a **flow guard** (71). The flow guard is a switch, not a flow meter. The sensor named "condenser pump flow" in this project is therefore most likely the pump speed in per cent, not a flow in litres per minute.

## Hot water valve

A brass three-way valve with ports A, B and AB, marked 28 (28 mm copper), with an electric actuator on top (two thin control wires). It sits at the top of the unit and is the only diverting valve seen, so it is most likely what switches the heat between the heating circuit and hot water charging.

## Control board

- Seven small Omron relays (24 V coil, 8 A) and six larger Omron G2RL-1-E relays (24 V coil, 16 A). The wires from the larger relays to the heater and the pumps are the thick white, brown and grey ones; the board carries labels such as L1, L2 and 6 kW next to the connectors.
- An amber LED marked COM is lit. It is probably the communication indicator.
- The terminal strip has numbered terminals (101.x and 102.x outputs, 110 to 119 inputs with COM, 121.x, BUS_B, COM, GND, CN80.1 and CN80.2) and a 6.0 A fuse F2. The outdoor sensor goes to terminal 118.5 with COM, the outdoor unit bus to BUS_A and BUS_B with COM, and the flow guard to the terminals next to CN80.2 (all as drawn on the sticker).
- The outdoor unit communication runs on a data cable marked CAT 6 F/UTP 4x2x24 AWG; twisted pairs from it end at BUS_A and BUS_B.

Which relay switches which load is not read from the photos and is left open.

## From the installation manual (photographed pages)

The pages were photographed at an angle, so a few table rows may be misread. The rows below are the ones that agree with what is seen in the unit.

| Position | Item | Connection |
|---|---|---|
| 308 | Condenser circulation pump | supply 101.1/N/PE, control signal (0 to 10 V) on 116.2/COM |
| 36 | System circulation pump (for the heating circuit) | 101.2/N/PE, on/off |
| 77 | Diverting valve for hot water | L1:1, 101.5 and N |
| 71 | Flow guard | CN80.1 and CN80.2 |
| 312 | Diverting valve, bypass for passive or active cooling (not fitted on this unit as far as seen) | L1:1, 101.6 and N |
| not clear | External auxiliary heater | 230 V from 101.4/N, or potential-free relay 101.8 in and 101.16 out (the position number is unclear in the photo: 317 is the electric heater in the legend) |
| 50, 51, 53, 55 | Outdoor, system flow, hot water lower, hot water top sensors | 118.5, 118.2, 114 and 113, each with COM |

The text says the unit comes with a condenser pump between the indoor and outdoor unit and a circulation pump for room heating, a three-way valve, an electric heater, a 180 litre water tank, a further 60 litre volume tank and an expansion vessel.

What this means for the candidates: only the condenser pump has a control signal in the manual. The other pump is switched on and off. So `07D0` word 16 fits a control percentage for the condenser pump, while the percentages in word 17 may be an internal or requested value rather than a pump speed. This is not settled. A hands-on check on 6 December found that the upper pump hums while the heat pump is at rest (word 16 = 30, word 17 = 50). A second check during hot water charging and during heating is still needed to say which physical pump is which.

The legend page also lists position 215 as a magnetic filter (the blue one on the return pipe in the photos), 308 as the condenser pump, 317 as the electric heater and 453 as the display and control in the indoor unit. The manual states that the flow through the outdoor unit's heat exchanger must be at least **12 litres per minute** for problem-free defrosting, and that the energy for a defrost is taken from the water volume in the heating system, so the radiator volume must meet the minimum for the outdoor unit size. That fits the condenser pump running high (about 80 %, word 16) during a defrost.

**More from the manual (photo cut off at the right and at the top, so some columns and the start of a sentence are missing):**

- Hot water, heating and cooling cannot be produced at the same time. Hot water production is prioritised over heating and cooling where possible. This matches the exclusive modes seen in the logs (hot water, heating, defrost never overlap).
- A warning about defrost with a hot water heater active in the system ends with "...defrost if the condenser's outgoing temperature falls below 16 °C". The first half of the sentence is not visible, so whether it stops, delays or limits the defrost is not stated here. Worth comparing with the condenser outlet temperature in the logged defrosts.
- Recommended minimum total water volume (iTec XT Total, Standard, Compact, Plus): 100 l for 10 kW and 140 l for 14 kW (more columns not visible). Recommended added volume for the Total EQ with the internal 60 litre tank: +40 l for 10 kW and +80 l for 14 kW.
- Recommended minimum flow through the outdoor unit heat exchanger: 12 l/min. Minimum pipe size between the indoor and outdoor unit: 28 mm.
