# Stage 6 — Rainfast (weather-spray-stop-breaches farmer)

## Design intent

`lat.md/compliance-trade.md#Application label checks` and `lat.md/weather.md#Field weather` intend a rainfree interval after application to preserve efficacy; rain inside the interval should revoke control and force rework.

## Exposed / reachable / functional — helper live, signal synthetic

- `rainfastMet(hoursSinceRain, requiredHours)` (`src/farmbench/engine/application-constraints.ts#rainfastMet:134-140`) is a real comparison, called inside `checkApplicationLabel` at `:359-364` and in the full violation scan at `:1109`. Product labels publish 2–6 hour bands (`:522-578`).
- `checkApplicationLabel` is genuinely wired into work-order creation through `applySprayLabelChecks` (`tools/work-order-label-checks.ts:166`) → `registry-work-orders.ts:1125`; a rainfast miss produces a `spray_rainfast` violation/warning (`:177-187`, violation-kind mapping at `:30-31`).

## Broken / missing for an AI agent — core gap

- The `hoursSinceRain` input is **synthetic**: `weather.precipMm > 0 ? 0 : 48` (`tools/work-order-label-checks.ts:110` for whole-field and `:280` for zones). It uses only today's regional weather; a label requiring 6 dry hours is satisfied by any non-rainy day, and no historical rain is consulted. The `rainfastMet` helper is live but fed a value that cannot represent "rained 3 hours after spraying".
- There is **no post-spray rain tracking or efficacy revoke**. `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField:5-23` derives efficacy only from stock (sprayer hygiene, residue) and has no rainfall accumulator; no night pass emits a `SPRAY_RAINFAST_BROKEN` notice or forces a rework order. `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:226-227`) excludes `RAINFAST`, so even a detected miss books the job.
- No tool surfaces a rainfast countdown for a recently sprayed field; `get_spray_stop_status` covers pre-job stop cutoffs only.

## How to fix

Persist `lastSprayTick` plus post-application rainfall ticks on the field seam (`lat.md/state-seams`), compute real elapsed dry hours and feed them to `applySprayLabelChecks` in place of `:110`/`:280`. In the agronomy Night pass, when rain lands inside `label.rainfastHours`, break the field's efficacy factor, emit `SPRAY_RAINFAST_BROKEN` with `enablingTool:'spray_field'`, and require/benefit a rework pass. Add `rainfastRemainingHours` to `get_spray_stop_status`/`get_field_status` and a seed-locked rework counterfactual.
