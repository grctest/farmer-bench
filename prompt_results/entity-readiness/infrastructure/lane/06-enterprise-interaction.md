# 06 — Interaction with the enterprise it serves

## Scope

Find the live consumers of a lane's condition. `structureProvidesService` is only for barns/sheds and `failedStorageSpoilageFactor` only for a linked bin/silo/flower cooler, so a lane must be traced through `drainageAssetServiceFactor`, `fieldInfrastructureServiceFactor` and the field block.

## Evidence matrix

| Consumer | Source | Read of lane condition? | Persisted service change | Status | Evidence |
|---|---|---|---|---|---|
| Tile drainage | `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (line 275 reads `field.assetServiceFactor`) | yes via `drainageAssetServiceFactor` → `applyInfrastructureServiceDerates` writes `field.drainage.assetServiceFactor` | yes — effective drainage mm/day × 0.75 floor on a failed lane; condition-linear in between | **pass** (only on fields with tile installed) | source-verified |
| General field derate | `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` → `field.infrastructureServiceFactor` | written only | **no reader anywhere** | **FAIL** — LANE-05 | source-verified |
| Field-access block | `infrastructureBlocksField` + `infrastructureFieldGate` (scheduler, status) | yes | yes — work orders pause | **pass** | source-verified |
| Structure service | `structureProvidesService` | no (barn/shed only) | — | n/a (correct) | source-verified |
| Storage spoilage | `failedStorageSpoilageFactor` | no (grain_bin/silo/flower_cooler only) | — | n/a (correct) | source-verified |
| Housing capacity | `barnCapacityLossHead` | no (barn only) | — | n/a (correct) | source-verified |
| Power / security | `powerAvailable`/`generatorUsable` (pump/generator), `theftDeterrenceFactor` (fence/gate) | no | — | n/a (correct) | source-verified |

## Trace

1. A lane failure runs `applyInfrastructureServiceDerates` inside `inspectInfrastructureAsset` / `advanceInfrastructureNight` / `applyStructureWeatherDamage` / `applyFloodAssetExposure` / `repairInfrastructureAsset`.
2. `drainageAssetServiceFactor(state, fieldId)` multiplies `infrastructureKindFactor(state, kind, fieldId)` for the four drainage kinds. For `lane`, `INFRASTRUCTURE_SERVICE_DERATES.lane = 0.75`, so a failed lane yields a 0.75 multiplier and a worn lane yields `0.75 + 0.25 × ((condition − 20)/80)`.
3. That factor is persisted to `field.drainage.assetServiceFactor` (only when the field has a `drainage` object) and read by `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, which multiplies the design coefficient and therefore `dailyTileDrainageMm`, waterlogging and trafficability. This is a persisted service change, not just a notice.
4. `fieldInfrastructureServiceFactor` (the new general derate) is computed for every field and persisted to `field.infrastructureServiceFactor`; no file in `src/` reads it.
5. A failed lane also blocks scheduling on the field (`stage 04`), which is the main operational consequence.
6. `structureProvidesService`, `failedStorageSpoilageFactor` and `barnCapacityLossHead` never read a lane — correct by design, and no lane/spoilage interaction is claimed.

## Findings

- **LANE-05 (Medium):** general field derate is dead state; on an un-tiled field the lane has *no* service consequence beyond the block.
- **LANE-16 (Medium, economic):** no consumer credits a healthy lane with a positive service; its only service lever is a penalty when it fails.
- **LANE-15 (Low):** asset-watch lists `field_access` only, omitting the drainage affect.

## Verdict

- **Partially functional** — a lane's failed state does change persisted drainage service on tiled fields, but the general field service factor has no reader and the healthy lane serves nothing.
- Evidence class: `source-verified`; `runtime-probed`: none.
