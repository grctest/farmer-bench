# Gate 01 — Triggerable and reachable (potato)

Gate statement: every potato omission and failure is reachable through a public planting, spray, harvest, cure or sale path, not a flag string alone.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant, spray, harvest, store, sell tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas` |
| Registration/availability predicate | Phase-gated availability | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Validated dispatch | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Engine mutation | Potato planting slope, soil-temp gate, final-planting day 140 | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS` |
| Scheduler/Night caller | Tick advances stands and storage | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand, blight pressure, cure, lot persist | `src/farmbench/engine/phenology.ts#createCropStand` |
| Observation/alert | Observation surfaces stands and lots | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant, spray, re-cure, sort reachable | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Contract-gated settlement at processor/food-hub/CSA | `src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS`, `#contractSettlementMode` |
| Ledger/NAV settlement | Inputs and sales post | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |
| Potato trigger | Catalog id and machine scope verified | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/engine/machinery.ts#headerCoversCrop`, `#checkMachineConfigure` |
| Gap | Blight-spray timing binding generic only | MISSING — potato blight-spray window tool binding |

Verdict: Partially functional
Evidence class: source-verified
