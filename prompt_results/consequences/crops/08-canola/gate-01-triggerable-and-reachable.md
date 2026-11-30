# Gate 1 — Triggerable and reachable

A public plant, hive, spray, harvest or store action (or Night) must reach each canola omission, including crusting and pollination cases.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` with `cropId='canola'`, `manage_bees`, `spray_field`, `manage_storage`, harvest work order. | `tools/registry.ts#TOOL_REGISTRY`, `catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | Field tools gated by phase/domain; apiary tools need apiary seam; `availableToolsForState` narrows. | `tools/registry.ts#availableToolsForState`, `tools/registry.ts#providerVisibleTools` |
| Handler | Plant completion computes canola `finalStandFraction` 0.65 and target plants/acre 393,250. | `engine/crop-completion.ts:884-909`, `catalog/seed-populations.ts#seedPopulationForCrop` |
| Engine mutation | Late planting reduces `calibratedPlantingYieldFactor`; cold seedbed fails `soilTemperatureGate`. | `engine/timing-curves.ts#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate`, `#soilTemperatureGate` |
| Scheduler/Night caller | Night advances stand quality, replant triggers and lot shrink. | `engine/tick.ts#runTick`, `engine/market-system.ts` |
| Persisted state | `field.cropStand`, `field.fieldHistory`, `lot.storageQuality`, `apiaryContracts`. | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | `plantingWindowDeadlines` with final day 115 (Apr 25); frost/heat and pollination alerts. | `tools/work-order-planning.ts#plantingWindowDeadlines`, `engine/observe-alerts.ts` |
| Recovery action | `replantTriggered` at 270,000 plants/acre; drying/aeration. | `engine/timing-curves.ts#replantTriggered`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | `canola_oil` IP programme via `identityPreservedSettlementCents`. | `engine/specialty-contracts.ts#identityPreservedSettlementCents`, `tools/registry/markets-specialty.ts:1382` |
| Ledger/NAV settlement | Seed, hive, spray and drying debits post once. | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` |

Reachability is source-verified for frost/crusting (`plantingFrostStandFails`, `crustingEmergenceLossFraction`), no-hives (`pollinationSensitivity('canola') = 0.5`), and damp small-seed bin (`siloHeatingRisk` with oilseed thresholds). Every rejection path is a registered tool code, not a harness fault.

**MISSING — canola-specific pod-shatter reachability:** no public action or stand field accumulates pod shatter/seed drop; only the generic `shatterLossFactor(harvestMoisturePct, daysDelayed)` runs at harvest. F-CA-01.

Verdict: Partially functional. Evidence class: source-verified.
