# Gate 06 — Observable and actionable (dry bean)

Gate statement: disease, pod-set, harvest-moisture, dryer and bin-heat alerts disclose cause, severity, ids, deadline and enabling tool in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observe/status tools expose stands, lots, risk | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration/availability predicate | Observation available across phases | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Observation handler renders risk readouts | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Risk computed from persisted moisture/temp/hours, not advisory-only | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `#mycotoxinRiskIndex` |
| Scheduler/Night caller | Heating notice fires when heating lots non-empty | `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` |
| Persisted state | Readouts reference lot ids and wet-holding hours | `src/farmbench/engine/observe-views-slices.ts` grain readout |
| Observation/alert | Mycotoxin, heating and wet-hold alerts with enabling tool | `src/farmbench/engine/observe-views.ts` grain alerts |
| Recovery action | Alerts name dry/aerate tools | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Pre-sale risk view blocks surprise refusal | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Ledger/NAV settlement | No ledger effect from observing | `src/farmbench/engine/ledger.ts#postLedgerEntry` (no-op on observe) |
| Gap | No bean-specific pod-shatter, Sclerotinia-spray-deadline or 35 C dryer alert | MISSING — `dry_bean` shatter/Sclerotinia/35 C enablingTool alerts |

Verdict: Partially functional
Evidence class: source-verified
