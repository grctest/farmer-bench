# Gate 4 — Propagating (canola)

Verdict: **Partial (source-verified function).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest/rotation. |
| Handler | `rotationPathogenPressure` (`crop-quality.ts:1685`), `refinedRotationQualityFactor` (`crop-quality.ts:640`). |
| Engine mutation | Rotation factor multiplies successor quality (`crop-quality.ts:672`). |
| Scheduler/Night caller | Not traced. |
| Persisted state | `fieldHistory`. |
| Observation/alert | Not traced. |
| Recovery | Fungicide (not traced). |
| Buyer/disposal gate | Grade discount. |
| Ledger/NAV | Not traced. |
| Source symbol | `rotationPathogenPressure`. |
| Evidence class | source-verified. |

Canola has a two-year rotation interval; pathogen pressure is shared with the rotation host group.
