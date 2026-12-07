# Stage 4 - Failure trigger

Does a mid-batch failing step abort deterministically and skip later calls?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | A failing tool returns `ok:false`; the agent sees the code/status. |
| Reachable | Yes | Any rejected/errored call inside a batch. |
| Executed | Yes | `if (!result.ok)` branch (`dispatcher.ts`, 1717). |
| Effective | Yes | `restoreSessionMutable` then `break` (1728-1739) stops the loop. |
| Observable | Yes | Failed call keeps its own envelope; earlier calls are rewritten with `ROLLED_BACK`. |
| Settled/durable | Yes | Store truncated to checkpoint (`truncateRunAfter`, stage 5). |
| Repeatable | Yes | Same failure set produces the same lock/strike result. |

## Trace

- **Tool/schema:** any registered tool.
- **Registration/availability:** failing call passes or fails the normal guards in `invokeToolCore`.
- **Handler:** `invokeToolInternal` returns the rejection envelope (`dispatcher.ts`, 938-985).
- **Engine mutation:** handler may have mutated state before returning `ok:false` (partial mutation), which is exactly why restore runs.
- **Scheduler/Night caller:** `end_phase` failures also roll back later effects because it is last.
- **Persisted state/invariants:** restore truncates durable rows (`session-snapshot.ts`, 151-159).
- **Observation/alert:** envelope `code`, `status`.
- **Ledger/NAV:** corrected to restored hash/NAV (1756-1782).
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch`.
- **Evidence class:** source-verified.

## Result

Functional. One documented exception: a single-call batch failing with `CERT_EXAM_FAILED` does **not** restore - the exam fee and retry cooldown are meant to commit (1718-1727). Later calls are always skipped after `break`.
