# Stage 6 — Caller-proof pricing at every outlet — flower grading line

**Stage verdict:** PASS (FG-01 resolved) (source-verified)

All outlets compute price from persisted grade/line state; cull is barred from florist outlets and has a dedicated disposal channel.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Register price | `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:195-203` | source-verified | PASS — processed_* only. |
| Grade discounts | `engine/grade-discounts.ts:61-64 + market-sale-paths.ts:128-141` | source-verified | PASS — a>b>c. |
| Cull guard | `engine/direct-channels.ts:54-80 + market-channels.ts:536-551` | source-verified | PASS — FG-01 resolved. |
| Caller price keys | `market-channels.ts:691-699 / markets.ts:704-706` | source-verified | PASS — echoed ignored. |
| Standing bands | `market-channels.ts:928-947` | source-verified | PASS — price moves within published premium band. |

## Complete trace

1. Public tools: `sell_direct`, `sell_product`, specialty florist programmes.
2. Price authority: engine register plus persisted grade; no caller price argument is read.
3. Gates: cull rejected at non-cull channel with `UNACCEPTED_GRADE`; gate codes for withdrawal/expiry.
4. Observation: status discloses register price; realised price channel-derived.
5. Ledger: cash posts once per sale; buyer standing records.
6. Invariants: no caller can relabel a cull or set a price.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **caller proof pricing**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (FG-02 (Cooling/packing is not bound to the grading line) FG-04 (Packaged shelf-life/packaging helper has no live caller from the public tool)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
