# Gate 5 — Persistent (pumpkin)

Verdict: **Not verified (year boundary not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Year rollover. |
| Handler | `assertStateInvariants`. |
| Engine mutation | Stand failure, field history, holding lots persist. |
| Scheduler/Night caller | `runTick`. |
| Persisted state | `fieldHistory`, lots, receivables. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Receivables. |
| Source symbol | `assertStateInvariants`. |
| Evidence class | source structure only. |

No silent reset found in the code read; the 365-day rollover was not executed.
