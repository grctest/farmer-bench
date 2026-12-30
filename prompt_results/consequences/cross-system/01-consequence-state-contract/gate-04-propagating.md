# Gate 4 — Propagating

| Trace element | Value |
|---|---|
| Public tool/action and schema | `manage_livestock` (movement, report_disease, sell), `process_livestock`, `store_grain`, `sell_product`, `donate` |
| Registration/availability predicate | `availableToolsForState` + domain prerequisite |
| Handler | Tool handler uses persisted ids (`herdId`, `lotId`, `machineId`, `fieldId`) |
| Engine mutation | `livestock-movements.ts#transferMaterialVectorExposure` writes `HealthEpisodeState`; `livestock-sales` writes `InventoryLotState.sourceHerdId`/`origin`; `value-added-processing` writes `processedFromLotId`; `drying.ts#applyCoStoredRiskIndexesNight` writes `coStoredMateRiskIndexes` |
| Scheduler/Night caller | Night tick material-vector episode detection; `applyCoStoredRiskIndexesNight`; `runTick` ordering |
| Persisted state | `HealthEpisodeState.herdId`/`materialLotId`, `InventoryLotState.sourceHerdId`/`origin`/`processedFromLotId`, `HerdState.movements`, `InventoryLotState.coStoredMateRiskIndexes` |
| Observation/alert | `observe-alerts.ts#herdDecisionProjection` reads persisted ids; sale reasons name lot and episode |
| Recovery action | Quarantine clearance / isolation move (`CO_STORAGE_ISOLATION_COST_CENTS`) |
| Buyer/disposal gate | `livestockSaleGate` reads `activeMaterialVectorEpisode`; `lotConsumptionBlock` reads lot lineage |
| Ledger/NAV settlement | Co-storage isolation posts a one-time ledger charge (`coStorageIsolationOnceKey`); no propagation-only ledger entry |
| Exact source symbol(s) | `livestock-movements.ts#appendMaterialVectorEpisode`, `#activeMaterialVectorEpisode`; `food-safety.ts#lotSourceHerdIds`; `drying.ts#coStoredMycotoxinRisk` |
| Evidence class | source-verified |

**Gate verdict: Pass with F-05 caveat.** Propagation uses persisted coupling ids
with live readers (`activeMaterialVectorEpisode`, `lotSourceHerdIds`,
`coStoredMycotoxinRisk`). Caveat (F-05): `assertHealthEpisodeSeams` checks
`herdId` only as a bounded id, not for referential existence, so an episode can
outlive a removed herd; the live sale gate still filters by the current herd id,
so replacement does not inherit a stale block.
