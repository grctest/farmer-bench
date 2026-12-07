# Stage 3 - Batch execute

Does `invokeBatch` apply each step through the tool path in order?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Provider/play loops call `invokeBatch`. |
| Reachable | Yes | Live callers: `src/farmbench/providers/session.ts` 985, `src/farmbench/runner/play.ts` 226, `src/farmbench/season/human-baseline.ts` 225. |
| Executed | Yes | Loop at `dispatcher.ts` 1708-1741. |
| Effective | Yes | Each call runs `invokeToolInternal` with `countRound=false`; the batch charges one round at the end (1742-1747). |
| Observable | Yes | Per-call envelopes returned. |
| Settled/durable | Yes | Successful batch persists through the normal phase commit. |
| Repeatable | Yes (idempotency map). |

## Trace

- **Tool/schema:** `BatchCall { name, args?, callId? }` (`dispatcher.ts`, 1639-1643).
- **Guards:** batch size `MAX_TOOL_CALLS_PER_ROUND` (12) -> `BATCH_TOO_LARGE` (1659-1668); `end_phase`/`end_day` must be last -> `PHASE_ADVANCEMENT_NOT_FINAL` (1669-1683); certification exams must be alone (1684-1697).
- **Handler:** sequential `await invokeToolInternal(...)` (1709-1715).
- **Engine mutation:** each tool's own handler mutates `session.run.state` via returned state.
- **Scheduler/Night caller:** `advance_one_day`/`end_phase` steps run inside the batch and still must be last.
- **Persisted state/invariants:** `assertStateInvariants` runs per tool (`invokeToolCore`, 1520).
- **Observation/alert:** envelopes are returned to the caller in order.
- **Ledger/NAV:** each envelope snapshots NAV; batch charges one round.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch`.
- **Evidence class:** source-verified.

## Result

Functional. Steps execute in order through the same internal path as single calls, with the batch-level guards documented in `lat.md/tools.md#Dispatcher sessions`.
