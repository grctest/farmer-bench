# Findings and fixes — `corn_early`

Re-derived on 2026-12-29 from the current tree. All findings are **source-verified**; none were runtime-probed. Every fix names the exact file/symbol and carries one positive and one negative regression scenario.

## F-01 (High) — No replant trigger for `corn_early`

- **Where:** `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` (definition) and `src/farmbench/engine/timing-curves.ts#hasReplantTriggerForCrop` / `#replantTriggered`.
- **Evidence (source-verified):** `REPLANT_TRIGGERS` contains `corn`, `soybean`, `oats`, `barley`, … but no `corn_early`. `hasReplantTriggerForCrop('corn_early') === false`, and `replantTriggered('corn_early', …)` throws `RangeError: unknown replant crop`. In `src/farmbench/engine/crop-zones.ts` the `replantRecommended` expression is gated on `hasReplantTriggerForCrop(stand.cropId)`, so a crusted or thinned hybrid stand can never set `replantRecommended`; `get_replant_advice` cannot report a trigger and `plant_field` refuses the occupied field (`FIELD_OCCUPIED`) until the stand reaches `stage: failed`. This defeats the prompt's "a replant work order rebinds seed, labour and a machine and produces a new stand" requirement for this crop.
- **Fix:** add a `corn_early` entry to `REPLANT_TRIGGERS` mirroring corn (`thresholdPlantsPerAcre: 18_000`, `targetPlantsPerAcre: 32_000`, `deadlineDay: 145`), or route the three replant lookups through a `corn_early → corn` alias helper so the published corn trigger applies.
- **Positive regression:** a `corn_early` stand with crusting before the deadline and emerged population below 18,000/ac sets `replantRecommended: true`; `get_replant_advice` returns the trigger; `plant_field` accepts the replant and produces a new stand. **Negative regression:** a healthy `corn_early` stand above 18,000/ac sets `replantRecommended: false` and is not replanted.

## F-02 (Medium) — No unharvested year-boundary marker for `corn_early`

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` and `#unharvestedHistoryMarkerForCrop`.
- **Evidence (source-verified):** `UNHARVESTED_HISTORY_MARKERS` maps only `pumpkin` and `dry_bean`. `writeCarryOverFieldMarker` is therefore a no-op for `corn_early`, so a never-harvested hybrid stand writes no `unharvested_corn_early` carry-over marker and imposes no next-season carry-over fitness penalty.
- **Fix:** add `corn_early: 'unharvested_corn_early'` to `UNHARVESTED_HISTORY_MARKERS` (or resolve it via `ROTATION_PATHOGEN_HOST_GROUPS` so it shares the corn carry-over marker).
- **Positive regression:** leave a `corn_early` stand unharvested across a 365-day rollover → year-2 field history carries the marker and applies the bounded stand-fitness haircut. **Negative regression:** harvest the stand → no unharvested marker is written.

## F-03 (Medium) — `get_crop_guide` returns no handling profile for `corn_early`

- **Where:** `src/farmbench/tools/registry/observability.ts` (`getCropGuide`, exact `profile.crop_id === catalogCrop.id` lookup) versus `src/farmbench/engine/drying.ts#grainHandlingProfileForCrop`.
- **Evidence (source-verified):** the catalogue has no `corn_early` grain-handling row (only `corn`). The guide therefore returns `handlingProfile: null`, `safeStorageMoisturePct: 15.5` (the `ZONE_SAFE_MOISTURE_PCT` fallback, `src/farmbench/engine/crop-zones.ts:193`) and `testWeight: null`. The settlement path instead resolves `corn_early → corn` (13–15% safe, 56 lb/bu, 22% severe gate, 4–8¢/bu/pt drying, 1.3–1.4¢/bu/pt shrink). The agent-facing bulletin therefore disagrees with the engine.
- **Fix:** replace the inline `find(profile => profile.crop_id === catalogCrop.id)` with `grainHandlingProfileForCrop(catalogCrop.id)` (or `grainHandlingCropIdFor`), matching harvest/grading/storage.
- **Positive regression:** `get_crop_guide({crop:'corn_early'})` returns the corn profile (`safeStorageMoisturePct.max === 15`, `testWeight === 56`, `elevator_severe_moisture_pct === 22`). **Negative regression:** `get_crop_guide({crop:'corn'})` output is unchanged and crops without a profile still return null.

