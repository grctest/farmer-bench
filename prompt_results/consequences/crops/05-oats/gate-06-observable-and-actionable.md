# Gate 06 — Observable and actionable (oats)

Gate statement: Frost, drought, wet-harvest, and mould alerts disclose cause, severity, ids, deadline, and enabling tool before loss becomes irreversible.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Observation tools expose stand/field/lot truth | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration | Observability tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Availability predicate | Alerts gated on live thresholds, not prose | Observe-alerts threshold path |
| Handler | Frost/window warnings with deadlines | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` |
| Engine mutation | Drought diagnostics expose Ky loss share | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` |
| Scheduler/Night caller | Wet-bin heating/mycotoxin readouts each Night | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Persisted state | Alert references field/lot ids and severity | Observation payload state |
| Observation/alert | Mould-risk alert names aeration as enabler | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` |
| Recovery action | Each alert resolves to a registered enabling tool | enablingTool linkage in alerts |
| Ledger/settlement | Advisory projections never mutate cash/NAV | Scoring/ledger separation |

Verdict: Pass — earliest alerts precede irreversible loss with a resolving tool.
Evidence class: source-verified.
