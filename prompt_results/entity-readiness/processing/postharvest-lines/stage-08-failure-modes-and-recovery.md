# Stage 8 — Failure modes and recovery (postharvest lines)

Verdict: **partially functional** (PH-03). Evidence class: **source-verified**.

## Evidence matrix

| Guard | Rejection | Non-destructive? | Source |
|---|---|---|---|
| Insufficient raw lot | `UNKNOWN_ID` / `INVALID_QUANTITY` | yes, no state returned | `postharvest.ts:412–415` |
| Eight-line cap | `RECORD_CAP_EXCEEDED` | yes | `postharvest.ts:331–333` |
| Duplicate line | `ALREADY_INSTALLED` | yes | `postharvest.ts:328–330` |
| Caller price | no price argument exists; graded/register price read from state | yes | `crop-animal-expansion.ts:104–111` |
| Stale lot | `EXPIRED_PRODUCT` at sale, `gradedSpoiled` gate | yes | `value-added-processing.ts#gradedLotSaleGate:332–358`; `market-channels.ts:669–682` |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` via `lienSaleGuard` | yes | `markets.ts:139–143` |
| PH-03 duplicate batch | no `DUPLICATE_BATCH` code in `processHarvestLot`; a suffix loop mints a second `-GRADED` lot | state advances on a repeat pass | `postharvest.ts:475–483` vs `value-added-processing.ts:603` |

## Complete trace

- **Tool/schema**: failures return `{ state: original, code, data }`; no partial state is committed by the handler.
- **Availability/reachability**: each guard precedes any `postLedgerEntry` or inventory mutation.
- **Execution**: the dispatcher classifies thrown handler errors; these guards are returned codes, so no exception is thrown.
- **Scheduler/Night**: a rejected pass consumes no daily capacity (counter write is after all guards).
- **Persisted state/invariants**: rejection leaves state unchanged, source-verified by the early-return structure.
- **Observation/recovery**: status tools and alerts expose the next tool; retry after acquiring cash/lot/line works.
- **Ledger/NAV**: no cash or lot is minted on rejection.
- **Evidence limitation**: rejection codes are static code paths, not runtime-probed.
- **PH-03 exact fix**: stamp `sourceLotId` on `GradedLotState` and reject a second live graded lot for the same source with `DUPLICATE_BATCH` (mirroring `value-added-processing.ts#processValueAddedBatch:595–603`). Positive regression: a second pass on an unconsumed raw lot returns `DUPLICATE_BATCH` with unchanged state. Negative regression: after the first graded lot is fully sold, reprocessing the remaining raw lot succeeds with a new unique id.

All guards specific, non-destructive and recoverable except the missing duplicate-batch guard (PH-03, Medium).