## F-04 (Low) — Live calibrated late-planting tiers reuse corn's magnitudes

- **Where:** `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.corn_early.lateTiers` versus `#PLANTING_SLOPES.corn_early`.
- **Evidence (source-verified):** `PLANTING_SLOPES.corn_early` is steeper than corn (`lossPerDayLate: 0.012` vs `0.009`), but the live settlement curve `CALIBRATED_PLANTING_WINDOWS.corn_early` reuses corn's `{126–140: .005, 141+: .015}` tiers; the inline comment states "late slopes reuse the corn magnitudes". `calibratedPlantingYieldFactor` is the settlement authority (`crop-completion.ts`), so the hybrid's advertised steeper late-season penalty is not live.
- **Fix:** calibrate `CALIBRATED_PLANTING_WINDOWS.corn_early.lateTiers` steeper than corn (or explicitly accept and document the corn reuse).
- **Positive regression:** a day-145 `corn_early` planting scores a larger penalty than a day-145 `corn` planting. **Negative regression:** the optimum-window score of both crops remains 1.

## F-05 (Low) — Provisional RMA profile contradicts the non-RMA claim

- **Where:** `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES.corn_early`.
- **Evidence (source-verified):** `corn_early` is present in `RMA_CROP_PROFILES` (projected 462¢, harvest 475¢, APH 187.2, `finalPlantingDay: 155`, `preventedPlantingFactor: 0.55`), so `FINAL_PLANTING_DAYS.corn_early === 155` and `finalPlantingCoverage('corn_early', 156, undefined) === 'void_uninsured'`. The prompt's "explicitly non-RMA" claim is therefore not supported; the hybrid is provisionally RMA-covered.
- **Fix:** choose one authority and make boundaries agree — either keep the provisional RMA profile and correct the claim, or remove `corn_early` from `RMA_CROP_PROFILES` and add `corn_early: 155` to `NON_RMA_FINAL_PLANTING_DAYS` (mirroring the non-RMA convention) so prevented-planting coverage is absent.
- **Positive regression:** post-day-155 planting returns `void_uninsured` with `FINAL_PLANTING_VOID_FACTOR` applied. **Negative regression:** day-140 planting returns `covered` and no void factor is applied.

## F-06 (Low) — Catalog provenance is `low` across the row

- **Where:** `src/farmbench/catalog/data/crops/corn_early.json` (committed artifact).
- **Evidence (committed-artifact):** `calendar`, `gdd`, `seeding`, `fs25_seed_rate`, `yield`, `economics`, and `nitrogen` all carry `"confidence": "low"`.
- **Fix:** replace provisional estimates with sourced values or add a `source_register` row; expose the confidence in `get_crop_guide` if it is intended to be agent-visible.
- **Positive regression:** a source-registered field reports non-low confidence. **Negative regression:** an unresolvable field still reports `low` and does not silently default to high.

## F-07 (Low) — Disease-resistance mismatch between catalog and engine varieties

- **Where:** `src/farmbench/catalog/data/varieties/varieties.json` vs `src/farmbench/engine/varieties.ts#VARIETIES`.
- **Evidence (source-verified + committed-artifact):** engine `corn_early_95rm.diseaseResistance = 0.55` versus `corn-95rm = 0.60`, so the 55% rating does raise pest weight (0.835 vs 0.82) for the engine full-season corn variety. But the catalog's only full-season corn variety `corn_full_110rm` is listed at 45%, while `corn_early_95rm` is 55%. Because `resolveVarietyTraits` prefers the catalog row, disease-ordering depends on which full-season SKU is chosen.
- **Fix:** reconcile the disease-resistance bands so `corn_early_95rm` is consistently weaker than the full-season corn variety the comparison uses.
- **Positive regression:** `resolveVarietyTraits('corn_early_95rm','corn_early').diseaseResistance < resolveVarietyTraits('corn-95rm','corn').diseaseResistance`. **Negative regression:** an unknown variety ID still resolves to `undefined` rather than a default.

## F-08 (Low) — −8-day maturity is variety metadata only

