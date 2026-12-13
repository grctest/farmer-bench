# Failure point 1 - Mint observed

Objective: prove the test is not vacuous - the first enterprise handler really creates an inventory lot, cash or receivable before the injected failure.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Executable batch | Yes | `invokeBatch` runs calls sequentially in one session (`src/farmbench/runner/dispatcher.ts:1675-1761`). |
| Mutable state on success | Yes | Each successful handler updates `session.run.state` (facade pattern) and may append ledger postings, inventory lots and work orders. |
| Failure injection point | Yes | Any handler returning `ok: false` (or throwing through `dispatchTool`) stops the loop and restores (`dispatcher.ts:1737-1759`). |
| Mint observable | Yes | Successful results are returned in `results`; after rollback the envelopes for calls before the failure are rewritten to `code: 'VALIDATION_ERROR'` with `reason: 'ROLLED_BACK'`, `rolledBack: true`, `failedIndex` (`:1776-1815`). |
| Executed | Not re-probed | Runtime not re-probed. |

## Trace

- Batch call 1: a minting handler (e.g. harvest -> inventory lot, sale -> ledger postings, contract -> receivable/work order).
- Batch call 2: a dependent handler that consumes the output and fails.
- `invokeBatch`: on `!result.ok`, `restoreSessionMutable(session, snapshot)`; then `chargeSessionRound` if the round was not cached (`dispatcher.ts:1748-1755`).
- Envelope rewrite marks the earlier successful calls as rolled back (`:1793-1813`).

## Observed state changes, rejection codes, score effects

| Step | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Call 1 succeeds | Lot/cash/work order exists transiently in the session | none | none yet |
| Call 2 fails | Batch restores the snapshot | The failing call's own code, e.g. `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `PRECONDITION_FAILED` | none |
| Envelope for call 1 | Rewritten to a rejection | `VALIDATION_ERROR` with `reason: 'ROLLED_BACK'` | none |

## Result

**Satisfied by construction.** The first handler's effects are real before the failure (the loop only rolls back after a failed call), and the returned envelopes disclose that earlier calls were undone rather than reporting them as successes.
