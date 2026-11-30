# Gate 02 — Immediate and stateful — corn

Gate statement: the first corn damage from any trigger mutates persisted stand, field, pest, work-order, or lot state.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Late `plant_field` order; missed spray; wet bin intake via storage/haul tools |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; planting window check `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Stand-loss via `src/farmbench/engine/timing-curves.ts#frostKillFactor`; uptake via `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; pest via `src/farmbench/engine/pests.ts#advancePestPressure` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` applies frost, denitrification (`src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`), wet-holding clocks |
| Persisted state | Failed/thin stand, soil N pool debit, `infectionPressure`, lot moisture/grade at `harvestToInventory` (`src/farmbench/engine/crop-completion-harvest.ts`) |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; pest alerts `src/farmbench/engine/pests.ts#pestObservationAlerts` |
| Recovery action | Replant (new stand row), spray (pressure reset path), drying (moisture rewrite) |
| Buyer/disposal gate | Wet/sample lots price through `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` from persisted grade |
| Ledger/NAV settlement | Seed/chemical costs via `src/farmbench/engine/ledger.ts#postLedgerEntry`; NAV via `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified.
