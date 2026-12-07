# Gate 10 — Repeatable and economical (sunflower)

Verdict: **Not verified (no season run).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Two-year rotation replay. |
| Handler | `runTick` (`src/farmbench/engine/tick.ts`). |
| Engine mutation | All of the above. |
| Scheduler/Night caller | Scheduler + Night. |
| Persisted state | Snapshots. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | `scoreFarmRun`. |
| Source symbol | `runTick`, `scoreFarmRun`. |
| Evidence class | source structure only. |

A second season terminating without harness faults cannot be asserted without running the harness.
