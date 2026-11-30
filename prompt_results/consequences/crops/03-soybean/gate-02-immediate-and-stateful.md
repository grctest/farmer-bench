# Gate 02 — Immediate and stateful — soybean

Gate statement: the first soybean damage from any trigger mutates persisted stand, pollination, field, pest, work-order, or lot state.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Late/frost-exposed `plant_field`; flowering insecticide with hives adjacent; too-fast combine; damp bin intake |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; hybrid-free single identity (`soybean`) |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Stand/pod loss (`#plantingFrostStandFails`, `src/farmbench/engine/timing-curves.ts#frostKillFactor`); pollination shortfall (`src/farmbench/engine/bees.ts#pollinationSensitivity`); pest (`src/farmbench/engine/pests.ts#advancePestPressure`); N uptake (`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`) |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; wet clocks `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Stand, `infectionPressure`, bee-hazard marking (`src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`), combine-loss lots, moisture/grade |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/pests.ts#pestObservationAlerts` |
| Recovery action | Replant, spray, drying — each bound to field/lot ids |
| Buyer/disposal gate | Cracked/wet/off-type lots price from persisted truth (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`) |
| Ledger/NAV settlement | Input costs once (`src/farmbench/engine/ledger.ts#postLedgerEntry`); NAV via `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified.
