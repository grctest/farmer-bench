# Stage 6: Interaction with the enterprise it serves

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

`structureProvidesService` is called only for barns/sheds and
`failedStorageSpoilageFactor` only for linked bins/silos, so neither reads a
culvert. The live culvert consequence is drainage service:

| Link | file:line | Evidence |
|---|---|---|
| `DRAINAGE_ASSET_KINDS = [ditch, culvert, lane, field_entrance]` | `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| `drainageAssetServiceFactor` multiplies each kind's factor | `infrastructure-service.ts:212-229` | source-verified |
| persisted to `drainage.assetServiceFactor` | `infrastructure-service.ts:265-290` | source-verified |
| consumed by `effectiveDrainageCoefficientMmPerDay` -> tile drainage -> waterlogging/trafficability | `src/farmbench/engine/tile-drainage.ts:185-203`, `:229-243`, `:293-331`, `:387-426` | source-verified |

A failed culvert drops to the published 0.55 floor
(`INFRASTRUCTURE_SERVICE_DERATES.culvert`, `infrastructure-service.ts:161-177`);
lower condition lowers it proportionally. This changes persisted field water,
not just a notice. Stage verdict: **fully functional**.
