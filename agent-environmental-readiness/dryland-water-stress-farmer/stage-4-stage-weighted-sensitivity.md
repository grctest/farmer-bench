# Stage 4 — Stage-weighted sensitivity

The pivotal question: is the ET deficit converted to yield loss through a stage-weighted Ky factor rather than one flat drought penalty? **No, not for a rainfed operation.** The stage-weighted machinery is fully implemented and unit-tested, but its **only** production entry point is explicitly gated to irrigated stands. A dryland farm that never irrigates gets a single flat, stage-blind legacy penalty. This is the central break in the persona's loop. [[lat.md/crops#Yield and harvest]]

## What works

- The stage-weighted Ky table and math are real and correctly specified: `WATER_STRESS_KY` (`src/farmbench/engine/yield.ts#WATER_STRESS_KY:118-125`) gives corn `{ overall: 1.3, V6_V12: 0.4, VT_R1: 1.5, R2_R5: 0.8 }`, soybean `{ overall: 0.85, R1_R2: 0.5, R3_R5: 1.1 }`, small grain `{ overall: 1.0, boot_anthesis: 1.3 }`, potato `{ overall: 1.1, tuber_initiation_bulking: 1.25 }`. The doc formula `1 − Y/Ym = Ky(1 − ETa/ETm)` is implemented in `etDeficitYieldFactor` (`:190-206`), with stage mapping in `waterStressStageFor` (`:152-173`) and crop mapping in `waterStressCropIdFor` (`:130-149`). [[lat.md/crops#Yield and harvest]]
- These symbols are genuinely imported into `agronomy.ts` (`:85-95`), so this is not pure dead code — it is **gated** code, which is a more precise finding.
- For stands that *do* have an irrigation event that year, the overlay fires: `etWaterQualityFactor` (`:98-124`) returns `min(legacyWaterQuality, etDeficitYieldFactor(...))` (`:115-123`), i.e. the stage-weighted deficit can only make matters worse than the legacy factor, never better.
- The legacy rainfed fallback is also real: `soil.ts#waterStress:438-445` returns a bounded 0..1 index, and `1 − waterStress` is used as `legacyWaterQuality` (`agronomy.ts:1127`). [[lat.md/crops#Soil]]

## What is broken or missing for an AI agent

- **F-01 — the irrigation gate disables the entire stage-weighted tech tree for rainfed farms.** `etWaterQualityFactor` begins with `if (!input.irrigated || wsCrop === undefined || !Number.isFinite(input.etPotentialMm) || input.etPotentialMm <= 0) return input.legacyWaterQuality;` (`agronomy.ts:107-114`). The only production call (`:1124-1135`) computes `irrigated` as `(state.water?.irrigationEvents ?? []).some(event => event.fieldId === field.id && event.yearIndex === context.completedClock.yearIndex)` (`:1130-1134`). A persona that deliberately excludes irrigation therefore has `irrigated === false` on every tick, and `WATER_STRESS_KY`, `kyForCropStage`, `waterStressStageFor` and `etDeficitYieldFactor` **are never executed** — despite the deficit being computed at `:1128-1129`. `waterStressCropIdFor` is called at `:106` but only to fall through the guard.
- **F-02 — the live rainfed penalty is flat and stage-blind.** `soil.ts#waterStress:438-445` is `1 − (waterMm − wiltingPoint)/(fieldCapacity − wiltingPoint)` clamped to [0,1]. The same soil-water fraction produces the same yield debit on `vegetative` and `flowering` days. There is no `waterStressStageFor` call on the rainfed path. A flowering-time dry spell (Ky 1.5) is therefore priced identically to a vegetative one (Ky 0.4) — the persona's specific edge is unrepresented.
- **F-02b — only a per-crop weight, not a per-stage Ky, reaches settlement.** The legacy factor is folded by `dailyQualityProduct` (`phenology.ts#dailyQualityProduct:341-379`) with `CROP_STRESS_WEIGHTS` (`:393-411`), e.g. corn water weight `0.22`, soybean `0.19`. That weighting is constant across stages and is a different model from `WATER_STRESS_KY`'s stage multipliers. [[lat.md/crops#Yield and harvest]]
- **F-07 — duplicate symbol.** `yield.ts#waterStressFactor:40-45` and its alias `waterStress` (`:103`) are exported only through public barrels (`public/engine.ts:900-901`, `public/engine-production.ts:61,117`) and have no production caller. The live rainfed path uses `soil.ts#waterStress` instead. Two "water stress" abstractions exist; only one is live, and it is the wrong one for this lens.

## How to fix

1. Remove the `!input.irrigated` early return in `etWaterQualityFactor` (`agronomy.ts:107-108`) so the stage-weighted Ky overlay applies to every stand with a measured ET deficit. Keep irrigation as a separate water-supply effect on ETa, not as a precondition for pricing drought.
2. Guarantee monotonicity with the legacy factor for rainfed stands too (the `Math.min` at `:115-123` already does this), so existing non-drought runs stay bit-identical.
3. Pass a stage-aware ETm (crop coefficient × `et0`) into the function so the deficit is relative to *crop* demand at the current stage, not reference ET.
4. Retire or route the duplicate `yield.ts#waterStressFactor` alias so there is one canonical water-stress abstraction, and add a seeded test comparing corn `flowering` vs `vegetative` waterQuality under the same soil moisture (expect a larger loss at flowering).

## Evidence

Source-verified: `yield.ts:40-45,103,118-125,130-173,176-206`; `agronomy.ts:85-95,98-124,1124-1135`; `soil.ts:438-445`; `phenology.ts:341-379,393-411`; `public/engine.ts:900-901`; `public/engine-production.ts:61,117`. Runtime seeded probe unavailable (environment EIO), see folder README.
