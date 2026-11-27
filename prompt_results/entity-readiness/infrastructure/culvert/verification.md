# Verification record — culvert

## Scope performed

- All non-test `lat.md/*.md` + root `README.md`/`CHANGELOG.md`; focus `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `tool-catalog.md`, `state-model.md`, `invariants.md`, `simulation.md`, `tools.md`, `tool-plumbing.md`, `tool-domains.md`.
- Source: `engine/infrastructure-assets.ts` (full), `engine/infrastructure-service.ts` (full), `engine/automation.ts`, `engine/events.ts`, `engine/tile-drainage.ts`, `engine/scoring-nav-helpers.ts`, `engine/scoring.ts`, `engine/housing.ts`, `engine/scheduler/index.ts`, `engine/crop-operations.ts`, `engine/state/invariants.ts`, `tools/registry/infrastructure.ts` (full), `tools/registry/field-work-irrigation-gates.ts`, `tools/input-schema-fallbacks.ts`.

## Not performed

- No `bun test`, full check chain, live provider, dispatcher probe, or `lat` semantic search. No **runtime-probed** claim.

## Evidence ledger

| Class | Use |
|---|---|
| S | All stage traces and CUL-01…05 |
| CA | Design-doc context |
| R | 0 |
| H | 0 |

## Symbol status

| Cited symbol | Status |
|---|---|
| `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureDueDay` (culvert → 120), `addInfrastructureAsset`, `assertInfrastructureState` | present/live (S) |
| `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `applyStructureConstruction`, `applyInfrastructureConstruction` | present/live (S) |
| `infrastructureBlocksField`, `failedInfrastructureKinds`, `structureProvidesService`, `failedStorageSpoilageFactor`, `applyStructureWeatherDamage` | present/live; storm asset path unwired from events (CUL-01) |
| `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, `STRUCTURE_DAMAGE_EVENT_IDS` | caps live, published set unused (S) |
| `FAILED_BIN_SPOILAGE_STEP`, `powerAvailable`, `advancePowerNight`, `theftDeterrenceFactor` | present; no culvert-specific consumer (S) |
| `runTick`, `buildObservation`, `computeNav`, `assertStateInvariants` | present/live (S) |

## Conclusion

Technical support: **Partially functional**. Economic viability: **Not verifiable (source-only)**. No runtime success claimed.
