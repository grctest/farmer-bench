# Gate 4 - Propagating

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Verified hops (source field -> live reader at target):
  - herd disease/quarantine/marker -> `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (reads `#herdQuarantined`, `#activeMaterialVectorEpisode`, pending markers, `#saleGateForHerd`).
  - material lot contamination -> `HealthEpisodeState` -> sale gate (same path).
  - wet grain -> `src/farmbench/engine/drying.ts#effectiveGradeForLot` -> `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
  - machine condition -> `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (serviceable fleet) -> paused work order -> `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`.
  - burst pipe -> `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` (reads `#applyBurstFromField`/`#pipeBurstIrrigationGate`).
  - drift -> `src/farmbench/engine/community.ts#recordDriftComplaint` -> `#communityTermsMultiplier` -> market terms.
  - storage/finance -> `src/farmbench/engine/scoring.ts#computeNav`.
- **Gap F-03-01 (Medium)**: the herd-to-replacement hop is broken for confirmed material-vector episodes. `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` copies the herd markers and health stamps, but `#activeMaterialVectorEpisode` matches `episode.herdId === herdId`, and the episode rows are not re-keyed. After replacement, only the 14-day pending marker blocks; an open episode does not.
- Co-occurring failures were not counted as propagation.
