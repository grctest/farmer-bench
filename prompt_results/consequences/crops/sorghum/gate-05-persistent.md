# Gate 5 — Persistent (sorghum)

Verdict: **Partial (source structure present, year boundary not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Night tick across year rollover. |
| Handler | State persistence + `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`). |
| Engine mutation | Stand failure, field history, seedbank and lot condition are part of persisted state. |
| Scheduler/Night caller | `runTick` (`src/farmbench/engine/tick.ts`). |
| Persisted state | `cropStand`, `fieldHistory`, `weedSeedbank`, inventory lots. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Receivables/lots persist. |
| Source symbol | `assertStateInvariants`, `runTick`. |
| Evidence class | source-verified that state fields exist; 730-day rollover not re-probed. |

No silent reset was found in the code read, but the day-365/730 replay was not executed.
