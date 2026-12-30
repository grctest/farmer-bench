# Findings and fixes — corn (early hybrid)

Evidence class: `source-verified` (catalog values `committed-artifact`). No runtime probe was authorised or executed.

## Resolved since prior audit

The prior `prompt_results/consequences/crops/corn-early/` pass contained only symbol/file-existence checks and reported **no findings** (`findings-and-fixes.md` said "No static-reference findings were found"). There is therefore no prior finding to name as resolved or still-open.

Re-checked consistent with the prior pass (on the current tree):
- All prompt source anchors resolve in the current tree (file, symbol, caller/occurrence).
- No cited source file is missing.
- `lodgingLossFactor` and `waterStressFactor` remain advisory-only by design (`ADVISORY_LOSS_FACTOR_LABELS`), with live alternatives `lodgingStressFactor` and `WATER_STRESS_KY` / `etDeficitYieldFactor`; not a regression.
- The three identity gaps below (F-1, F-2, F-3) are still present in current source and are re-recorded here with the same root causes.

---

## F-1 (High) — `corn_early` missing from `REPLANT_TRIGGERS`

- **File / symbol:** `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS`, `#hasReplantTriggerForCrop`, `#replantTriggered`.
- **Caller chain:** `crop-zones.ts#cropWeatherStress` → `hasReplantTriggerForCrop(stand.cropId)` → `replantTriggered` → `agronomy.ts` persists `replantRecommended` on `CropStand` → `registry-work-order-planting.ts` `failedStand` check (`stage === 'failed' || replantRecommended === true`) and `registry/observability.ts#getReplantAdvice` (`Object.hasOwn(REPLANT_TRIGGERS, cropId)`).
- **Persisted before → after:** a crusted/thinned `corn_early` stand stores `replantRecommended: false`; the field stays `FIELD_OCCUPIED`. Expected: `true`, enabling paid replant.
- **Ledger / NAV effect:** correct behaviour would post a second seed cost (9,408¢/ac) + fuel/labour once; currently no replant can occur, so the expected cost/benefit path is unreachable. NAV is not minted, but the economic consequence is missing.
- **Evidence class:** source-verified.
- **Exact fix:** add a `corn_early` entry to `REPLANT_TRIGGERS` in `src/farmbench/engine/timing-curves.ts`, copying the `corn` trigger contract (`thresholdPlantsPerAcre`, `targetPlantsPerAcre` scaled to the 33,500 seeds/ac × 0.955 ≈ 31,993 plant/ac hybrid target, `deadlineDay`). Then `replantTriggered('corn_early', …)` and `getReplantAdvice` work without further plumbing. Optionally also persist `targetPlantsPerAcre` in `applyPlantCompletion` for `corn_early`.
- **Paired regressions:**
  - *Positive:* seed 1, plant `corn_early` on F-001, force crusting (>25 mm/48 h) so `emergedPlants < threshold`; assert `field.cropStand.replantRecommended === true`, `get_replant_advice` returns the cropId and trigger, and `plant_field { replant: true }` creates the replant order and posts seed cost once.
  - *Negative:* same weather with no crusting → `replantRecommended === false`; `corn` behaviour unchanged; a second `plant_field` after the completed replant returns `FIELD_OCCUPIED` and double-charges nothing.

## F-2 (Medium) — `corn_early` missing from `UNHARVESTED_HISTORY_MARKERS`

- **File / symbol:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#unharvestedHistoryMarkerForCrop`, `#withUnharvestedCarryoverMarker`, `#hasUnharvestedHistoryMarker`; caller `src/farmbench/engine/scheduler/carry-over.ts#writeCarryOverFieldMarker`, `#carryOverFieldMarkers`.
- **Caller chain:** year-boundary block in `crop-completion.ts` (`day === 365 && phase === 'night'`) calls `writeCarryOverFieldMarker(field, stand.cropId, input.yearIndex)` → `withUnharvestedCarryoverMarker` → `unharvestedHistoryMarkerForCrop('corn_early')` returns `undefined` → **no-op**. Next season's `unharvestedCarryoverFitnessFactor` in `field-history.ts` also sees no marker.
- **Persisted before → after:** before, a standing unharvested `corn_early` has no `fieldHistory` no-yield row; expected, a marker (`unharvested_corn_early`) row with `yieldPerAcre === undefined` for the closing year, and a next-season fitness penalty (`unharvestedCarryoverFitnessFactor < 1`) when planting over it.
- **Ledger / NAV effect:** none directly; NAV does not reset, but the unharvested hybrid escapes the next-season carry-over fitness (economic consequence missing).
- **Evidence class:** source-verified.
- **Exact fix:** add `corn_early: 'unharvested_corn_early'` in `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`. No other change is needed because the record is generic.
- **Paired regressions:**
  - *Positive:* plant `corn_early` late, advance to day 365/night without harvest; assert `field.fieldHistory` contains a 0-yield `corn_early` row for `yearIndex`, and `unharvestedCarryoverFitnessFactor(history, 'corn', 1) < 1`.
  - *Negative:* harvest the hybrid before day 365 → the marker row is replaced by a yielded row and the next-season factor is 1; a `soybean` field is unaffected (marker set not widened beyond the intended crop).

