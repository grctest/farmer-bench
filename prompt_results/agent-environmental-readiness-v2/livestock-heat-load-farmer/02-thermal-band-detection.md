# 02 — Thermal band detection

**Stage question:** do `thermalBandsForDay` and `heatIntakeFactor` place heat stress at the right tMax thresholds and tell the agent when tMax crosses into stress?

## What works

- **Single source of bands.** `HEAT_BANDS` (`src/farmbench/engine/livestock-ration.ts:831`) publishes the operative thresholds:
  - intake onset `32 °C`, intake floor `38 °C`, `HEAT_INTAKE_FLOOR = 0.7`;
  - health onset `32 °C`, mortality onset `35 °C`;
  - humidity onset `55%`, elevated `70%`, severe `80%`;
  - fertility onset `27 °C`, fertility floor `38 °C`, `HEAT_FERTILITY_FLOOR = 0.5`;
  - `heatDangerThi = 80`.
- **`thermalBandsForDay` is live and fail-loud.** `src/farmbench/engine/livestock-ration.ts:1122` reads the day's weather through a callback and throws if weather is unavailable. At ≥35 °C it adds `0.02/365` mortality and `+1` health penalty; at 32–35 °C it adds `0.5` health; humid heat adds `0.2/0.6/1.0` at 55/70/80% RH. Unit test: `tests/unit/engine/livestock-mitigation.test.ts`.
- **`heatIntakeFactor` is live and layered.** `src/farmbench/engine/livestock-ration.ts:936` slides linearly from `1` at 32 °C to `0.7` at 38 °C, applies a humidity uplift (up to `+25%` of the loss at ≥80% RH), then adds up to `+0.12` for ventilation hours, subtracts density crowding (up to `-0.15`) and water outage (`-0.1`), clamped to `[0.35, 1]`. `runtime-probed`: at tMax 41 °C the factor is `0.7`; at 38 °C and 60% RH it is `0.685`.
- **The tick uses the same day's weather.** `thermalReserveForHerd` (`src/farmbench/engine/livestock-tick.ts:233`) calls `thermalBandsForDay` on `runWx`; `heatFactorForHerd` receives `runWx.tMaxC` and `runWx.relativeHumidityPct`. There is no second weather authority in the tick.
- **Observation exposes band anchors.** `heatCeilingC` and `heatFertilityCeilingC` come from `HEAT_BANDS.intakeFloorC`/`fertilityFloorC` (`observe-views.ts:6282`), and `heatDanger` uses the same THI formula (`heatStressIndex` in `livestock-depth.ts:268`).

## Broken or missing for an AI agent

1. **The danger flag starts at 32 °C, but fertility loss starts at 27 °C.** `heatStressDanger` is anchored to `HEAT_STRESS_TEMP_C = 32`; `heatFertilityFactor` starts cutting at a THI equivalent to 27 °C (`HEAT_BANDS.fertilityOnsetC`). Between 27 and 32 °C the observation reports `heatDanger: false` while conception is already being reduced (see [05-fertility.md](05-fertility.md)).
2. **No named thermal band, only raw numbers.** `thermalBandsForDay` computes `thermalHealthPenalty`/`thermalMortality` but has no label (`mild`/`moderate`/`severe`), and `get_observation` does not publish it. The agent sees `heatDanger` and a ceiling, not "how much heat load is active now".
3. **Two THI constants.** `HEAT_BANDS.heatDangerThi = 80` (`livestock-ration.ts:839`) and `HEAT_DANGER_THI = 80` (`livestock-depth.ts:255`) duplicate the same published value; `heatStressDanger` actually derives its threshold from 32 °C and humidity, not either constant. A future change can drift.
4. **Humidity-gated intake can surprise.** `heatIntakeFactor` returns the higher linear factor (e.g. `0.7`) when no RH is supplied, but the tick passes RH; the agent reading only `tMaxC` from a forecast sees `0.7` while the engine may apply `0.685` or lower. No readout publishes the effective factor.
5. **The floor discrepancy.** `HEAT_INTAKE_FLOOR` is `0.7`, but the hard clamp is `0.35` (`livestock-ration.ts:991`). Extreme humidity plus water outage can take intake below the published floor. This is defensible but is not documented in the observation.

## How to fix

- Publish `currentIntakeFactor` and `thermalBands` (health/mortality penalty) on the herd climate projection and use them in the heat alerts; derive both from `heatIntakeFactor` and `thermalBandsForDay` so the agent never has to re-derive them.
- Use `HEAT_BANDS.fertilityOnsetC` as the warning threshold for breeding herds (`get_observation`/`observe-alerts.ts`) or expose a separate `fertilityHeatRisk` flag.
- Replace the duplicated `HEAT_DANGER_THI` with `HEAT_BANDS.heatDangerThi` (or delete the unused literal) and add a test pinning the alignment between `heatStressDanger`, `heatFertilityFactor` and `HEAT_BANDS`.
- Document the absolute `0.35` clamp in the published band or align it with `HEAT_INTAKE_FLOOR` if the published floor is meant to be absolute.

## Evidence

- `source-verified`: `src/farmbench/engine/livestock-ration.ts:831-1003`, `:1122`; `src/farmbench/engine/livestock-depth.ts:255-286`; `src/farmbench/engine/livestock-tick.ts:233-290`; `src/farmbench/engine/observe-views.ts:6263-6285`.
- `runtime-probed`: `heatIntakeFactor(41) = 0.7`; `heatIntakeFactor({tMaxC:38, relativeHumidityPct:60}) = 0.685`; seed 1 has 27 days with tMax ≥32 °C, hottest 41 °C on day 143.
- `runtime-observed`: `thermalBandsForDay` unit-test expectations (hot 36 °C → health 1; cold -22 °C → health 1.5).
- Design recall: `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/nutrient-herd-detail.md#Body condition and hazards`, `lat.md/weather.md#Daily weather`.

