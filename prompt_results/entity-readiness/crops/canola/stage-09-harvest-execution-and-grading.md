# Stage 09 - Harvest execution and quality grading (canola)

**Stage question:** Does a real harvest require a canola-capable header on a calibrated combine, apply combine loss/cracked grain/rock ingestion, persist an oilseed grade and dockage on an integer bushel lot bounded by 60 bu/ac, reconcile nutrient export and roll back rejected work?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field full; zone reduced) | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass (`BIN_FULL`, specific rejection codes) | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | N/A (execution stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Grain header scope includes canola | `src/farmbench/catalog/data/equipment.json:799` (`grain_header_20ft`) | source-verified | present |
| `headerCoversCrop` checks scope membership | `src/farmbench/engine/machinery.ts:967-972` | source-verified | live |
| `checkMachineConfigure` | `src/farmbench/tools/registry/machinery-configure.ts` | source-verified | live |
| `combineLossFromSettings` | `src/farmbench/engine/harvest.ts:355` | source-verified | live |
| `crackedGrainDockPct` / `applyCombineLoss` | `src/farmbench/engine/harvest.ts` (`CombineLossOutcome`, `hasCombineLossApplied`) | source-verified | live |
| `headerMismatchOutcome` | `src/farmbench/engine/harvest.ts:454` | source-verified | live |
| `rockIngestionOutcome` | `src/farmbench/engine/harvest.ts:517` | source-verified | live |
| `harvestToInventory` | `src/farmbench/engine/harvest.ts:811` | source-verified | live |
| Whole-field quantity | `src/farmbench/engine/crop-completion-harvest.ts:1312-1320` | source-verified | live |
| Oilseed test-weight band uses the 50 lb/bu profile | `src/farmbench/engine/crop-quality.ts:2720-2740` | source-verified | whole-field |
| `BIN_FULL` returns a resumable order | `src/farmbench/engine/crop-completion-harvest.ts:445-470` | source-verified | present |
| Zone lot id (no year) | `src/farmbench/engine/crop-zones.ts:1126` | source-verified | collision risk |

## End-to-end trace

`harvest_field` -> header coverage + combine settings validation -> machine/operator binding -> `applyCropWorkOrderCompletion` -> `harvestQualityOverlay` -> `harvestToInventory` -> `settleCropNutrientsAtHarvest` -> ledger/field history.

## Source-verified specifics

- Integer quantities: `harvestToInventory` rounds and rejects non-safe integers (`harvest.ts:846-852`); the canola lot is in bushels (`crop-completion-harvest.ts:1331`, stand unit `bu`).
- A header mismatch docks 18% loss plus 5% dockage (`harvest.ts:437-440`).
- The lot is bounded indirectly by `yieldPotential` from the 60 bu/ac ceiling, with no explicit post-multiplier clamp.

## Gaps

- CAN-03: the zoned path persists the `54 + 6 x quality` grain default test weight rather than the canola 50 lb/bu oilseed profile.
- CAN-01: no combine loss and no nutrient settlement on the zoned path.
- CAN-02: repeat-crop zoned lot ids collide.
- No explicit 60 bu/ac ceiling clamp (Low, shared with sunflower SUF-09).
