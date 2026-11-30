# Gate 02 — Immediate and stateful — corn_early

Gate statement: the first hybrid damage from any trigger mutates persisted stand, pest, work-order, or lot state under the hybrid's own identity.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Late `plant_field` forfeiting the escape; chill/frost exposure; missed fungicide; damp bin intake |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; hybrid window via `#plantingWindowsForCrop` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` keeps `cropId=corn_early` on stand and lot |
| Engine mutation | Stand/chill loss (`#plantingFrostStandFails`, `src/farmbench/engine/timing-curves.ts#frostKillFactor`); disease via `src/farmbench/engine/pests.ts#advancePestPressure` against 0.55 resistance (`varieties.ts#corn_early_95rm`) |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; wet clocks `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Stand loss, `infectionPressure`, lot moisture/grade; identity preserved (`cropStand.cropId`, lot `productId`) |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/pests.ts#pestObservationAlerts` |
| Recovery action | Replant, spray, drying — all bound to the hybrid id |
| Buyer/disposal gate | Lots settle from persisted grade via `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` at the 195 bu/ac ceiling |
| Ledger/NAV settlement | Premium seed 9408c/ac posts via `src/farmbench/engine/ledger.ts#postLedgerEntry`; NAV via `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified.
