# Stage 5 — The bouquet value-added option — flower grading line

**Stage verdict:** PASS (source-verified)

`PROCESSING_LINES.bouquet` is a priced, reachable value-added line; caller grade/price keys are ignored at batch time.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Bouquet profile | `engine/value-added-processing.ts:146-158` | source-verified | PASS — 1,800,000¢/4,200¢ per kg. |
| Build/process | `tools/registry/value-added-processing.ts:20-87` | source-verified | PASS — build_processing_line/process_value_added_batch. |
| Caller price ignored | `tools/registry/value-added-processing.ts:70-83` | source-verified | PASS — ignoredArgs. |
| No free mint | `engine/value-added-processing.ts:698-705` | source-verified | PASS — NO_PROVENANCE + posted cost. |

## Complete trace

1. Public tools: `build_processing_line {kind:'bouquet'}`, `process_value_added_batch`.
2. Registration: valueAddedToolEntries orders 144.2/145.2.
3. Availability: requires an owned bouquet line and a flower bunch lot.
4. Engine: consumes raw lot, posts labour/energy, mints `processed_bouquet` lot at engine register price.
5. Observation: status exposes register price and flower quality fields.
6. Ledger: posted once; output value = consumed value + cost.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **bouquet option**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (FG-02 (Cooling/packing is not bound to the grading line) FG-04 (Packaged shelf-life/packaging helper has no live caller from the public tool)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
