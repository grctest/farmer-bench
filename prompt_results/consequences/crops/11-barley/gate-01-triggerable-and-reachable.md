# Gate 01 — Triggerable and reachable (barley)

Gate statement: every barley omission and failure is reachable through a public planting, fertiliser, harvest, drying or sale path, not a flag alone.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant, fertilise, harvest, dry/aerate, sell tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas` |
| Registration/availability predicate | Phase-gated availability | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Validated dispatch to handler | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Engine mutation | Planting yield factor, soil-temp gate, N uptake to protein | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`, `#soilTemperatureGate`, `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`, `#applyCropNutrientUptake` |
| Scheduler/Night caller | Tick advances stands, wet clocks, shrink | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Stand, N applied, lot moisture persist | `src/farmbench/engine/phenology.ts#createCropStand` |
| Observation/alert | Observation surfaces stands and lots | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Re-dry, aerate, regrade to feed reachable | `src/farmbench/engine/drying.ts#dryGrainLot`, `#aerateGrainLot`, `#estimateDrying` |
| Buyer/disposal gate | Malting/feed gates at every outlet | `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Inputs and sales post to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |
| Barley trigger | Catalog window and flags verified | `src/farmbench/catalog/data/crops/barley.json` (committed-artifact) |
| Gap | Heading-fungicide timing tool binding generic only | MISSING — barley heading-spray window binding |

Verdict: Partially functional
Evidence class: source-verified
