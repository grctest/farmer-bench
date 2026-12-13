# Stage 6: Interaction with the enterprise it serves

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

`structureProvidesService` (barns/sheds) and `failedStorageSpoilageFactor`
(linked bins/silos) do not read a lane. The live consequences are field access
and drainage service:

| Link | file:line | Evidence |
|---|---|---|
| Field-work block from a failed lane | `src/farmbench/engine/infrastructure-assets.ts:1249-1261`; `src/farmbench/engine/scheduler/index.ts:959-985` | source-verified |
| Irrigation gate names failed access assets | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| Drainage kinds include lane; factor floor 0.75 | `src/farmbench/engine/infrastructure-service.ts:161-185`, `:212-229` | source-verified |
| Persisted `drainage.assetServiceFactor` consumed by tile drainage | `infrastructure-service.ts:265-290`; `src/farmbench/engine/tile-drainage.ts:185-203` | source-verified |

The consequence is persisted state (orders paused, drainage derated), not only a
notice. Stage verdict: **fully functional**.
