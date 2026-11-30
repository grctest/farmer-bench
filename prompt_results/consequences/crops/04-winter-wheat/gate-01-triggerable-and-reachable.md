# Gate 01 — Triggerable and reachable — winter_wheat

Gate statement: every wheat omission, chill shortfall, winterkill, spray miss, and storage failure is reachable through a public tool or Night path in a 730-day run.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `plant_field`, `harvest_field` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`); spray, storage, sale tools |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; autumn window `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` (Aug 25–Oct 5); year-one harvest attempts return `OUTSIDE_HARVEST_WINDOW` with `requiredHarvestHorizonDays` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; harvest guard in `src/farmbench/tools/registry-work-order-harvest.ts` (`#harvestHorizonDaysForCrop`) |
| Engine mutation | `src/farmbench/engine/phenology.ts#createCropStand` with `vernalizationHours`; chill via `src/farmbench/engine/phenology.ts#vernalizationProgress` against `#VERNALIZATION_REQUIRED_CHILLING_HOURS` (600 h) |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/tick.ts#runTick` (730-day horizon) |
| Persisted state | Autumn stand, chill hours, work orders, year-two grain + at-most-one straw lot |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` (vernalization readout via `vernalizationSatisfied` in observability); `#plantingFrostStandFails` |
| Recovery action | Replant, Feekes-timed spray, drying/aeration, disposal |
| Buyer/disposal gate | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | Autumn costs year one, revenue year two (`src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`) |

Verdict: Pass (730-day qualified; 365-day harvest unreachable by design — see F-WW-01)
Evidence class: source-verified + committed-artifact.
