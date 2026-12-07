# Gate 10 — Repeatable and economical (sorghum)

Verdict: **Not verified (no 365/730-day run performed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Full season replay. |
| Handler | `runTick` (`src/farmbench/engine/tick.ts`). |
| Engine mutation | All of the above. |
| Scheduler/Night caller | Scheduler + Night. |
| Persisted state | Snapshots and invariants. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | `scoreFarmRun` (`src/farmbench/engine/scoring.ts`). |
| Source symbol | `runTick`, `scoreFarmRun`. |
| Evidence class | none runtime; source structure only. |

A second season terminating without harness faults cannot be asserted without running the harness,
which this audit is not authorized to do.
