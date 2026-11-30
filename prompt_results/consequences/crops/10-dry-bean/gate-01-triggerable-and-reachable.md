# Gate 01 — Triggerable and reachable (dry bean)

Gate statement: every dry-bean omission and failure is reachable through a public tool, work order, scheduler/Night path or persisted state, not prose alone.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant, spray-equivalent, harvest, dry/aerate, store, sell tools registered with schemas | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas` |
| Registration/availability predicate | Tools gated by phase and state, not hidden | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher validates args then invokes handler | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Engine mutation | Planting creates stand with calibrated yield factor and final-planting coverage | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` |
| Scheduler/Night caller | Night tick advances stands, wet clocks, shrink and heating | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Stand, lot moisture/hours, work orders persist | `src/farmbench/engine/phenology.ts#createCropStand`, inventory lot state |
| Observation/alert | Observation builder surfaces stands and lots | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Re-dry, aerate, recondition reachable as tools | `src/farmbench/engine/drying.ts#dryGrainLot`, `#aerateGrainLot`, `#estimateDrying` |
| Buyer/disposal gate | Sale paths refuse or discount via contract/grade gates | `src/farmbench/engine/market-sale-paths.ts#contractSaleRefusal`, `#settledLotPriceCents` |
| Ledger/NAV settlement | Postings flow to ledger and NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |
| Dry-bean-specific trigger | Catalog id and window verified; Sclerotinia spray window MISSING as bean-specific gate | `src/farmbench/catalog/data/crops/dry_bean.json` (committed-artifact); MISSING — Sclerotinia fungicide tool binding for `dry_bean` |
| Dryer-heat trigger | 35 C prompt ceiling has no consumer; source cap is 60 C | `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`; MISSING — 35 C consumer |

Verdict: Partially functional
Evidence class: source-verified
