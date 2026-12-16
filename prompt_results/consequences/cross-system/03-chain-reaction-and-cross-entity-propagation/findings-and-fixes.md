# Findings and fixes - chain reaction and cross-entity propagation

## Resolved since prior audit
No prior cross-system audit exists. Prior `animals/`, `crops/` and `equipment/` audits are historical only. Nothing to mark resolved.

## F-03-01 - Medium - confirmed health episode does not follow a replaced herd
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` (copies `disease`, `quarantineUntilDay`, outstanding `treatments`, `evasionMarker`, `materialVectorEpisodeIds`); `#activeMaterialVectorEpisode(state, herdId, clockOrdinal)` filters `episode.herdId === herdId`; consumer `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Caller chain**: replacement sale path in `src/farmbench/tools/livestock/registry-livestock-sales.ts` -> `migrateHerdHealthStamps(rekeyed, replacement, ...)` -> later `livestockSaleGate` -> `activeMaterialVectorEpisode`.
- **Persisted before/after**: `state.healthEpisodes[i].herdId` remains the retired herd id; the replacement carries markers capped at 8 and fresh for 14 days (`MATERIAL_VECTOR_MARKER_CAP`, `MATERIAL_VECTOR_MARKER_FRESH_DAYS`).
- **Ledger/NAV effect**: avoids quarantine-driven mortality/hold and sale refusal for the replacement after 14 days; no settlement of the infected episode's consequence.
- **Exact fix**: in the replacement path re-key open episodes (`endedDay === undefined`) from `source.id` to `replacement.id`, preserving ordinals and `materialLotId`; or extend `activeMaterialVectorEpisode` to accept a herd whose marker keys include the episode's `MATVEC-...` key. Prefer the first because it preserves cause identity in one place.
- **Negative regression**: confirm a material episode, replace the herd, advance 20 days without clearance -> gate returns `QUARANTINE_BLOCK` naming the episode id.
- **Positive regression**: after veterinary clearance ends the episode, the replacement sells and the marker ages out without a second block.

## F-03-02 - Low - pending material-vector markers are a ring of eight
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-movements.ts#MATERIAL_VECTOR_MARKER_CAP` (8), slice in `#transferMaterialVectorExposure`.
- **Effect**: more than eight exposures in a herd window drop the oldest markers; the durable farm-level episode still carries the cause, so the loss is limited to the pre-episode pending block.
- **Exact fix**: rely on the episode as the authority (already written in the same call) and treat markers as a display cache; no cap change required. Document that in the function comment.
- **Negative regression**: nine exposures -> episodes all retained; markers capped but no confirmed episode lost.
- **Positive regression**: an episode with an ended stamp stops blocking; a marker for it ages out.
