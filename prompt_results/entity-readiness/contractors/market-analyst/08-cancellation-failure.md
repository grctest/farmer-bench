# Stage 8 - Cancellation, penalties and failure modes

**Result: Partially functional.** Rejections are specific, pre-charge and
non-destructive, and a failed sale reference leaves cash untouched. There is no
cancellation verb for a pending request, and the bounded-queue eviction is a path
that charges the fee while dropping the report (MA-103).

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 8.1 | The rejection vocabulary is specific and registered: `INVALID_TOPIC`, `UNKNOWN_ID`, `UNKNOWN_CROP`, `DUPLICATE_ADVICE_REQUEST`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, `STALE_ADVICE`. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 291-302, 345-360, 436-445, 460-472, 481-498, 499-510; `src/farmbench/tools/tool-codes.ts` lines 396, 427, 430, 588, 605 | Pass |
| 8.2 | Every rejection branch returns the input state unchanged (or the state with no ledger change), so cash and NAV are intact. | source-verified | same branches; `tests/midfixes-contract-advice.test.ts` lines 88-100 (paid read on negative cash returns the same state) | Pass |
| 8.3 | A stale/unknown `signalRef` at `sell_spot` is rejected before any cash or inventory moves. | source-verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 154-172; committed test `tests/unit/entity-readiness/contractors-market-analyst.test.ts` lines 138-155 | Pass |
| 8.4 | A rejected invariant leaves the session state unchanged: the dispatcher returns a rejected envelope instead of committing. | source-verified | `src/farmbench/runner/dispatcher.ts` lines 1618-1639 | Pass |
| 8.5 | There is no cancel action for a pending advice request; the fee is sunk and the request delivers on its due day. The outcome is non-destructive but not cancellable. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 235-806 (no cancel branch); `src/farmbench/engine/market-advice.ts` (no cancel helper) | Partial (gap) |
| 8.6 | The 24-entry pending slice can drop a paid request before delivery with no refund or notice. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 711-714; `src/farmbench/engine/market-advice.ts` lines 456-458 | Fail (MA-103, High) |
| 8.7 | Duplicate requests are refused before the charge, and a zero-cost read is not refused for negative cash. | source-verified + committed-artifact | `src/farmbench/tools/registry/info-advice.ts` lines 481-498; `tests/midfixes-contract-advice.test.ts` lines 69-100 | Pass |
| 8.8 | The delivered-signal map is bounded by slicing, so the oldest delivered signals are dropped with no notice; a sale reference to an evicted signal returns `UNKNOWN_ID` (safe, but the paid report is gone). | source-verified | `src/farmbench/engine/market-advice.ts` lines 433-446; `#adviceSaleDecision` lines 490-503 | Partial (bounded by design) |

## Full trace

1. **Public surface.** `get_advice`, `sell_spot`, `sign_marketing_contract`,
   `price_hta`; no cancel tool.
2. **Registration/availability.** All phase-gated as in stage 1/2.
3. **Handler.** Validates before charging; no rollback branch after the charge
   except the dispatcher's invariant rejection.
4. **Engine mutation.** On failure: none. On success: ledger + pending + read.
5. **Scheduler/Night caller.** `advanceAdviceNight` has no failure branch; a
   malformed request cannot be persisted because invariants validate it.
6. **Persisted state and invariants.** The dispatcher runs the hub after each
   call; a duplicate pending id is rejected rather than committed.
7. **Observation/alert.** Rejection data names the code and an enabling tool;
   stale signals raise an alert.
8. **Ledger/NAV settlement.** No refund path; the fee stays posted.
9. **Repeat.** A failed reference can be corrected and retried without a second
   charge; a new read is a new charge.

## Findings in this stage

- **MA-103 (High)** - fee charged while the report is evicted.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Partial |
| Observable and recoverable | Pass for codes; Partial for silent eviction and no cancel |
| Settled and durable | Partial |
| Repeatable and economical | Partial |

## Stage verdict

Partially functional. The failure surface is specific and safe for the caller,
but the booking cannot be cancelled and the bounded queue can turn a paid request
into a loss without a code or notice.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
