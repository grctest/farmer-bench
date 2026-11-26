# Stage 07 — Storm, flood and weather damage — ditch

Gate classification: **Not functional for this asset kind**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: storm cap 40, flood cap 15 | `src/farmbench/engine/infrastructure-assets.ts:58-61, #applyStructureWeatherDamage:676-686, #applyFloodAssetExposure:995-1001` |
| source-verified: both mutators target only structures and machines | `src/farmbench/engine/infrastructure-assets.ts:689-713,1003-1061` |
| source-verified: live event callers pass no infrastructure asset ids | `src/farmbench/engine/events.ts#createEventSystem:609-616,624-644` |
| source-verified: exported `STRUCTURE_DAMAGE_EVENT_IDS` has no live caller | `src/farmbench/engine/infrastructure-assets.ts:49-55` |
| source-verified: live damage set is `STORM_DAMAGE_EVENT_IDS` incl. storm/wind | `src/farmbench/engine/events.ts#STORM_DAMAGE_EVENT_IDS:73-77` |
| source-verified: fire path writes structure condition directly | `src/farmbench/engine/events.ts:460-518` |

## Full implementation trace

Public tool/action: `protect_flood_assets` (operations) offers mitigation, but it validates ids only against `state.structures` and `state.machinery.machines` (tools/registry/infrastructure.ts:639-650), so `ditch` cannot be protected.
Registration/availability: event effects run inside `createEventSystem` on triggered events and flood nights (events.ts:582-645).
Executed/effective: storm damage calls `applyStructureWeatherDamage` and `applyMachineStormDamage` (events.ts:611-622); flood calls `applyFloodAssetExposure` (:638-643). None of these writes `extendedSystems.infrastructure.assets`, so this asset's condition is unaffected by weather. The published caps are enforced on structures/machines only. A damaged asset therefore cannot feed the same condition and service gates — it is a parallel omission, not a parallel book (finding F-02).
Observation/ledger: `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` notices describe structures/machines, not this asset.
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (ditch, due day 90)

NO live consumer of the ditch condition for drainage service. Tile drainage reads `state.fields[*].drainage.waterwayCondition` inside `effectiveDrainageCoefficientMmPerDay` (src/farmbench/engine/tile-drainage.ts), which is a separate field seam with no link to `extendedSystems.infrastructure.assets`. The only live consequences of a failed ditch are the generic work-order block (`infrastructureBlocksField`) and the generic pasture gate (`housing.ts#canAssignPasture`). `ditch_mowing` is an advisory chore (task-assignments.ts#TASK_KIND_SPECS) with no condition read.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
