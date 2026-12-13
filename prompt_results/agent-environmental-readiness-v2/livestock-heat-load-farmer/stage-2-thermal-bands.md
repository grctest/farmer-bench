# Stage 2 - Thermal band detection

Goal: `thermalBandsForDay` and the `heatIntakeFactor` thresholds turn the day's `tMaxC`
into a heat-stress band the agent can act on.

## The published bands

`livestock-ration.ts#HEAT_BANDS`:

| Band | Threshold | Consumer |
|---|---|---|
| intake onset | 32 C | `heatIntakeFactor` starts sliding from 1 |
| intake floor | 38 C | intake bottoms at `HEAT_INTAKE_FLOOR` = 0.7 |
| health onset | 32 C | `thermalBandsForDay` adds 0.5 health penalty |
| mortality onset | 35 C | `thermalBandsForDay` adds 0.02/365 mortality + 1 health |
| humidity onset | 55% | humid heat adds to the health penalty |
| fertility onset | 27 C | `heatFertilityFactor` starts sliding |
| fertility floor | 38 C | fertility bottoms at `HEAT_FERTILITY_FLOOR` = 0.5 |
| heat danger THI | 80 | `livestock-depth.ts#HEAT_DANGER_THI`, `stressIsDangerous` |

## What works

- One shared implementation: `thermalBandsForDay` was moved out of the tick, and both the
  tick (`thermalReserveForHerd`) and shelter relief read the same bands.
- Humidity compounds the health penalty at 55/70/80% and deepens intake loss by
  0.05/0.15/0.25. A dry hot day keeps the legacy curve bit-for-bit.
- Cold bands remain in the same function (-20 C and -15 C), so a single call drives both
  legs.
- The THI danger read (`heatStressDanger`) is aligned with the live 32 C health band at
  moderate humidity, so a warning and the health loss agree.

## What is broken or missing

- The agent-facing warning starts at the THI danger threshold (~32 C at moderate
  humidity), while fertility already falls from 27 C (`heatFertilityFactor`). The
  observation therefore reports "safe" through the band where conception quietly drops.
  See HL-03 and HL-08.
- The intake band is a dry-bulb curve; humidity deepens it but the heat index used by the
  warning is a different formula (`heatStressIndex`). The two can disagree on a humid day
  by a few degrees.
- No band is published as a forecast readout per herd (only today's block and the
  layer/feedlot alert). The agent cannot see tomorrow's band for other species.

## Evidence

`src/farmbench/engine/livestock-ration.ts#HEAT_BANDS` (844-853),
`#heatIntakeFactor` (925-981), `#thermalBandsForDay` (1110-1156),
`src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI` (255),
`#heatStressIndex` (270-283), `#heatStressDanger` (295-297).
