# Gate 6 — Observable and actionable (potato)

Verdict: **Partial.**

| Trace element | Evidence |
|---|---|
| Public tool/action | Status/observation tools. |
| Handler | `buildObservation`; `observe-alerts.ts`. |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Not traced. |
| Persisted state | n/a. |
| Observation/alert | `potatoFieldCureForecast` exists (`crop-quality.ts:218`); alert wiring and `enablingTool` resolution not verified. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `potatoFieldCureForecast`. |
| Evidence class | source-verified forecast. |
