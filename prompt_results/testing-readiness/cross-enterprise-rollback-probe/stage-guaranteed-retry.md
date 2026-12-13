# Failure point 4 - Guaranteed retry

Objective: a second attempt with a fresh idempotency key either completes once or rejects with a specific code.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Failed batch keys dropped | Yes | `idempotency` is restored from the pre-batch map (`src/farmbench/runner/session-snapshot.ts:28, 87, 135`). |
| Fresh key honored | Yes | `idempotencyKey(snapshot, name, args, callId)` includes call id and round context (`src/farmbench/runner/dispatcher.ts:1721-1726, 1780-1785`). |
| Round charged once | Yes | `chargeSessionRound` after restore when the failed call was uncached (`:1749-1755`); no double charge on success (`:1762-1767`). |
| Specific rejection | Yes | Failing call keeps its own code; earlier calls are rewritten to `VALIDATION_ERROR` with `reason: 'ROLLED_BACK'` (`:1793-1813`). |
| Retry side effects | Partial | State/store restore atomically; `harnessErrors` and retained ledger rows are not undone (F-54-1, F-54-2). |
| Executed | Not re-probed | Runtime not re-probed. |

## Trace

- On failure: restore, then charge one round.
- The next batch starts from the restored session; because the failed keys were removed, the call executes again instead of returning a cached rejection.
- If the retry takes a different path, normalized ledger/event rows from the first attempt can remain; a same-path retry converges through `ON CONFLICT DO NOTHING` plus payload verification (`src/farmbench/persistence/snapshot-storage.ts:164-221`).

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Retry same call, now valid | Completes once | `OK` | none |
| Retry same call, still invalid | Rejects with its own code | e.g. `INSUFFICIENT_INVENTORY` | none |
| Retry with stale cached key | Not possible: keys were restored, not kept | none | none |
| Retry diverges from first attempt | Orphan ledger rows may remain | none | none directly |
| Harness fault in first attempt | Remains recorded after retry | none | Failure classification can stay `harness_error` |

## Result

**Guaranteed for state and idempotency; not fully compensating for evidence.** A retry re-executes cleanly with a fresh key, but the attempt's harness evidence can still carry the first failure (F-54-1).
