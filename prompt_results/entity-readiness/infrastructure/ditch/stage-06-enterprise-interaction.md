# Stage 6: Interaction with the enterprise it serves

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

`structureProvidesService` is only called for barns/sheds
(`src/farmbench/tools/registry/housing.ts:323`,
`src/farmbench/tools/registry/machinery-logistics.ts:1559`) and
`failedStorageSpoilageFactor` only for a linked bin/silo
(`src/farmbench/engine/market-system.ts:642`,
`src/farmbench/tools/registry/storage.ts:2427`). Neither consumes a `ditch`.

A live read of the ditch condition **does** exist through drainage service:

| Link | Symbol | file:line | Evidence |
|---|---|---|---|
| Drainage kinds | `DRAINAGE_ASSET_KINDS = [ditch, culvert, lane, field_entrance]` | `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| Combined factor | `drainageAssetServiceFactor` multiplies each kind's `infrastructureKindFactor` | `infrastructure-service.ts:212-229` | source-verified |
| Persisted to field | `applyInfrastructureServiceDerates` writes `drainage.assetServiceFactor` | `infrastructure-service.ts:265-290` | source-verified |
| Consumed | `effectiveDrainageCoefficientMmPerDay` multiplies it into tile drainage, which feeds waterlogging relief, trafficability and soil water | `src/farmbench/engine/tile-drainage.ts:185-203`, `:229-243`, `:293-331`, `:387-426` | source-verified |

A failed ditch drops its service factor to the published 0.45 floor
(`INFRASTRUCTURE_SERVICE_DERATES.ditch`, `infrastructure-service.ts:161-177`),
and a damaged (not failed) ditch lowers it proportionally from condition. The
service change is persisted field state, not only a notice. Stage verdict:
**fully functional**.
