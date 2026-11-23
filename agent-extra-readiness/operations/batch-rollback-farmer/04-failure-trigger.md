# Stage 4 — Failure trigger

## Question

Does a mid-batch failing step abort deterministically and skip later calls?

## Intended contract (docs)

`lat.md/error-model.md#Tool result codes:13-19` defines one canonical result-code vocabulary and states that boundary failures become explicit rejections, never partial state. `lat.md/tools.md#Dispatcher sessions:17` promises transactional rollback. `lat.md/runner-internals.md#Failure classification:25-29` maps observable response evidence onto failure classes and policies.

## What works

- `invokeBatch` checks `if (!result.ok)` immediately after each `invokeToolInternal` result (`dispatcher.ts:1527`) and performs `restoreSessionMutable(session, snapshot)` at `:1528`, then `break` at `:1539`. The restore+break happen before the next loop iteration, so later calls are never dispatched.
- A failing step's envelope is produced by the same path as a single call: `invokeToolCore` returns `ok:false` via `rejectedToolEnvelope` for unknown tools (`:937-964`), validation failures (`:1148-1171`), phase/bankruptcy/crew gates (`:1001-1127`), or handler rejections normalized at `:1435-1447`; `invokeToolInternal` records the transcript entry with `errorCode: result.code` (`:860-866`) and returns it to `invokeBatch`.
- Determinism was probed with an unknown tool (`no_such_tool_09`): a 3-call batch `[start_work_order, failing_call, start_work_order]` returned exactly 2 envelopes (`OK`, `UNKNOWN_TOOL`), the third call was skipped, and final `workOrders` was 0 (inline `skip.out`). In the seeded scenario (`probe-09-rollback.ts`), step 3 failed and the batch stopped there; `resultCount: 3`, `skippedLaterCalls: true`.
- The failure costs one round: on restore, `roundsUsed` returns to the snapshot value and `chargeSessionRound(session)` runs once when there was an uncached call and rounds remain (`:1529-1535`); observed `roundsUsed` 1→2 in scenario 1 and 1→2→3 for three failing batches.

## What is broken or missing for an AI agent

- The failing envelope is returned with `status: 'rejected'`/`code`, but nothing marks the *batch* as rolled back or identifies `failedIndex`. An agent that looks only at successful elements cannot tell the batch aborted.
- Failure evidence is structurally erased: `failureCounts`/`lockedCalls` are restored to their pre-batch values (stage 5/F1), so repeated failing batches never trip the 3-strike lock. Three identical failing batches produced `UNKNOWN_TOOL` every time with empty `failureCounts` and `lockedCalls`, while three plain `invokeTool` calls reached `LIMIT_REACHED` (`probe-09-strike.ts`).
- The transcript entry for the failing step is truncated by restore (`transcriptLength` 1→1 in scenario 1), so the session has no local record of the failed attempt either.

## Fix

1. Add `failedIndex` and `rolledBack: true` to the returned failure envelope (or the proposed `BatchResult`) so the abort point is explicit.
2. Preserve failure bookkeeping across restore: after `restoreSessionMutable`, re-increment the failed call's `failureCounts` key and add to `lockedCalls` at the third strike, matching `invokeToolCore:1437-1445`.
3. Keep a bounded `failedBatchAttempts` transcript/tail (code + failedIndex) that restore does not truncate, so the agent can learn from the failure.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeBatch:1527-1539`, `#invokeToolCore:937-964,1001-1127,1148-1171,1435-1447`, `#invokeToolInternal:860-866`; `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable:122-125`; `--seed 1` probes `skip.out` (`resultCount: 2`, `workOrders: 0`), `probe-09-rollback.ts` scenario 1 results, `probe-09-strike.ts` (`batch` vs `plain`).
