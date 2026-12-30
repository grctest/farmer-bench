# 6. Interaction with the enterprise it serves

## Scope

Search for a live consumer of this culvert's condition: `structureProvidesService`
is called only for barn/shed and `failedStorageSpoilageFactor` only for a linked
bin, silo or flower cooler. If no live read consumes the `culvert` condition,
record that as the finding rather than assuming the interaction exists; if one
does, require it to change persisted service state and not only publish a
notice.

## Verdict

**Partially functional.** A failed culvert *does* have live, persisted effects:
it blocks field work through `infrastructureBlocksField`, derates tiled
drainage through `field.drainage.assetServiceFactor`, and adds flood-runoff
exposure through persisted runoff stamps. `structureProvidesService` and
`failedStorageSpoilageFactor` do not consume a culvert. The persisted general
field derate (`field.infrastructureServiceFactor`) has no reader, and the culvert
has no *positive* service when healthy (CULVERT-05 / CULVERT-06).

## Evidence matrix

| Consumer | Reads culvert condition? | Live? | Evidence class | Source |
|---|---|---|---|---|
| `structureProvidesService` | no — structures only | n/a | source-verified | `infrastructure-assets.ts` 1365–1371 (`structure.condition > 20`); housing/lay-up gates read structures |
| `failedStorageSpoilageFactor` | no — grain_bin / silo / flower_cooler only | n/a | source-verified | `infrastructure-assets.ts` 1387–1423; Night shrink (`crop-quality.ts` 1401), market (`market-system.ts` 652), `store_grain` gate (`registry/storage.ts` 2686) |
| `infrastructureBlocksField` | yes (failed only) | yes | source-verified | `infrastructure-assets.ts` 1438–1448; consumed by scheduler (4 gates), field status, fuel-layer gates |
| `drainageAssetServiceFactor` → `field.drainage.assetServiceFactor` | yes (failed → 0.55) | yes, only for tiled fields | source-verified | `infrastructure-service.ts` 215–227; `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` line 275 |
| `fieldInfrastructureServiceFactor` → `field.infrastructureServiceFactor` | yes (failed → 0.55) | **no reader** | source-verified | written by `applyInfrastructureServiceDerates` (262–289); only its own equality check reads it (CULVERT-05) |
| Runoff stamps → `floodRunoffExposureBonusPct` | yes (new failure only) | yes | source-verified | `stampDrainageRunoff` called from `advanceInfrastructureNight`; `floodRunoffExposureBonusPct` called by `applyFloodAssetExposure` |
| `failedInfrastructureKinds` | yes (any failed kind) | yes | source-verified | irrigation gate (`field-work-irrigation-gates.ts` 40) and pasture gate (`housing.ts` 589) |
| `failedInfrastructureCount` | no culvert branch | n/a | source-verified | `failedInfrastructureCount(state, 'barn')` only (`housing.ts` 470) |

## Complete trace (live culvert service path)

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_infrastructure_status`, `get_drainage_status`, `start_work_order` (pauses) | source-verified |
| Availability predicate | all phase-compatible; `get_drainage_status` returns per-field tile rows | source-verified |
| Handler / engine | `infrastructureKindFactor` (culvert derate 0.55) → `drainageAssetServiceFactor` → `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | `scheduler/index.ts` field gate; `advanceInfrastructureNight` failure roll | source-verified |
| Persisted state & invariants | `field.drainage.assetServiceFactor` (0.55 on failure, 1 on repair), `field.infrastructureServiceFactor`, `extendedSystems.infrastructure.runoffStamps`; `assertInfrastructureState` bounds the stamps | source-verified |
| Observation | `field.drainage` object in observation; `get_drainage_status` row includes `infrastructureServiceFactor: drainage.assetServiceFactor ?? 1`; `assetWatch` row affects `field_access`, `drainage` | source-verified |
| Ledger/NAV | `field.drainage.assetServiceFactor` scales the tile effective coefficient and therefore tile NAV via `fieldTileValueCents` (scoring.ts ~825–850) | source-verified |
| Exact source symbols | `infrastructureKindFactor`, `drainageAssetServiceFactor`, `applyInfrastructureServiceDerates`, `effectiveDrainageCoefficientMmPerDay`, `fieldTileValueCents` | source-verified |

## Notes

- A culvert on a field **without** tile drainage has no persisted service
  derate: `applyInfrastructureServiceDerates` only writes
  `field.drainage.assetServiceFactor` when `field.drainage !== undefined`, and
  the general `field.infrastructureServiceFactor` is unread (CULVERT-05). The
  only untiled consequence is the coarse `failed` block (which is still
  material: no field work orders dispatch).
- `fieldTileValueCents` uses the persisted effective drainage coefficient, so
  the culvert derate also lowers the tile NAV on a tiled field — one more
  effective path.
- `structureProvidesService` and `failedStorageSpoilageFactor` were not changed
  for culvert and do not read it; no finding is raised for that absence because
  they are barn/storage authorities.
