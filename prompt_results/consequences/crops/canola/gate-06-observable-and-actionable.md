# Gate 6 — Observable and actionable (canola)

Verdict: **Partial (shatter alert source-verified; others not).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Status/observation tools. |
| Handler | `buildObservation`; `observe-alerts.ts`. |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Not traced. |
| Persisted state | n/a. |
| Observation/alert | Canola pod-shatter alert with severity and `harvest_field` guidance (`observe-alerts.ts:1335`). Crust/frost/pollination alerts not verified. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `canolaShatterPct` in `observe-alerts.ts`. |
| Evidence class | source-verified. |
