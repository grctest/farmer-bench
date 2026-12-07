# Gate 2 — Immediate and stateful (pumpkin)

Verdict: **Partial (source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Plant / hand-pick / hold. |
| Handler | Harvest completion `crop-completion-harvest.ts:684`. |
| Engine mutation | `frostInjuryPct` written (`crop-completion-harvest.ts:1404`); grade ceiling applied. |
| Scheduler/Night caller | Harvest completion. |
| Persisted state | Lot grade, `frostInjuryPct`, quantity. |
| Observation/alert | Frost alert (`observe-alerts.ts:1422`). |
| Recovery | Sort / re-cool. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `pumpkinFrostInjuryPct`, `pumpkinFrostGradeCeiling`. |
| Evidence class | source-verified. |

Frost injury is persisted on the lot and caps the grade (B at ≥10%, C at ≥25%).
