# Gate 01 — Triggerable and reachable — corn_early

Gate statement: every hybrid omission, delay, chill/frost exposure, and storage failure is reachable through a public tool or Night path.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `plant_field`, `harvest_field` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`); planting schema via `src/farmbench/tools/registry-work-order-planting.ts` |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; window check `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` reads the hybrid's own Apr 10–May 25 window |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` on the hybrid's own `CALIBRATED_PLANTING_WINDOWS.corn_early` (105–125); `src/farmbench/engine/phenology.ts#createCropStand` |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Field stand (`cropStand.cropId=corn_early`), work orders, lots (`productId=corn_early`) |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; `#plantingFrostStandFails`, `#outsideCatalogWindowWarning` |
| Recovery action | Replant, spray, drying/aeration (`src/farmbench/engine/drying.ts#estimateDrying`), disposal |
| Buyer/disposal gate | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified (windows committed-artifact in `corn_early.json`).
