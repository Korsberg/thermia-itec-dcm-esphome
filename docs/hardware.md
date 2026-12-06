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
