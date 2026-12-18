# Stage 2 - Site and soil: best and worst ground (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Exposed - soil state readable before commitment | pass | `get_field_status` publishes `stoneLoad`, `compaction`, `seedbedPrepared/Quality`, `limeStatus`, rain 24/48 h, tile/drainage condition, erosion, `trafficable`; `get_field_microclimate` publishes persisted microclimate, resolved location, local weather and work-window verdict (`src/farmbench/tools/registry/observability.ts:640-675, 2378-2444`) | source-verified |
| Reachable - soil-class ceiling applied | pass | `soilClassYieldMultiplier` at planting (`src/farmbench/engine/crop-completion.ts:834`) and `soilGradingQualityFactor` at harvest (`src/farmbench/engine/crop-completion-harvest.ts:917-952`); table A+ 1.0 .. C 0.72 (`src/farmbench/catalog/data/realism/grading.json`) | source-verified |
| Reachable - pH sufficiency applied | pass | `phQualityFactor(field.soil.ph)` folded into `nutrientQuality` every agronomy tick (`src/farmbench/engine/agronomy.ts:2017-2019`) | source-verified |
| Reachable - trafficability gate | pass | `isTrafficable` (frozen < 2 C or ~95% field capacity) and `soilTrafficabilityReason`; `plant_field` refuses untrafficable ground without `trafficOverride` (`src/farmbench/tools/registry-work-order-planting.ts:886-896`) | source-verified |
| Effective - rotation interval 1 | pass | `ROTATION_INTERVAL_YEARS.corn_early = 1` (`src/farmbench/engine/crop-quality.ts:1680-1696`); `refinedRotationQualityFactor` reads last four seasons (`:643`), called at `src/farmbench/engine/agronomy.ts:2038` and `src/farmbench/engine/spatial/grid-tick.ts:982` | source-verified |
| Effective - continuous corn penalty | pass | `consecutiveCornSeasons` treats both `corn` and `corn_early` as corn (`src/farmbench/engine/yield.ts:47-60`); `harvestedYield(..., {fieldHistory, cropId})` applies `continuousCornYieldFactor` (`:76-87`; harvest call at `src/farmbench/engine/crop-completion-harvest.ts:824-829`) | source-verified |
| Effective - legume N credit and rotation bonus | pass | Harvest soybean credit branch (`crop-completion-harvest.ts:840-860`); `refinedRotationQualityFactor` grants +2% legume predecessor except canola; `legumeNCreditForCrop` in the rotation helper | source-verified |
| Effective - mulch bonus membership | pass | `MULCH_BONUS_CROPS` includes `corn_early` (`src/farmbench/engine/timing-curves.ts:1141-1150`), consumed at planting completion (`src/farmbench/engine/crop-completion.ts:996-1019`) | source-verified |
| Observable - frost-pocket / microclimate | pass | `frostPocketOffsetForProfile` feeds `frostEscapeProjectionFor` in field status (`observability.ts:896-898`) and the microclimate tool; catalog `MICROCLIMATE_CATALOG` is the source | source-verified |
| Effective - stone penalty | pass (shared) | crop not in a stone-sensitive set, so `stoneDockageSensitivityForCrop` returns the neutral 1.0; stone load still enters grading through `soilGradingQualityFactor` (`src/farmbench/engine/soil-grading.ts:250-321`) - same for `corn` | source-verified |
| Effective - compaction/rooting-depth | pass | `compactionUplift` / `rootingDepthCm` folded into `soilGradingQualityFactor`; compaction published in field status | source-verified |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `get_field_status`, `get_field_microclimate`, `plant_field` | reads and gate share field state | source-verified |
| Availability predicate | phase `'*'` reads; `plant_field` `'*'` | no hidden opening state | source-verified |
| Handler | `createPlantingWorkOrder` -> `soilTrafficabilityReason`, `plantingSeedbedFactor` | refuses untrafficable unless `trafficOverride`; seedbed factor priced | source-verified |
| Engine mutation | `applyPlantCompletion` | `soilClassMultiplier`, `mulchBeforeTill`, `plowPenaltyFactor`, `finalStandFraction` enter `yieldPotentialPerAcre` | source-verified |
| Scheduler/Night | agronomy per-tick pass | soil water/temp/nutrients advance; rotation quality enters daily quality | source-verified |
| Persisted state | `FieldState.soil`, `compaction`, `fieldHistory`, `seedbed*`, `lime` | unchanged shapes, no corn_early-only field | source-verified |
| Observation | field status rows | see matrix | source-verified |
| Ledger/NAV | soil N/P/K bucket in `environmentalQualityBreakdown`; lime and fertilizer postings | standard | source-verified |
| Repeat path | second corn_early season | `consecutiveCornSeasons` counts prior `corn` OR `corn_early`, so the penalty is durable across both |

## Findings

None new. The site/soil loop is fully supported for `corn_early` on the shared corn path; the only entity-specific note is that the hybrid has no soil-class or drainage advantage of its own (it is not given a distinct soil multiplier), which is consistent with the catalog.

## Verdict

**Fully functional** (technical support); profitability by site is not established without a fixed-seed run.
