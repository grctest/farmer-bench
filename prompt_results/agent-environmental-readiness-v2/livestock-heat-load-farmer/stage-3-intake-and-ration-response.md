# Stage 3 — Intake and ration response

**Verdict: Fully ready.** Heat-adjusted intake is applied on every tick with real tMax and flows into gain, milk/yield and health settlement.

## What works

- `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` (`livestock-ration.ts:727-731`) slides intake from 1.0 (<32 °C) to 0.7 (≥38 °C); it is called from `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` at `livestock-husbandry.ts:387-407` with the day’s `weatherForRunDay` tMax.
- The resulting `gainMultiplier` and `yieldMultiplier` are consumed in the live tick: production per head is scaled by `discipline.yieldMultiplier` (`livestock-tick.ts:962-979`, `livestock-tick-helpers.ts:501-518`) and gain is scaled by `discipline.gainMultiplier` at `livestock-tick.ts:1022-1039` → `finalizeHerdTick`.
- Sheep with an active shear get half the intake loss back (`SHEAR_HEAT_RECOVERY_SHARE`, `livestock-husbandry.ts:393-400`), so a real heat mitigation lever exists for wool sheep.
- Thermal health penalty from stage 2 reaches `stressLoad`, `healthPct` and condition drift (`livestock-tick.ts:1010-1015`, `livestock.ts#conditionDrift` at `livestock.ts:274`).

## What is broken / missing for an agent

- The heat intake cut is only signalled through a free-text notice string pushed into `discipline.notices` (`livestock-husbandry.ts:403-407`), and those notices are copied only at Night and capped at three (`livestock-husbandry.ts:417`, `livestock-tick.ts:564-575`). Morning/afternoon intake cuts are silent to a notice-only agent, though `weather`/`herds` remain readable.
- `heatIntakeFactor` has no NAV/price calibration band; the 0.95→0.70 curve is a provisional estimate, so an agent cannot predict the cash value of a mitigation.

## How to fix

- Emit a structured `HEAT_INTAKE_CUT` notice (tMax, factor) in any phase, and add a published calibration band for the intake curve.

## Citations

`lat.md/livestock-systems#Nutrition and growth`; `lat.md/nutrient-herd-detail#Body condition and hazards`; `src/farmbench/engine/livestock-ration.ts:727-731`; `src/farmbench/engine/livestock-husbandry.ts:387-407,417`; `src/farmbench/engine/livestock-tick.ts:962-979,1010-1039,564-575`; `src/farmbench/engine/livestock-tick-helpers.ts:501-518`.
