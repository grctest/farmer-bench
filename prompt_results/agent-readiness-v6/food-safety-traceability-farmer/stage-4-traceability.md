# Stage 4 — Traceability

Follow harvest/collection lots through `process_value_added_batch`,
`get_value_added_status`, and `file_log_entry`; verify source-lot identity, inherited
withdrawal, origin completeness, and lineage retention across processing and sale.

## Tools / symbols

- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`,
  `#finishedGoodSaleGate` (`:434-469`), `#sourceWithdrawalUntilTick` (`:414-431`)
- `src/farmbench/engine/postharvest.ts#processHarvestLot`
- `src/farmbench/engine/food-safety.ts#traceabilityComplete` (`:382-405`),
  `#lotSourceHerdIds` (`:102-129`)
- `src/farmbench/tools/registry/value-added-processing.ts`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | value-added processing tool registered | source-verified |
| Reachable | requires a line and a source lot | source-verified |
| Executed | batch minted with `sourceLotId`, `sourceWithdrawalUntilTick` | source-verified |
| Effective | sale gate checks inherited withdrawal and lineage | source-verified |
| Observable | `get_value_added_status` shows batches | source-verified |
| Settled/durable | `processedFromLotId` retained on output lot | source-verified |
| Repeatable | batch sequence high-water mark retained | source-verified |

## Trace

- **Source-lot identity:** output lot carries `processedFromLotId` (`:490-494`);
  `lotSourceHerdIds` follows it (`food-safety.ts:115-127`).
- **Inherited withdrawal:** `sourceWithdrawalUntilTick` computed at processing (`:414-431`)
  from the consumed lot's herd ids; `finishedGoodSaleGate` refuses while
  `batch.sourceWithdrawalUntilTick > clock.ticks` (`:457-467`).
- **Origin completeness:** `finishedGoodSaleGate` requires `batch.sourceLotId` and
  `traceabilityComplete(lot)`, else `TRACEABILITY_INCOMPLETE` (`:444-446`).
- **Post-processing treatment:** caught only via `matchingWithdrawalActive` with
  `sourceHerdIds` derived from `sourceLot.sourceHerdId`; if that is absent, a processed
  product's fallback returns `false` (`food-safety.ts:87-90`) → see H-37-1.
- **Weak origin:** `traceabilityComplete` treats any non-empty string value in an `origin`
  object as a valid origin (`:399-403`) → see M-37-B.

## Assessment

**Partially functional.** Lineage is carried through processing and inherited withdrawal
is priced, but post-processing withdrawal can be missed when the source lot lacks a herd
id, and origin completeness can be satisfied by an arbitrary string.
