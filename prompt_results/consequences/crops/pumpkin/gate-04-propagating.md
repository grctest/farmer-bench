# Gate 4 — Propagating (pumpkin)

Verdict: **Partial (not fully traced).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Bloom spray / shared holding / labour. |
| Handler | `bloomSprayHiveRisk` (`bees.ts:665`); `rotationPathogenPressure` (`crop-quality.ts:1685`). |
| Engine mutation | Hive hazard, pathogen pressure. |
| Scheduler/Night caller | Not traced. |
| Persisted state | Hives, field history. |
| Observation/alert | Not traced. |
| Recovery | n/a. |
| Buyer/disposal gate | Shared lots. |
| Ledger/NAV | Not traced. |
| Source symbol | `bloomSprayHiveRisk`. |
| Evidence class | source-verified functions. |

Bloom spray beside hives is an advisory conflict; the live mutation path was not traced.
