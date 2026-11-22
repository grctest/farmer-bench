# Stage 4 — Danger flags

The persona expects `stressIsDangerous` to flag threshold crossings before heat or cold losses land. The helper exists but is never invoked, and no other code publishes a pre-loss danger flag — the only thermal notice is an after-the-fact shelter confirmation.

## What works

- `stressIsDangerous(index, kind)` is defined at `src/farmbench/engine/livestock-depth.ts:253` with `kind === 'heat' ? index > 80 : index < 30` (`:253-259`) and re-exported from `src/farmbench/engine/livestock.ts:616`. As a pure predicate it is callable by any importer.
- The live simulation does apply *silent* danger consequences: `thermalBandsForDay` (`livestock-ration.ts:787-811`) returns `thermalMortality`/`thermalHealthPenalty`, and `thermalReserveForHerd` (`livestock-tick.ts:142,156-168`) folds them into herd head and health (`:467-471,805,824`). So a dangerous day is consequential — just never *flagged*.
- A notice code exists for one thermal event: `THERMAL_SHELTERED`, posted at `livestock-tick.ts:169-177` when `night && relief.relieved && relief.note !== null`.

## What is broken or missing for an AI agent

- **Zero callers.** The whole-tree `git grep` shows `stressIsDangerous` only at its definition (`livestock-depth.ts:253`) and re-export (`livestock.ts:616`). No tick, tool, or dispatcher route calls it; the danger flag never fires.
- **Thresholds are arbitrary and uncalibrated.** `> 80` for heat and `< 30` for cold are hard-coded with no derivation from observed losses, no catalog backing, and no published band names. Worse, they are inconsistent with the live bands: a `tMaxC` of 34 °C triggers a live health penalty (`thermalBandsForDay`: `>= 32`) while `heatStressIndex(34, 50) = 34 + 16.5 - 0.7 ≈ 50` would be "safe" under `> 80`.
- **The only notice is confirmation, not warning.** `THERMAL_SHELTERED` (`livestock-tick.ts:175`) fires only *after* a standing shelter has already reduced a penalty, and its message is about shelter relief, not about a dangerous index crossing. The agent learns nothing before damage lands.
- **No crossing detector or lead time.** Nothing compares today's index to tomorrow's forecast threshold; there is no "approaching danger" concept, so a warning could never arrive in time to change state.

## How to fix

- Wire `stressIsDangerous` into `thermalReserveForHerd` (`livestock-tick.ts:142`) on the computed index, and emit a bounded, deduplicated notice (e.g. `THERMAL_DANGER_HEAT` / `THERMAL_DANGER_COLD`) with the herd id, index, and threshold when the crossing is detected — before the nightly mortality fold.
- Recalibrate the heat/cold cutoffs against the live `thermalBandsForDay` thresholds (or replace both with one canonical index) so a flagged danger and an actual loss agree; publish the band names.
- Add a lead-time check using `forecastWeatherWithConfidence` (`tools/registry/observe.ts:412-493`) so a crossing on the next day surfaces an alert with `enablingTool: manage_livestock action=shelter`.
- Feed the new notice into a `thermalAlerts()` source in `buildObservation` (`observe.ts:936-966`) so it reaches the agent with the rest of the morning alerts.

## Evidence

Source-verified: `livestock-depth.ts:253-259`; `livestock.ts:616`; whole-tree `git grep` for the three spec symbols; `livestock-ration.ts:787-811`; `livestock-tick.ts:142,156-168,169-177,467-471,805,824`; `tools/registry/observe.ts:412-493`. Runtime probe unavailable (environment EIO), see folder README.

[[lat.md/livestock-systems#Welfare and husbandry]] [[lat.md/tools#Observations]]