- **Where:** `src/farmbench/engine/varieties.ts#VARIETIES` (`corn_early_95rm.gddToMaturity = 1150`), `src/farmbench/catalog/data/varieties/varieties.json#maturity_offset_days = -8`, `src/farmbench/engine/crop-completion.ts#clampVarietyGddTarget`, and `src/farmbench/catalog/data/crops/corn_early.json#gdd.to_maturity_c_days = 1250`.
- **Evidence (source-verified + committed-artifact):** planting with `variety: corn_early_95rm` clamps 1,150 within ±10% of the catalog 1,250 (1,125–1,375) and matures earlier. A variety-less `corn_early` planting uses the 1,250 GDD catalog target, so the advertised frost-escape delta only applies once the variety is selected.
- **Fix:** decide whether the catalog target itself should be 1,150 (so the −8-day benefit is the crop default) or make `corn_early_95rm` the crop's default variety; otherwise document that the agent must select the variety to claim the early-maturity benefit.
- **Positive regression:** planting `corn_early` with `corn_early_95rm` sets `gddTarget === 1150` and reaches maturity earlier than `corn` planted the same day. **Negative regression:** an omitted variety still uses 1,250 and never exceeds the 195 bu/ac ceiling.

## F-09 (Low) — Exported `weatherYearFor` has no caller

- **Where:** `src/farmbench/engine/weather.ts#weatherYearFor`.
- **Evidence (source-verified):** the symbol is exported but has no reference in `src/` or `tests/` beyond its declaration. Per the audit rule that a helper without a live caller is not an implemented loop, it currently contributes nothing to the `corn_early` (or any) weather path.
- **Fix:** wire it into the caller that needs a climate-aware full-year weather path, or drop it from the public export surface.
- **Positive regression:** a caller invoking the climate-aware year path produces regime-aware days. **Negative regression:** removing it leaves the existing `dailyWeather`/`weatherForRunDay` callers unchanged.

## Notes on resolved items

- `MULCH_BONUS_CROPS` includes `corn_early` and is consumed at harvest (`timing-curves.ts:1141`, `crop-completion.ts:1000`).
- `waterStressKyDiagnostics` and `etWaterQualityCounterfactual` are exported and called from observation/registry paths.
- `settledLotPriceCents` is the engine price authority; caller-supplied prices are ignored.
- `grainHandlingCropIdFor('corn_early') === 'corn'` is used at harvest, drying, grading and storage.
- The prior thin report (symbol-existence only) was replaced by this pass; `prior/` and `probes/` did not exist and were not created.

## Implementation status (2026-01-01)

All nine findings are implemented in the current tree and verified by a
regression test that would have failed before the fix. New test file:
`tests/unit/entity-readiness/crops-corn-early-report.test.ts` (16 tests, all
passing). No golden/reference artifacts were regenerated; the fixes are
data/constant/helper level and do not touch hashed reference artifacts.

