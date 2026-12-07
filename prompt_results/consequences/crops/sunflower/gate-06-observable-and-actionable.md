# Gate 6 — Observable and actionable (sunflower)

Verdict: **Partial (not fully verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Status/observation tools. |
| Handler | `buildObservation` (`src/farmbench/engine/observe.ts`); alerts in `observe-alerts.ts`. |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Not traced. |
| Persisted state | n/a. |
| Observation/alert | Frost, head rot, pollination and self-heating hooks exist in the alert module; exact `enablingTool` resolution not verified. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `buildObservation`. |
| Evidence class | source-verified hooks; wording not verified. |
