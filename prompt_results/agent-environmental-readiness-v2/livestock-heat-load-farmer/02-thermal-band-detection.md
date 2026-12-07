# Stage 2 — Thermal band detection

Do `thermalBandsForDay` and the `heatIntakeFactor` thresholds detect when tMax crosses into heat stress?

## What works

- `HEAT_BANDS` (`src/farmbench/engine/livestock-ration.ts:844-851`) is the single published band table: intake onset 32 °C, intake floor 38 °C, health onset 32 °C, mortality onset 35 °C, fertility onset 27 °C, fertility floor 38 °C, plus humidity bands. `HEAT_INTAKE_FLOOR = 0.7` and `HEAT_FERTILITY_FLOOR = 0.5`.
- `heatIntakeFactor` (`livestock-ration.ts:925-981`) slides linearly 1.0 → 0.7 between 32 and 38 °C, deepens with humidity (uplift 0.05/0.15/0.25 at the onset/elevated/severe RH bands), and is improved by airflow and worsened by crowding or no water. It is bounded to 0.35-1.
- `thermalBandsForDay` (`livestock-ration.ts:1110-1156`) returns `tMaxC`, `tMinC`, `thermalMortality` and `thermalHealthPenalty`, with humid heat adding health load on the same day band and cold bands at -15 / -20 °C.
- The tick calls it once per herd with the run weather (`src/farmbench/engine/livestock-tick.ts:236-240`), so bands are derived from the same `runWx` used elsewhere in the tick.

## What is missing or weak

- `heatIntakeFactor` and `thermalBandsForDay` encode overlapping but not identical thresholds (intake onset 32, mortality onset 35, health onset 32) with no shared helper; a change to one band does not automatically move the other. `HEAT_BANDS` is shared, which mitigates this, but the humidity uplift in `heatIntakeFactor` is separate from the humidity health load in `thermalBandsForDay` (`:1130-1143`).
- The bands are function-of-tMax only at day level; there is no per-field microclimate input here (heat is herd-level, which is correct scope, but the agent cannot ask "what is this herd's tMax under its shelter" as a single read).

## Evidence

- `src/farmbench/engine/livestock-ration.ts:844` (`HEAT_BANDS`)
- `src/farmbench/engine/livestock-ration.ts:925` (`heatIntakeFactor`)
- `src/farmbench/engine/livestock-ration.ts:1110` (`thermalBandsForDay`)
- `src/farmbench/engine/livestock-tick.ts:236`
