# Stage 08 — Failure modes and recovery — Freezing line

**Stage verdict:** Fully functional (source-verified)

All six enumerated guards reproduce from source and return specific, non-destructive codes before any cash or lot mutation.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Insufficient raw lot | `engine/value-added-processing.ts:597-598,611` | source-verified | PASS — `UNKNOWN_ID`/`INVALID_QUANTITY`. |
| Six-line cap | `engine/value-added-processing.ts:522-524` | source-verified | PASS — `RECORD_CAP_EXCEEDED` before ledger. |
| Caller-supplied price | `market-channels.ts:691-699 / markets.ts:704-706` | source-verified | PASS — keys echoed in `ignoredArgs`. |
| Stale lot | `engine/value-added-processing.ts:841-846 / market-channels.ts:660-674` | source-verified | PASS — `EXPIRED_PRODUCT`. |
| Blocked lien sale | `market-channels.ts:593-609 / markets.ts:147-150` | source-verified | PASS — `SALE_REQUIRES_LIEN_RELEASE` + `release_lien`. |
| Duplicate batch | `engine/value-added-processing.ts:602-605` | source-verified | PASS — `DUPLICATE_BATCH` before mutation. |

## Complete trace

1. Public tools: `build_processing_line`, `process_value_added_batch`, `sell_direct`, `sell_product`.
2. All rejection branches return the incoming `state` unchanged (no ledger post, no lot mint, no cash change).
3. Retry paths: acquire a raw lot, release the lien, re-grade/cool, or wait for the next day's capacity counter reset.
4. Night guards: expired batches are haircut once and rejected at both outlets.
5. Observability: each rejection is a specific code with structured data; gate rejections disclose enabling tools.
6. Invariants: `assertStateInvariants` and ledger balance (`postLedgerEntry` asserts balance) hold on rejection.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **failure modes and recovery**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema). No runtime provider or full test suite was run.
