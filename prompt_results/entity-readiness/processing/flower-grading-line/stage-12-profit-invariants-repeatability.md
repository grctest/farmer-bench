# Stage 12 — Profit, invariants and repeatability — flower grading line

**Stage verdict:** NOT VERIFIABLE (source-verified)

Source supports repeated seasons and persists batch/grade state, but no fixed-seed probe establishes line profitability.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| State persistence | `engine/postharvest.ts / value-added-processing.ts` | source-verified | PASS — lines/batches retained. |
| Night survival | `engine/labor-system.ts:691-692 / agronomy.ts:1581` | source-verified | PASS — night passes live. |
| Grade distribution persistence | `engine/flower-quality.ts` | source-verified | PASS — stored on lots. |
| Economics | `350,000¢ line / grade prices` | source-verified | NOT VERIFIABLE — no dispatcher probe. |

## Complete trace

1. Public loop: build grading line → cut/grade → cool/hold → assemble bouquet → sell by grade.
2. Ledger: capital, labour, energy and decay write-downs post once; premium balancing seam noted in PH-01 (postharvest pack).
3. Invariants: safe-integer quantities and unique ids hold before mutation.
4. Second season: lines and persisted grade state carry forward; no harness fault provable by source.
5. Economics: realised grade mix and cull rate require runtime; no reference profitability claimed.
6. Evidence: all rows source-verified; runtime not re-probed.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **profit invariants repeatability**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is FG-02 (Cooling/packing is not bound to the grading line) FG-04 (Packaged shelf-life/packaging helper has no live caller from the public tool). No runtime provider or full test suite was run.
