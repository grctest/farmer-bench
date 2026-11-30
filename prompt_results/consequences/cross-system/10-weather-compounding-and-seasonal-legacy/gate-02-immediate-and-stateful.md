# Gate 02 — Immediate and stateful

The first weather effect changes persisted crop, soil, water, herd, structure, work-order, or event state; no exposure is notice-only.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Seeded reads resolve through one shared weather path | `src/farmbench/engine/weather.ts#weatherForStateRead`, `src/farmbench/engine/weather.ts#weatherForRunDay` |
| Registration/availability predicate | State-gated tool surface; args validated and normalized | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Handler | Dispatcher routes into engine settlement, not around it | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | One tick settles microclimate, frost floor, drainage, soil water, pests | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `src/farmbench/engine/soil.ts#updateSoilWithFlux` |
| Scheduler/Night caller | Field settlement runs inside the ordered agronomy tick | `src/farmbench/engine/agronomy.ts` (calls `settleFieldWeatherAndSoil`), `src/farmbench/engine/pests.ts#advancePestPressure` |
| Persisted state | Soil water/compaction, runoff, ponding, tile/pipe records, pest pressure | `src/farmbench/engine/soil.ts#isTrafficable`, `src/farmbench/engine/tile-drainage.ts#pondDepthMmForField` |
| Observation/alert | First status row discloses cause, ids, and severity from the same truth | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Work-window gate refuses untrafficable work from persisted state | `src/farmbench/engine/work-windows.ts#workWindowGate`, `src/farmbench/engine/work-windows.ts#assessWorkWindow` |
| Buyer/disposal gate | Frost exposure and swath loss persist into grade computation | `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure`, `src/farmbench/engine/weather.ts#hailDamageForField` |
| Ledger/NAV settlement | Repair charges and indemnity post through the balanced ledger | `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |

Verdict: **Fully functional**

Evidence class: source-verified
