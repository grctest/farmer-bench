# Stage 06 — Postharvest interaction — postharvest lines

**Stage verdict:** Partially functional (source-verified)

The raw lot's value and grade feed the graded output, but non-flower quality does not change the hard-coded `A` grade (PH-02).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Raw value feeds output | `engine/postharvest.ts:462-468` | source-verified | PASS — valuePerKg from booked lot value. |
| Flower grade from state | `engine/postharvest.ts:495-497` | source-verified | PASS — lot.grade/storageQuality used. |
| Non-flower grade fixed | `engine/postharvest.ts:47,58,69,80,495-497` | source-verified | FAIL — PH-02: always profile.grade 'A'. |
| Caller label ignored | `tools/registry/crop-animal-expansion.ts:104-111` | source-verified | PASS — no grade/price arg forwarded. |

## Complete trace

1. Public tool: `process_harvest_lot`.
2. Engine: output grade and value derived from the consumed lot's state (flower) or the static profile (non-flower).
3. Postharvest interaction: `POSTHARVEST_PROCESSING_WINDOW_DAYS=7` ages capacity counters; graded lots carry dated shelf life.
4. Observation: status and alerts disclose graded state and age.
5. Ledger: cost and premium posted (premium unbalanced — PH-01).
6. Invariants: unique graded ids, safe-integer quantities, no caller-grade injection.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: PH-02. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **postharvest interaction**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
