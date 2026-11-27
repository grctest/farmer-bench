# Verification record — ditch

## Scope performed

- Read all non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; focus docs `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `tool-catalog.md`, `state-model.md`, `invariants.md`, `simulation.md`, `tools.md`, `tool-plumbing.md`, `tool-domains.md`.
- Source verified: `engine/infrastructure-assets.ts` (full), `engine/infrastructure-service.ts` (full), `engine/scoring-nav-helpers.ts`, `engine/tile-drainage.ts`, `engine/automation.ts`, `engine/events.ts`, `engine/housing.ts`, `engine/farm-security.ts`, `engine/power-system.ts`, `engine/scheduler/index.ts`, `engine/crop-operations.ts`, `engine/agronomy-field-weather.ts`, `engine/scoring.ts`, `engine/observe-alerts.ts`, `engine/state/invariants.ts`, `tools/registry/infrastructure.ts` (full), `tools/registry/field-work-irrigation-gates.ts`, `tools/registry/machinery-logistics.ts`, `tools/input-schema-fallbacks.ts`.

## Not performed

- No `bun test`, no full check chain, no live provider, no dispatcher probe, no `lat` semantic search. All claims S/CA, none R.

## Evidence ledger

| Class | Use |
|---|---|
| S | All 11 stage traces and INF-01…05 |
| CA | Design-doc context for Night ordering, NAV buckets, tool registry contract |
| R | 0 |
| H | 0 |

## Symbol status (prompt-cited)

| Symbol | Status |
|---|---|
| `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureDueDay`, `addInfrastructureAsset`, `assertInfrastructureState` | `infrastructure-assets.ts:134, infrastructure-service.ts:36, infrastructure-assets.ts:242,1293` (S) |
| `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `applyStructureConstruction` | `410,1394,498,470,940` (S) |
| `infrastructureBlocksField`, `failedInfrastructureKinds`, `structureProvidesService`, `failedStorageSpoilageFactor`, `applyStructureWeatherDamage` | `735,722,684,700,751` (S) |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10` | `infrastructure-assets.ts:89` live at `crop-operations.ts:1215` (S) |
| `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, `STRUCTURE_DAMAGE_EVENT_IDS` | `101,104,92` — caps live; published event-id set has no caller (INF-01) |
| `FAILED_BIN_SPOILAGE_STEP = 0.25` | `infrastructure-assets.ts:691`, bin/silo only (S) |
| `powerAvailable`, `generatorUsable`, `advancePowerNight`, `theftDeterrenceFactor` | present/live; no ditch-specific consumer (S) |
| `runTick`, `buildObservation`, `computeNav`, `assertStateInvariants` | present/live (S) |

## Conclusion

Technical support: **Partially functional**. Economic viability: **Not verifiable (source-only)**. INF-01 and INF-02 are source-proven wiring gaps for this asset kind; INF-03/04/05 are partial mechanics/drift. No runtime success claimed.
