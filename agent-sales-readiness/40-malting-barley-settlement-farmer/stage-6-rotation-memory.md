# Stage 6 — Rotation memory

The persona's management levers do persist into observable state: nitrogen rate and growth stage are written on an barley field, rotation history feeds the stand's daily quality product, and stored lots age at night. What fails is the malting-specific view of that memory — no field or lot read exposes the recorded protein prediction or the quality index that `maltingBarleyQuality` uses, and no fixed-seed counterfactual shows a rotation/nitrogen decision changing malting cash.

## What works

- `applyFertilizerWorkOrder` writes `field.proteinInputs` with `nitrogenRateLbAc`, `growthStageAtApplication`, soil N and a computed `proteinPct` for barley nitrogen products (`src/farmbench/engine/crop-operations.ts:184-205,261-280`); `numberArg`-free source of truth is the work order's `effectData`. [[lat.md/crops#Nutrients and fertilizer]]
- Split-N timing and incorporation are simulated (`crop-operations.ts:180-214`) and their efficacy reaches soil N and the protein prediction, so late/top-dress N is not cosmetic.
- Rotation memory is live: `refinedRotationQualityFactor(field.fieldHistory, cropId)` feeds `managementQuality` in the agronomy quality fold (`src/farmbench/engine/agronomy.ts:1340-1358`), with `ROTATION_INTERVAL_YEARS` at `src/farmbench/engine/crop-quality.ts:470`; this rolls into `stand.cumulativeQuality`, one of `maltingBarleyQuality`'s inputs. [[lat.md/crops#Crop quality and rotation memory]]
- Stored lots are aged nightly by `advanceStoredCropQuality` (`agronomy.ts:1392-1395`; `crop-quality.ts:410-456`), which reduces quantity/value and regrades grain, so holding a malting lot has a real cost.
- `get_field_status` exposes `fieldHistory` (last four crops), `cropQuality`, soil N and stage (`src/farmbench/tools/registry/observability.ts:186-235`); `get_malting_n_guidance` recomputes the same protein curve from current soil N (`observability.ts:1182-1238`). [[lat.md/tool-catalog#Observation and memory]]

## What is broken or missing for an AI agent

- `field.proteinInputs` and `stand.cumulativeQuality` are not in the `get_field_status` rows (`observability.ts:186-235`) nor in `FieldObservation` (`src/farmbench/engine/observe.ts:209`), so the agent cannot read back the N→protein decision it made or the quality that will gate malting acceptance.
- The rotation factor is generic management quality, not a barley-specific malting memory; `refinedRotationQualityFactor` is shared by all crops (`agronomy.ts:1340-1346`) and there is no documented malting rotation band in [[lat.md/catalog-domains]].
- `get_malting_n_guidance` is explicitly read-only (`observability.ts:1161-1163`); it recommends a rate but applies none, and the response surface assumes `soilNSupplyLbAc` that the agent must obtain from `get_field_status`'s rounded soil N. A seed-lot germination of `null` only points at `order_input` (`:1235-1237`), not at a guaranteed in-spec seed purchase.
- No committed fixed-seed result isolates nitrogen/timing → protein → malting premium → cash: `tests/unit/engine/nutrient-credits-quality.test.ts:265-284` and `tests/unit/engine/planting-establishment.test.ts:607-664` stop at the quality/grade, and `tests/unit/tools/wave-b-premiums.test.ts:137-220` stages finished lots.

## How to fix

- Add `proteinInputs` (rate, stage, predicted protein) and `cumulativeQuality` / `maltingAccepted` to `get_field_status` and `FieldObservation`, populated from the same state the harvest settlement reads.
- Publish a barley rotation/malting band in the catalog docs and expose the `refinedRotationQualityFactor` value per field so a tight-rotation penalty is visible before harvest.
- Add a seeded counterfactual driver that plants barley at restrained vs excess N on the same seed and asserts both the lot protein/grade delta and the final cash delta from `settle_specialty_contract`.

## Evidence

Source-verified: `crop-operations.ts:180-214,261-280`; `agronomy.ts:1340-1358,1392-1395`; `crop-quality.ts:410-456,470`; `observability.ts:186-235,1161-1163,1182-1238`; `observe.ts:209`; `tests/unit/engine/nutrient-credits-quality.test.ts:265-284`; `tests/unit/engine/planting-establishment.test.ts:607-664`. Probe: no barley was planted in the seed-1 run (folder README).
