# Gate 5 — Persistent (canola)

Verdict: **Not verified (year boundary not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Year rollover. |
| Handler | `assertStateInvariants`. |
| Engine mutation | Pathogen pressure, seedbank, lot condition persist. |
| Scheduler/Night caller | `runTick`. |
| Persisted state | `fieldHistory`, `weedSeedbank`, lots. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Receivables. |
| Source symbol | `assertStateInvariants`. |
| Evidence class | source structure only. |

No silent reset found in the code read; the 365/730-day replay was not executed.
