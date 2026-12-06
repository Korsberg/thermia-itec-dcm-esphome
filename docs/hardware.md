# Inside the indoor unit (Total EQ)

Notes from photos taken inside the indoor unit on 6 December 2026. They give the hardware behind some of the register candidates. Nothing here is a register finding by itself; where it affects a candidate this is said explicitly.

## Circulation pumps

Two identical **Grundfos UPM2 25-75 180** pumps, 230 V, 50/60 Hz, type plate marked **PWM**. Plate values: 0.54 A and 70 W at maximum, 0.04 A and 3 W at minimum.

- A PWM-controlled pump is speed controlled in per cent. This fits reading `07D0` words 16 and 17 as pump percentages (see [registers.md](registers.md)).
- Each pump draws 70 W at most, so the pumps are a small part of the electrical power compared with the compressor and the electric heater.
- The pipe diagram on the sticker inside the unit shows one pump on the main line and one pump on a branch with a three-way valve (with a coil symbol) and the electric heater. This hints that the extra circulation pump (word 17) belongs to the branch with the heater and valve, which agrees with it standing still during hot water charging. The photos do not show which physical pump is word 16 and which is word 17, so both stay candidates.

## Electric heater

A black insulated cylinder with a sticker "Leakage test date 2023-05-08", 400/230 V and a serial number. It is wired from the three-phase terminals (L1, L2, L3, N, PE). A single three-phase energy meter on the supply therefore measures the compressor and the heater together. The kW rating on the sticker is partly hidden in the photo and is not stated here.

## Vessels

- A built-in **60 litre** volume (buffer) vessel behind the pumps, matching the datasheet and the TANK row (`07D0` word 9) described in [registers.md](registers.md).
- A red **Winkelmann ROM 12** expansion vessel, 12 litres, made 27/2023, maximum 3 bar.

## Terminal sticker

The wiring sticker shows the mains supply (L1, L2, L3, N, PE), the **outdoor sensor** (50), the **outdoor unit communication** (5) with BUS_A and BUS_B and CN80.1 and CN80.2 with fuses F1 to F4, and a **flow guard** (71). The flow guard is a switch, not a flow meter. The sensor named "condenser pump flow" in this project is therefore most likely the pump speed in per cent, not a flow in litres per minute.
