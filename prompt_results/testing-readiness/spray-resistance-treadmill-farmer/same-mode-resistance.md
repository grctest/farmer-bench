# Path 1 — Same-mode resistance

**Verdict: Partial.** Repeated spraying does degrade efficacy in the live simulation, but the mechanism is a flat `sprayApplications × 0.05` proxy, not the named mode-of-action resistance helpers the prompt points at.

## Design intent

`lat.md/precision-agronomy.md#Pest pressure` says `projectResistanceTrajectory` "compounds same-mode spray resistance across seasons". `lat.md/compliance-trade.md#Application label checks` presents `resistanceFactorAfterSpray` and `RESISTANCE_SAME_MODE_TRIP` as live herbicide-resistance penalties. `lat.md/crop-operations.md#Interventions` and `lat.md/crops.md#Yield and harvest` tie spray efficacy to pest quality and yield.

## What the code actually does

- `src/farmbench/engine/pests.ts:552` `projectResistanceTrajectory` loops `resistanceFactorAfterSpray` across seasons and has **no caller** anywhere in `src/` outside itself/tests/barrels. `src/farmbench/engine/pests.ts:338` `pestTreatmentDecision` is called only by scout advice at `src/farmbench/tools/registry/field-work.ts:1298`; `economicThresholdPressure` (`:387`) and `diseaseInfectionPressure` (`:259`) are projection helpers without live callers.
- `src/farmbench/engine/application-constraints.ts:1195` `RESISTANCE_SAME_MODE_TRIP = 2` and `:1206` `resistanceFactorAfterSpray` are called only by `projectResistanceTrajectory` and by the **realism-only** zone path `src/farmbench/engine/spatial-nutrients-spray-health.ts:725-749` (`resistanceByMoa` on zones). The standard whole-field spray settlement never writes `resistanceByMoa`.
- The actual standard-path degradation is in `src/farmbench/engine/agronomy.ts:811`: `fieldPestQuality(..., Math.min(0.5, (field.sprayApplications ?? 0) * 0.05), ...)`. Inside `fieldPestQuality` (`agronomy.ts:247-294`), `efficacy = max(0.5, 1 − sprayResistance)` and, for a recently-sprayed field, `reset = floor + (ceiling − floor) × efficacy` with floor 0.55 / ceiling 1.0 (outbreak: 0.3/0.85). A weed-seedbank penalty `0.2 × seedbank` is then subtracted.
- `src/farmbench/engine/crop-operations.ts:605-609` counts an extra pass when under-dosing or low efficacy: `sprayApplications + 1 + resistancePasses`. So each low-efficacy spray advances the proxy by 0.10, reaching the 0.5 cap after ~10 sprays under `standard`.

## Measured outcomes (seed 1)

- `probe-mechanics.ts`: 8 label-rate `herbicide-broadleaf` sprays on `F-001` over days 2–9 drove `sprayApplications` 2→4→6→8→10→12 (2 per completed spray because efficacy < 0.85), `weedSeedbank` 0.15→0.671, `herbicideCarryover` 0→1.0, `plant_back_interval`/`annual_rate_exceeded` warnings.
- `probe-outcome.ts`: 52 spray work orders over 365 days → `sprayApplications = 78`, efficacy proxy `min(0.5, 78 × 0.05) = 0.5` (capped). `fieldPestQuality` reset ≈ `0.55 + 0.45 × 0.5 = 0.775`, minus `0.2 × 1.0` seedbank ≈ **0.575** controlled quality for a continuously-sprayed field.
- Harvest: treadmill **760 bu** vs no-spray **891 bu** (−14.7%) for the same planted crop.

## Cross-relevance

`agent-readiness-v2/precision-agronomy-farmer/findings-and-fixes.md` **PA-9** already records "pest thresholds/resistance advisory-only; spray booking ungated; trajectory helpers dead" and its `stage-5-targeted-intervention.md` traces the same dead `projectResistanceTrajectory`/`economicThresholdPressure`. This audit confirms PA-9 still holds in the current tree and adds the measured standard-path proxy. `agent-readiness-v2/crops-only-farmer/stage-4-tending.md` lists resistance as "implemented"; that is true only for the flat proxy.

## Fix direction (prose only)

Wire `resistanceFactorAfterSpray` into `applySprayWorkOrderCore` keyed by `productMode(effectData.productId)` on a bounded `field.resistanceByMoa` seam (mirroring the realism path), feed `scoutingVisibleResistance` into scouting, and have `fieldPestQuality` consume that factor instead of `sprayApplications × 0.05`. Keep `RESISTANCE_SAME_MODE_TRIP` and all resistance constants unchanged; add a regression asserting same-mode streaks degrade efficacy while rotation does not. Alternatively, rename the proxy honestly in `lat.md/precision-agronomy.md`.
