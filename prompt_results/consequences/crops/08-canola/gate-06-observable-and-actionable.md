# Gate 06 — Observable and actionable (canola)

Gate statement: Crust/frost, drought, pollination, shatter-risk, and self-heating alerts disclose cause, severity, ids, deadline, and enabling tool before loss — except crusting, which has no canola-specific alert.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Observation tools expose stand/pest/lot truth | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration | Observability tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Availability predicate | Alerts on live thresholds | Observe-alerts threshold path |
| Handler | Window/frost warnings with deadlines | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` |
| Engine mutation | Drought diagnostics expose Ky loss | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` |
| Scheduler/Night caller | Shatter-risk alert from dedicated curve | `src/farmbench/engine/crop-quality.ts#canolaShatterPct` |
| Persisted state | Alerts carry field/lot ids + severity | Observation payload state |
| Observation/alert | Pollination opportunity names hive booking | `src/farmbench/engine/bees.ts#pollinationSensitivity` |
| Recovery action | Most alerts resolve to enabling tool; MISSING — crust-specific alert | MISSING — canola crust/emergence alert with replant enabler |
| Ledger/settlement | Projections never mutate cash/NAV | Scoring/ledger separation |

Verdict: Partial — shatter/drought/pollination/self-heating alerts live; crust alert missing.
Evidence class: source-verified.
