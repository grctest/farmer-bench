# Gate 06 — Observable and actionable (potato)

Gate statement: blight, frost, harvest, machine-scope, cure and cellar alerts disclose cause, severity, ids, deadline and enabling tool in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observe tools expose stands, machines, lots | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration/availability predicate | Observation cross-phase | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Observation renders scope and holding status | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Blight and cure computed from persisted state | `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`, `#potatoCureOutcome` |
| Scheduler/Night caller | Machine scope enforced at configure; holding alerts nightly | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Persisted state | Alerts reference field/machine/lot ids | Observation views |
| Observation/alert | Scope rejection, blight, frost, cure, cellar alerts | `src/farmbench/engine/machinery.ts#headerCoversCrop`, `src/farmbench/engine/crop-quality.ts#potatoFieldCureForecast` |
| Recovery action | Alerts name replant/spray/re-dig/re-cure/sort tools | Cure/sort paths |
| Buyer/disposal gate | Pre-sale view warns of refusal | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` analogue |
| Ledger/NAV settlement | Observe no ledger effect | `src/farmbench/engine/ledger.ts#postLedgerEntry` (no-op) |
| Gap | Cure/cellar temperature enablingTool resolution incomplete | MISSING — cellar-temperature enablingTool linkage |

Verdict: Partially functional
Evidence class: source-verified
