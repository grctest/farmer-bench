# Stage 4 — Cooling and packing quality preservation — flower grading line

**Stage verdict:** PARTIAL (FG-02, FG-04) (source-verified)

`hold_flowers` preserves quality from a cooler, but the grading line does not stamp holding conditions and the `packaged` helper has no live caller.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cooling tool live | `tools/registry/storage.ts#holdFlowers:1039-1134` | source-verified | PASS — catalog temp/RH, caller args ignored. |
| Nightly decay | `engine/crop-quality.ts:1040-1049 via agronomy.ts:1581` | source-verified | PASS — advanceFlowerQuality live. |
| Bound to line | `engine/postharvest.ts:498-500` | source-verified | FAIL — FG-02: no holding stamp on graded lot. |
| Packaged helper | `engine/value-added-processing.ts:590,726-732` | source-verified | FAIL — FG-04: no live caller. |

## Complete trace

1. Public tool: `hold_flowers` (storage domain) is the cooling step; no packing tool exposes `packaged`.
2. Handler: hold_flowers ignores caller temp/RH/grade/price and uses the cooler structure's catalog setpoints.
3. Engine: quality decays from persisted holding conditions through `advanceStoredCropQuality` → `advanceFlowerQuality`.
4. Scheduler/Night: live via `agronomy.ts:1581`.
5. Observation: status shows flowerGrade/vaseLifeDaysRemaining/turgorPct/damagePct for flower finished lots.
6. Recovery: an uncooled lot can be held later; a cull cannot be upgraded by packing.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: FG-02, FG-04. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **cooling packing preservation**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is FG-02 (Cooling/packing is not bound to the grading line) FG-04 (Packaged shelf-life/packaging helper has no live caller from the public tool). No runtime provider or full test suite was run.
