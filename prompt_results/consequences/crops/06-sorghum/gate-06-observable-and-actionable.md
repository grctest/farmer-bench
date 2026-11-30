# Gate 06 — Observable and actionable (sorghum)

Gate statement: Late-window, frost-tail, drought, heat, drydown, and wet-bin alerts disclose cause, severity, ids, deadline, and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Observation tools expose stand/stress/lot truth | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration | Observability tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Availability predicate | Alerts gated on live thresholds | Observe-alerts threshold path |
| Handler | Late-window warnings with deadlines | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` |
| Engine mutation | Drought diagnostics expose explicit-Ky loss | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` |
| Scheduler/Night caller | Grain heating/mycotoxin readouts each Night | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Persisted state | Alerts reference field/lot ids + severity | Observation payload state |
| Observation/alert | Drydown forecast before Oct harvest | `src/farmbench/engine/harvest.ts#drydownMoisture` |
| Recovery action | Each alert resolves to enabling tool | enablingTool linkage in alerts |
| Ledger/settlement | Projections never mutate cash/NAV | Scoring/ledger separation |

Verdict: Pass — earliest alerts precede irreversible loss.
Evidence class: source-verified.
