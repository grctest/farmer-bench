# Stage 7 — Three-strike lockout

Do repeated capped calls wrongly accumulate strikes and lock the agent out of ancillary tools?

## Verdict: Functional (no misclassified lockout)

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | dispatcher lock: `failureCounts`, `lockedCalls` |
| Registration/availability | `src/farmbench/runner/dispatcher.ts:292-293` |
| Handler | `dispatcher.ts:1058-1087`, `1590-1600` |
| Engine mutation | session failure counters |
| Scheduler/Night caller | cleared each phase transition (`dispatcher.ts:1581-1583`) |
| Persisted state/invariants | monotonic restore (`session-snapshot.ts:122-134`) |
| Observation/alert | `SessionOperatorTelemetry.phaseLocks` (`dispatcher.ts:559-560`) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/runner/dispatcher.ts:1592-1597` |
| Evidence class | source-verified |

## Trace

The three-strike lock is keyed on `${name}:${canonicalHash(args)}` and increments only for results whose status is not `ok`/`queued`/`partial` (`dispatcher.ts:1590-1597`). Because a capped ancillary call returns `OK`, its key is deleted from `failureCounts` (`dispatcher.ts:1598-1600`); it can never reach the lock. The lock also clears on every phase advance (`dispatcher.ts:1581-1583`).

The prompt's suspected seam ("a capped call misclassified as rejected triggers a lockout") is therefore **not** present. The lock exists and is real, but it is driven by genuinely failing calls, not caps.
