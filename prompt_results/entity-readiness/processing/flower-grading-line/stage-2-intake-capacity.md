# Stage 2 — Intake and capacity — flower grading line

**Stage verdict:** PASS (source-verified)

`processHarvestLot` accepts only fresh flower bunches on the grading bench, bounded by daily capacity, with a source-lot id and unique graded output id.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Flower-only intake | `engine/postharvest.ts:418-421` | source-verified | PASS — NON_ORNAMENTAL_LOT. |
| Capacity bound | `engine/postharvest.ts:426-440` | source-verified | PASS — 300 kg/day counter. |
| Source recorded | `engine/postharvest.ts:476-505` | source-verified | PASS — graded id derived from source lot. |
| Caller label ignored | `tools/registry/crop-animal-expansion.ts:104-111` | source-verified | PASS — only lotId/lineId forwarded. |

## Complete trace

1. Public tool: `process_harvest_lot {lotId,lineId}`.
2. Handler guards: UNKNOWN_ID, NON_ORNAMENTAL_LOT, INVALID_QUANTITY, INVALID_UNIT, CAPACITY_EXCEEDED, INSUFFICIENT_FUNDS.
3. Engine: lotKg from `flowerBunchesToPounds`, capacity counter, graded lot with kept units.
4. Night: capacity counters age via `pruneProcessedDays` (7-day window, 3 retained keys).
5. Observation: status discloses capacity remaining and grade age.
6. Ledger: labour/utilities posted from published rates.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **intake capacity**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (FG-02 (Cooling/packing is not bound to the grading line) FG-04 (Packaged shelf-life/packaging helper has no live caller from the public tool)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