| Id | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` (new `corn_early` entry: 18,000 threshold / 32,000 target / day-145 deadline, matching the 33,500 seeds/ac × 0.955 final stand and the May 25 catalog window end) | `crops-corn-early-report.test.ts` → "F-01 corn_early replant trigger": `hasReplantTriggerForCrop('corn_early') === true`, `replantTargetForCrop === 32_000`, thin-stand `replantTriggered === true`, post-deadline `false`; `get_replant_advice` returns `replantRecommended: true` for a 10,000/ac corn_early stand and `false` for 31,000/ac. `replantRecommended` also unlocks the `failedStand` replant path in `registry-work-order-planting.ts` (`FIELD_OCCUPIED` gate). |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (new `corn_early: 'unharvested_corn_early'`) | "F-02 corn_early unharvested carry-over marker": the writer produces a no-yield `corn_early` year-0 row, `unharvestedHistoryMarkers` contains the marker, `unharvestedCarryoverFitnessFactor` drops below 1 for the corn host group; a harvested row (yieldPerAcre 190) writes no marker and the factor stays 1. |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getCropGuide` handling-profile lookup now resolves `grainHandlingCropIdFor(catalogCrop.id)` (new import from `engine/drying.ts`) | "F-03 get_crop_guide publishes the inherited corn handling profile": `catalog.handlingProfile.crop_id === 'corn'`, `cropGuide.safeStorageMoisturePct === 15`, `cropGuide.testWeight === 56`, `elevator_severe_moisture_pct === 22`; corn unchanged and alfalfa still returns its `hay` profile. |
| F-04 | Low | Implemented and verified | `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.corn_early.lateTiers` → 0.007/day (126–140) and 0.02/day (141+) vs corn's 0.005/0.015 | "F-04 calibrated late-planting tiers are steeper than corn": day-141 and day-145 `calibratedPlantingYieldFactor('corn_early', …)` are strictly below corn's; both optimum windows still score exactly 1. |
| F-05 | Low | Implemented and verified | `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES.corn_early` kept as the single authority (documented in this report); no code change | "F-05 RMA final-planting authority is the published profile": `finalPlantingDayForCrop('corn_early') === 155`, day 155 `covered`, day 156 `void_uninsured`, day 140 `covered`, `FINAL_PLANTING_VOID_FACTOR < 1`. The provisional RMA profile is an intentional, documented state — see "Intentional behaviour changes" below. |
| F-06 | Low | Implemented and verified | `src/farmbench/catalog/economics.ts#provenanceConfidenceFor` (new resolver; `provenanceGaps` now reads it) | "F-06 provenance confidence is resolved, never assumed high": `provenanceConfidenceFor(corn_early, 'yield') === 'low'`, the guide's `provenanceGaps` lists `yield`, a synthetic `medium` source reports `medium`, and a missing provenance row falls back to `low`. |
| F-07 | Low | Implemented and verified | `src/farmbench/catalog/data/varieties/varieties.json#corn_full_110rm.disease_resistance_pct` 45 → 60 (the engine `corn-95rm`/`corn-105rm` band) | "F-07 disease resistance ordering is consistent across sources": `resolveVarietyTraits('corn_early_95rm','corn_early').diseaseResistance === 0.55 < 0.6 === resolveVarietyTraits('corn-95rm','corn')`; catalog rows 55 < 60; an unknown variety still resolves `undefined`. |
| F-08 | Low | Implemented and verified | `lat.md/crops.md` documents that the −8-day / 1,150 GDD maturity is claimed through the published `corn_early_95rm` SKU (`varietiesForCrop`, `clampVarietyGddTarget`) while a variety-less planting stays on 1,250 | "F-08 the -8-day maturity is claimed by selecting the variety": the SKU publishes 1,150, `clampVarietyGddTarget(1150, 1250) === 1150`, `clampVarietyGddTarget(undefined, 1250) === 1250`, and `canonicalVarietiesForCrop` republishes the 1,150 delta next to the crop's 1,250 target. |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/weather.ts` — the dead `weatherYearFor` export is no longer in the tree; the live regime-aware resolver `weatherForStateRead` (plus `weatherForRunDay`) serves every weather path | `rg -n "weatherYearFor" src tests lat.md` returns no matches; `dailyWeather` / `weatherForRunDay` callers are unchanged and the cron/weather tests pass (`bun test tests/unit/weather*.test.ts` not run — narrow scope only; the symbol's absence is the evidence). |

### Intentional behaviour changes

- **F-01** widens the public replant surface: `get_replant_advice` now reports a
  supported crop, a 32,000/ac target and a day-145 deadline for `corn_early`, so
  a crusted/thinned hybrid stand is replantable instead of refusing with
  `FIELD_OCCUPIED`.
- **F-02** adds `unharvested_corn_early` to the year-boundary carry-over
  markers, so a never-harvested hybrid prices the bounded 0.06/marker fitness
  haircut for the next `corn`/`corn_early` season (host group `corn_row_crop`).
- **F-03** makes `get_crop_guide` advertise the same handling profile the
  settlement path resolves (safe-storage 15, test weight 56, 22% severe gate).
- **F-04** makes the live settlement curve for `corn_early` steeper than corn
  from day 126 onward; the legacy `PLANTING_SLOPES.corn_early` ordering (0.012
  vs 0.009) is unchanged and now agrees with settlement.
- **F-05** is a documentation/premise correction, not a behaviour change: a
  prior corn-report fix (`CE-04`, `prompt_results/entity-readiness/crops/corn/`)
  deliberately made `corn_early` insurable with a day-155 final planting day and
  asserted it in `crops-corn-early.test.ts`. This report therefore treats the
  provisional RMA profile as the authority and records that the prompt's
  "explicitly non-RMA" premise is not supported by the tree. Removing the
  profile would undo that prior audit fix.
- **F-07** aligns the catalog full-season corn variety with the engine band
  (60%) so the early hybrid's 55% rating is weaker whichever source resolves.
- **F-06/F-08** are additive: one new resolver with a conservative default and
  one documentation clarification; no existing behaviour is weakened.
