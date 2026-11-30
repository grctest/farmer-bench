# Gate 06 — Observable and actionable (barley)

Gate statement: heading, protein, disease, harvest-moisture and bin-heat alerts disclose cause, severity, ids, deadline and enabling tool in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observe tools expose stands, nutrients, lots | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration/availability predicate | Observation available across phases | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Observation renders protein and risk | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Protein from N; risk from moisture/temp/hours | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Scheduler/Night caller | Heating notice when heating lots exist | `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` |
| Persisted state | Alerts reference lot/field ids | `src/farmbench/engine/observe-views-slices.ts` grain readout |
| Observation/alert | Malting quality, moisture, heating alerts with enabling tool | `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`, `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | Alerts name dry/aerate/regrade tools | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Pre-sale view prevents surprise malting refusal | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Ledger/NAV settlement | Observe has no ledger effect | `src/farmbench/engine/ledger.ts#postLedgerEntry` (no-op) |
| Gap | Projected-protein and Fusarium-spray-deadline alerts generic; germination alert absent | MISSING — barley germination/Fusarium-deadline enablingTool alerts |

Verdict: Partially functional
Evidence class: source-verified