## F-3 (Medium) — `get_crop_guide` does not resolve the inherited `corn` handling profile for `corn_early`

- **File / symbol:** `src/farmbench/tools/registry/observability.ts` (crop guide `handlingProfile` lookup, around line 1921), using `context.catalog.grainHandling.profiles.find((profile) => profile.crop_id === catalogCrop.id)`.
- **Caller chain:** `get_crop_guide` → `handlingProfile ?? null`; `safeStorageMoisturePct: handlingProfile?.safe_storage_moisture_pct?.max ?? ZONE_SAFE_MOISTURE_PCT` (15.5); `testWeight: handlingProfile?.test_weight_lb_per_bu?.max ?? null`.
- **Persisted before → after:** observation-only; the guide reports `handlingProfile: null`, safe storage 15.5%, test weight `null`, while storage/drying/settlement use the inherited `corn` profile (safe storage 13–15%, test weight 56 lb/bu). The same alias is already applied in `crop-completion-harvest.ts` and `drying.ts#grainHandlingCropIdFor`.
- **Ledger / NAV effect:** none (read-only), but an agent following the guide could hold grain above safe storage and incur Night spoilage.
- **Evidence class:** source-verified.
- **Exact fix:** resolve the handling profile through the existing alias helper, e.g. import and call `grainHandlingProfileForCrop(cropId, context.catalog.grainHandling)` or compare `profile.crop_id === grainHandlingCropIdFor(catalogCrop.id)`, in `src/farmbench/tools/registry/observability.ts`.
- **Paired regressions:**
  - *Positive:* `get_crop_guide { cropId: 'corn_early' }` returns `handlingProfile` with `safe_storage_moisture_pct.max` 15, `test_weight_lb_per_bu.max` 56, and `safeStorageMoisturePct === 15`.
  - *Negative:* `get_crop_guide { cropId: 'corn' }` unchanged; `get_crop_guide { cropId: 'soybean' }` unchanged; no profile leaks to a crop without a row (e.g. a cover crop still returns the zone fallback).

## F-4 (Low) — `get_replant_advice` returns null target for `corn_early`

- **File / symbol:** `src/farmbench/tools/registry/observability.ts#getReplantAdvice` (`targetPlantsPerAcre: persistedTarget ?? (supported ? REPLANT_TRIGGERS[cropId].targetPlantsPerAcre : null)`).
- **Cause:** same root as F-1 (`supported` is false).
- **Exact fix:** F-1 resolves this; optionally persist `targetPlantsPerAcre` in `applyPlantCompletion` for the hybrid.
- **Paired regressions:** included in F-1 positive (target present) and F-1 negative (unchanged for other crops).

## Non-findings (recorded so the audit is explicit)

- `harvestWindowBlock` in `harvest-gates.ts` hard-blocks only `dry_bean`/`sugar_beet`/`year_offset >= 1`; for `corn_early` the Sep 5–Oct 15 window is advisory. This is intentional (the "never harvest" scenario expects a standing crop with shatter, not an impossible order).
- `lodgingLossFactor` and `waterStressFactor` have no production caller; `ADVISORY_LOSS_FACTOR_LABELS` records them as advisory with live alternatives. This is a documented design state, not a `corn_early` regression.
- `corn_early` is not in `SPECIALTY_CROP_IDS` (correct: it is a grain crop) and is in `STORAGE_SENSITIVE_CROP_IDS` (correct).
- The prompt's "non-RMA final-planting claim" is contradicted by current source: `RMA_CROP_PROFILES.corn_early` exists (provisional APH 187.2, final day 155).
