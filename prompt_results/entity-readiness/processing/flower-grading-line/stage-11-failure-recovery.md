# Stage 11 — Failure modes and recovery (`flower_grading_line`)

Verdict: **partially functional**. Evidence class: **source-verified**.

## Evidence matrix

| Guard | Rejection | Non-destructive? | Source |
|---|---|---|---|
| Insufficient cash (build) | `INSUFFICIENT_FUNDS` | yes | `value-added-processing.ts:518–520` |
| Line cap | `RECORD_CAP_EXCEEDED` (six) | yes | `value-added-processing.ts:515–517` |
| Wrong crop at flower bench | `NON_ORNAMENTAL_LOT` | yes | `postharvest.ts:417–420` |
| Caller grade/price | `ignoredArgs` echoed, state-derived grade/price kept | yes | `tools/registry/value-added-processing.ts:70–75` |
| Warm/skipped cool | no line-level guard exists | n/a (gap) | stage 4 |
| Bouquet without graded bunches | no guard exists | n/a (gap) | stage 5 |
| Over-capacity batch | `CAPACITY_EXCEEDED` with `remainingKg` | yes | `value-added-processing.ts:650–659` |
| Failed line / cull sale | no cull sale block; cull is only discounted at graded-lot quote | gap | `grade-discounts.ts:64` |
| Stale shelf life | `EXPIRED_PRODUCT` at sale; 0.6 Night write-down | yes | `market-channels.ts:669–682`; `markets.ts:139` |

## Complete trace

- **Tool/schema**: failures return the original state plus a specific code; no partial mutation.
- **Availability/reachability**: all guards precede ledger writes.
- **Execution**: dispatcher commits only successful handlers.
- **Scheduler/Night**: rejected batches consume no capacity.
- **Observation/recovery**: status tools disclose the next enabling tool; retry after acquiring a real graded lot/cash works.
- **Ledger/NAV**: no cash or lot minted on rejection.
- **Exact fixes**: (1) add `UNGRADED_INPUT` / `CULL_NOT_SALEABLE` in `engine/value-added-processing.ts#processValueAddedBatch` and the florist sale handlers; (2) add `COOL_STEP_REQUIRED` when a `flower_grading_line` batch is packed without recorded holding conditions; (3) raise the line cap or add a flower-specific cap so the named line is buildable.
- **Positive regression**: graded `florist_a` bunches pass, cull and ungraded bunches return specific codes with unchanged state.
- **Negative regression**: a caller-supplied grade/price cannot convert a rejection into a sale.
