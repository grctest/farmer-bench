# Gate 01 — Triggerable and reachable — soybean

Gate statement: every soybean omission, delay, spray-timing error, harvest failure, and storage failure — including food-grade gates — is reachable through a public tool or Night path.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `plant_field`, `harvest_field` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`); spray orders; storage/haul tools; specialty sale tools (`markets-specialty.ts`) |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; window check `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` (May 10–Jun 25) |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` (soybean DOY 140–156); `src/farmbench/engine/phenology.ts#createCropStand` |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand (`cropStand.cropId=soybean`), `weedSeedbank`, hives-adjacent spray record, lots |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; `#plantingFrostStandFails`, `#outsideCatalogWindowWarning` |
| Recovery action | Replant, corrective spray, drying/aeration, disposal |
| Buyer/disposal gate | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; specialty `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified (windows committed-artifact in `soybean.json`).
