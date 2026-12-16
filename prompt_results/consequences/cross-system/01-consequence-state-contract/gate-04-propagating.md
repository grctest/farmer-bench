# Gate 4 - Propagating

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Real carriers exist: `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState.materialLotId`/`herdId`; `src/farmbench/engine/state/storage-state.ts#InventoryLotState.sourceHerdId`/`origin`; `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`; `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`.
- Coupling is read at the target: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` reads `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode` and the herd's pending markers before allowing a sale.
- **Gap F-01-02 (Medium)**: herd replacement copies the disease, quarantine, treatments, evasion marker and `materialVectorEpisodeIds` (`src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`), but does not re-key farm-level `HealthEpisodeState.herdId` to the replacement. `#activeMaterialVectorEpisode` filters `episode.herdId === herdId`, so a confirmed material-vector episode stays bound to the retired herd id. The replacement is blocked only by the 14-day pending marker (`#MATERIAL_VECTOR_MARKER_FRESH_DAYS`), after which a still-open episode no longer blocks its sale.
- Notice-only adjacency was not counted as propagation.
