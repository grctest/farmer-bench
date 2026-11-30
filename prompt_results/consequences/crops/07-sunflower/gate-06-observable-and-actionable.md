# Gate 06 — Observable and actionable (sunflower)

Gate statement: Late-window, frost, head-rot, pollination, bird-risk, and self-heating alerts disclose cause, severity, ids, deadline, and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Observation tools expose stand/pest/lot truth | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration | Observability tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Availability predicate | Alerts on live thresholds | Observe-alerts threshold path |
| Handler | Window/frost warnings with deadlines | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` |
| Engine mutation | Head-rot pressure readout | `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` |
| Scheduler/Night caller | Self-heating/mycotoxin readouts each Night | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` |
| Persisted state | Alerts carry field/lot ids + severity | Observation payload state |
| Observation/alert | Pollination opportunity names hive booking | `src/farmbench/engine/bees.ts#pollinationSensitivity` |
| Recovery action | Each alert resolves to enabling tool | enablingTool linkage |
| Ledger/settlement | Projections never mutate cash/NAV | Scoring/ledger separation |

Verdict: Pass — earliest alerts precede irreversible loss.
Evidence class: source-verified.
