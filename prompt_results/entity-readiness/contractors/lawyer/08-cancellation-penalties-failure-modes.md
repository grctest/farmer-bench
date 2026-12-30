# 08 — Cancellation, penalties and failure modes

**Stage result: Partially functional** (source-verified; no runtime probe).

Cancellation is safe: before arrival it reverses the exact fee and deletes the request; on arrival or after it refuses to refund but does not touch cash again. Rejection codes are specific and non-destructive for unknown specialists, wrong topics, short/long briefs, duplicate requests, caps, insufficient cash and cross-year arrivals. The remaining gap is the stale-review refusal (no grace window, no notice-field `forfeitedCents`), which the prompt already tracks as residual LAW-06, plus the inability to cancel a resolved record.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Cancel before arrival refunds | `cancelConsultation`: `refundable = !arrived && costCents > 0`; posts `{professional_fees: credit, cash: debit}`; returns `refundCents: 30000` | source-verified | `src/farmbench/engine/consultation.ts:1710`, `:1724` |
| Cancel after arrival forfeits | `refundable` false; posts `{losses: debit, professional_fees: credit}` (no cash leg); returns `refundCents: 0`; notice `CONSULTATION_CANCELLED` says "fee … forfeited" | source-verified | `src/farmbench/engine/consultation.ts:1724`, `:1781` |
| Cancel unknown id | `NOT_FOUND`, unchanged state | source-verified | `src/farmbench/engine/consultation.ts:1717` |
| Cancel resolved record | `PRECONDITION_FAILED`, unchanged state | source-verified | `src/farmbench/engine/consultation.ts:1720` |
| Unknown specialist | `UNKNOWN_SPECIALIST` | source-verified | `src/farmbench/engine/consultation.ts:383` |
| Wrong topic / out of scope | `VALIDATION_ERROR` with `field:'topic'` and reason | source-verified | `src/farmbench/engine/consultation.ts:391`, `:394` |
| Short / long brief | `VALIDATION_ERROR` with field details for the long case | source-verified | `src/farmbench/engine/consultation.ts:424`, `:427` |
| Insufficient cash | `INSUFFICIENT_FUNDS` handler code, aliased to `INSUFFICIENT_CASH` at the envelope | source-verified | `src/farmbench/engine/consultation.ts:506`; `src/farmbench/tools/tool-codes.ts:69` |
| Duplicate request | `DUPLICATE_CONSULT` (by `requestKey` or 90-day identical brief) | source-verified | `src/farmbench/engine/consultation.ts:445`, `:455` |
| Cap exceeded | `RECORD_CAP_EXCEEDED` | source-verified | `src/farmbench/engine/consultation.ts:480`, `:486` |
| Cross-year reply | `VALIDATION_ERROR` with `field:'arrivalYearIndex'`; no debit | source-verified | `src/farmbench/engine/consultation.ts:513` |
| No fee without advice | a successful booking's arrival is guaranteed in-year and resolves on Night; the only way to lose the fee is a cancelled-after-arrival request | source-verified | `src/farmbench/engine/consultation.ts:509`, `:629`, `:1710` |
| Rejection codes registered | `UNKNOWN_SPECIALIST`, `DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED`, `CONTRACT_REVIEW_REQUIRED`, `CONSULT_STALE`, `ADVICE_EXPIRED`, `BELOW_ACTION_THRESHOLD` are all in `TOOL_RESULT_CODES` / `DOMAIN_REJECTION_CODES` | source-verified | `src/farmbench/tools/tool-codes.ts:191`, `:219`, `:465`, `:542` |
| Rejection non-destructive | all guard paths return `state` unchanged; dispatch returns a structured envelope | source-verified | handlers above; `src/farmbench/runner/dispatcher.ts:1390` |
| Forfeiture field | tool result reports `refundCents: 0` but no explicit `forfeitedCents`; the notice names the forfeited fee | source-verified | `src/farmbench/tools/registry/consultation.ts:309`; `src/farmbench/engine/consultation.ts:1781` |

## Complete trace

- **Exposed:** `manage_consultation action=cancel` with `id|requestId|consultationId`.
- **Reachable:** any M/A/E call; no state prerequisite.
- **Executed:** `cancelConsultation` finds the record, rejects a resolved one, checks `now >= arrival`, builds the compensating posting and removes the record.
- **Engine mutation:** ledger + `finance.cashCents` (refund only) + notice; no direct cash write.
- **Persisted state and invariants:** record removed; refund brings the cash account back to the pre-booking balance, preserving the ledger invariant.
- **Observation/alert:** the cancellation notice is emitted with a stable id `NOTICE-CONSULT-CANCEL-<id>`; the original pending/ready alert disappears because the record is gone.
- **Settlement/NAV:** refund restores NAV exactly; forfeiture leaves the already-reduced cash unchanged and reclassifies the expense from `professional_fees` to `losses` (total expense unchanged).
- **Guards leave cash/NAV intact:** unknown id, resolved id, duplicate, cap, insufficient cash and cross-year arrival all return the input state.

## Verdict

Cancellation and failure-mode handling are sound and non-destructive. Missing is an explicit forfeiture field and a pre-expiry warning/auto-clear for stale reviews. **Partially functional.**
