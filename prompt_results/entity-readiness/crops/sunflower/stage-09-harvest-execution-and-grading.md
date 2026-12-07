# Stage 09 - Harvest execution and quality grading (sunflower)

**Stage question:** Does a real harvest require a sunflower-capable header on a calibrated combine, apply combine loss/cracked grain/rock ingestion, persist an oilseed grade and dockage on an integer pound lot bounded by 2,200 lb/ac, reconcile nutrient export and roll back rejected work?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field full; zone reduced) | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass (BIN_FULL and rejection codes are resumable) | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | N/A (execution stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Corn header scope includes sunflower | `src/farmbench/catalog/data/equipment.json` (`corn_header_8row` crop_scope `['corn','corn_early','sorghum','sunflower']`) | source-verified | present |
| `headerCoversCrop` checks scope membership | `src/farmbench/engine/machinery.ts:967-972` | source-verified | live |
| `checkMachineConfigure` | `src/farmbench/tools/registry/machinery-configure.ts` | source-verified | live |
| `combineLossFromSettings` | `src/farmbench/engine/harvest.ts:355` | source-verified | live |
| `crackedGrainDockPct` / `applyCombineLoss` | `src/farmbench/engine/harvest.ts` (`CombineLossOutcome.crackedGrainPct`, `hasCombineLossApplied`) | source-verified | live |
| `headerMismatchOutcome` | `src/farmbench/engine/harvest.ts:454` | source-verified | live |
| `rockIngestionOutcome` | `src/farmbench/engine/harvest.ts:517` | source-verified | live |
| `harvestToInventory` mints the lot | `src/farmbench/engine/harvest.ts:811` | source-verified | live |
| Whole-field quantity = harvestedYield x acres x factors | `src/farmbench/engine/crop-completion-harvest.ts:1312-1320` | source-verified | live |
| Oilseed test-weight band 28-32 | `src/farmbench/engine/crop-quality.ts:2720-2740` | source-verified | whole-field |
| BIN_FULL returns a resumable order | `src/farmbench/engine/crop-completion-harvest.ts:445-470` | source-verified | source-verified |
| Zone lot id (no year) | `src/farmbench/engine/crop-zones.ts:1126` | source-verified | collision risk |

## End-to-end trace

`harvest_field` -> work-order validation (header coverage, combine settings in `COMBINE_SETTING_WINDOWS`) -> machine/operator binding -> `applyCropWorkOrderCompletion` -> `harvestQualityOverlay` (grade, moisture, test weight, disease, shatter, bird) -> `harvestToInventory` -> `settleCropNutrientsAtHarvest` -> `postLedgerEntry`/field history.

## Source-verified specifics

- Integer quantities: `harvestToInventory` rounds the harvested quantity and rejects non-safe integers (`harvest.ts:846-852`); the lot unit is the stand unit (`crop-completion-harvest.ts:1331`), i.e. `lb` for sunflower.
- A header mismatch docks 18% loss plus 5% dockage (`harvest.ts:437-440`) rather than silently passing.
- The lot is bounded indirectly by `yieldPotential` using `catalogMaxYield = crop.yield_ceiling.quantity` (`crop-completion.ts:1038-1045`), but there is no explicit post-multiplier clamp to 2,200 lb/ac.

## Gaps

- SUF-05: the zoned path calls `harvestZone` without a test weight, so it persists `54 + 6 x quality` (a grain default) on an oilseed sunflower lot instead of a 28-32 lb/bu value.
- SUF-01: the zoned path passes no combine loss and no nutrient settlement.
- SUF-02: `L-${field}-${zone}-${crop}` repeats if the same crop is harvested on the same zone in a later year.
- SUF-09: no explicit ceiling clamp on the final lot quantity.
