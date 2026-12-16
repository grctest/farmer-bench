# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Origin mutations are persisted fields: `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` (pathogen, ordinals, optional `herdId`/`materialLotId`), `src/farmbench/engine/state/storage-state.ts#InventoryLotState.wetHoldingHours`, machine `condition`/`engineHours`, `src/farmbench/engine/state/field-state.ts#FieldState` compaction/soil water, and `src/farmbench/engine/state/community-state.ts` neighbour standing.
- Writers: `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode`, `#transferMaterialVectorExposure`; `src/farmbench/engine/drying.ts#dryGrainLot`; `src/farmbench/engine/machinery.ts#withRecomputedResale`; `src/farmbench/engine/community.ts#recordDriftComplaintAtMagnitude`; `src/farmbench/engine/soil.ts#updateSoilWithFlux`.
- The first effect is a state write, not a notice.
