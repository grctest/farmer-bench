# Stage 07 — Storm, flood and weather damage — pump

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

Public tool/action: `protect_flood_assets` (operations) offers mitigation, but it validates ids only against `state.structures` and `state.machinery.machines` (tools/registry/infrastructure.ts:639-650), so `pump` cannot be protected.
Registration/availability: event effects run inside `createEventSystem` on triggered events and flood nights (events.ts:582-645).
Executed/effective: storm damage calls `applyStructureWeatherDamage` and `applyMachineStormDamage` (events.ts:611-622); flood calls `applyFloodAssetExposure` (:638-643). None of these writes `extendedSystems.infrastructure.assets`, so this asset's condition is unaffected by weather. The published caps are enforced on structures/machines only. A damaged asset therefore cannot feed the same condition and service gates — it is a parallel omission, not a parallel book (finding F-02).
Observation/ledger: `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` notices describe structures/machines, not this asset.
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (pump, due day 110)

PARTIAL live consumer: `field-work.ts#irrigate_field` reads `failedInfrastructureKinds(state, field.id)` and rejects with `IRRIGATION_ASSET_FAILED` when `well` or `pump` is failed (field-work.ts:172-179). This blocks creation of a new irrigation work order and names the failed assets. There is NO live read of pump condition for stock water (`livestock-tick.ts#...` reports stock-water loss from `water_system`, not from the pump asset), and no water-service field on `get_infrastructure_status`.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
