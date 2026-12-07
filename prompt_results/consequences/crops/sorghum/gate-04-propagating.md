# Gate 4 — Propagating (sorghum)

Verdict: **Partial (not fully traced).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest/sale, rotation. |
| Handler | `rotationPathogenPressure` (`src/farmbench/engine/crop-quality.ts:1685`), `refinedRotationQualityFactor` (`crop-quality.ts:640`). |
| Engine mutation | Rotation factor multiplies successor quality (`crop-quality.ts:672`). |
| Scheduler/Night caller | Harvest/rotation bookkeeping (not traced). |
| Persisted state | `fieldHistory`, rotation pressure. |
| Observation/alert | Not traced. |
| Recovery | n/a. |
| Buyer/disposal gate | Shared bins via `binMixingSpoilageShare` (not traced). |
| Ledger/NAV | Not traced. |
| Source symbol | `rotationPathogenPressure`. |
| Evidence class | source-verified for the function; caller chain not fully traced. |

Sorghum is a `stubble_crop`; the seedbank/pathogen carry is a shared rotation mechanism, not a
sorghum-specific one.
