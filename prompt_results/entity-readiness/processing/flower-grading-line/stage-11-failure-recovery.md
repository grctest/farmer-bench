# Stage 11 — Failure modes and recovery — flower grading line

**Stage verdict:** PASS (FG-01 resolved) (source-verified)

All enumerated guards reproduce from source with specific, non-destructive codes; cull sale is rejected at premium outlets.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Insufficient cash/capacity | `engine/postharvest.ts:435-455` | source-verified | PASS — specific codes. |
| Wrong crop | `engine/postharvest.ts:418-421` | source-verified | PASS — NON_ORNAMENTAL_LOT. |
| Caller grade/price | `tools/registry/*` | source-verified | PASS — ignored keys. |
| Warm/skipped cool | `engine/crop-quality.ts:1040-1049` | source-verified | PASS — quality decays, no free upgrade. |
| Bouquet without inputs | `engine/value-added-processing.ts:698-700` | source-verified | PASS — NO_PROVENANCE. |
| Rejected cull sale | `market-channels.ts:536-551 / markets-specialty.ts:1151-1173` | source-verified | PASS — UNACCEPTED_GRADE. |

## Complete trace

1. Public tools: all build/process/hold/sell tools.
2. Every rejection returns the incoming state unchanged.
3. Retry: acquire cooler capacity, re-grade from persisted quality, supply input bunch, or use the cull disposal channel.
4. Night: expired lots are rejected with EXPIRED_PRODUCT.
5. Observability: specific codes with data and enabling tools.
6. Invariants: no cash mint, duplicate lot, cull upgrade or stranded bunch from a rejected call.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **failure recovery**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (FG-02 (Cooling/packing is not bound to the grading line) FG-04 (Packaged shelf-life/packaging helper has no live caller from the public tool)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
