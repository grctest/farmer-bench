# Findings and fixes - contagion, biosecurity and quarantine

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `animals/` audits are historical only. Nothing to mark resolved.

## F-04-01 - High - caller boolean clears a persisted honey residue violation
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (public `clear_honey_residue`, `inputSchema.properties.verified: boolean`) -> `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation(state, colonyId, verified)`.
- **Caller chain**: `TOOL_REGISTRY` (order 63.73) -> handler reads `input['verified'] === true` -> engine clears `colony.chemicalResidueViolation` if `verified || honeyKg <= 0`.
- **Persisted before/after**: `apiary[i].colony.chemicalResidueViolation: true -> false`. No residue test row, no sample id, no lab fee.
- **Ledger/NAV effect**: no cash; the honey outlet's residue branch (`#apiarySaleBlocked` -> `#honeyResidueViolationActive`) stops refusing, so a held honey load becomes saleable for free. The withdrawal clock is independent and still enforced.
- **Exact fix**: require a persisted `residueTestResult` for a honey lot from that colony (`tested === true`, `passed === true`, sample day after the violation stamp) and take `sampleId` instead of `verified`; echo/ignore caller `verified` through `callerAttestationIgnoredArgs`. Keep the disposed branch.
- **Negative regression**: force a violation -> `clear_honey_residue {colonyId, verified:true}` must be refused (VALIDATION_ERROR) with `enablingTool` naming the paid residue screen; `apiarySaleBlocked` stays true.
- **Positive regression**: run the paid screen -> clear by `sampleId` -> flag clears once; a replay posts no second fee.

## F-04-02 - Medium - confirmed material-vector episode does not follow herd replacement
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` and `#activeMaterialVectorEpisode`; consumer `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Persisted before/after**: `HealthEpisodeState.herdId` keeps the retired herd id; replacement carries markers capped at 8 and fresh 14 days.
- **Exact fix**: re-key open episodes to the replacement herd id in the replacement path (preserve ordinals and lot id), or match episodes through the herd's `MATVEC-` keys.
- **Negative regression**: confirmed episode -> replace herd -> advance 20 days uncleared -> `QUARANTINE_BLOCK` naming the episode.
- **Positive regression**: veterinary clearance -> replacement sells after marker expiry with no second block.

## F-04-03 - Low - treatment record id can collide for one group in one tick
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-health.ts#recordTreatment` builds `TRT-<groupId>-<startedTick>` plus an optional `idSuffix`.
- **Effect**: two distinct courses for the same group started in the same tick without a suffix share an id; downstream code that keys by treatment id (withdrawal cause view, blocked treatment id) can conflate them.
- **Exact fix**: always append a deterministic suffix (product slug or a persisted sequence) or assert uniqueness at the writer.
- **Negative regression**: two treatments same group/tick -> ids distinct and withdrawal takes the longest course.
- **Positive regression**: single treatment keeps its published id form.
