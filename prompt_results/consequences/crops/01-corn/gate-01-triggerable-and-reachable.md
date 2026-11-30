# Gate 01 — Triggerable and reachable — corn

Gate statement: every corn omission, delay, weather exposure, and failure is reachable through a public tool or Night path, not prose alone.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `plant_field`, `harvest_field` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`); planting schema via `src/farmbench/tools/registry-work-order-planting.ts` |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` filters `TOOL_REGISTRY` by phase; no corn-specific exemption |
| Handler | Plant/harvest work-order handlers settle via `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` (corn DOY 110–125); `src/farmbench/engine/phenology.ts#createCropStand` opens the stand |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; nightly `src/farmbench/engine/tick.ts#runTick` advances weather, pests, storage |
| Persisted state | Field stand (`cropStand.cropId=corn`), `weedSeedbank`, work orders, harvested lots (`productId=corn`) |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `#plantingFrostStandFails` |
| Recovery action | Replant work order, corrective spray, `src/farmbench/engine/drying.ts#estimateDrying` drying/aeration, disposal |
| Buyer/disposal gate | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

Verdict: Pass
Evidence class: source-verified (catalog windows committed-artifact in `corn.json`).
