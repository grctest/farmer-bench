# Gate 5 — Persistent (sunflower)

Verdict: **Not verified (year boundary not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Year rollover. |
| Handler | State persistence + `assertStateInvariants`. |
| Engine mutation | Pathogen pressure, seedbank and lot condition persist. |
| Scheduler/Night caller | `runTick` (`src/farmbench/engine/tick.ts`). |
| Persisted state | `fieldHistory`, `weedSeedbank`, lots, receivables. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Receivables/lots. |
| Source symbol | `assertStateInvariants`. |
| Evidence class | source structure only. |

No silent reset was found in the code read, but the 365/730-day replay was not executed.
