# Stage 1: Identity, registration and discovery

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Kind registered | `INFRASTRUCTURE_ASSET_KINDS` includes `culvert` | `src/farmbench/engine/infrastructure-assets.ts:161-175` | source-verified |
| Due day | `infrastructureDueDay('culvert') = 120` | `src/farmbench/engine/infrastructure-service.ts:47-76` | source-verified |
| Registration cost | `infrastructureRegistrationCostCents('culvert') = 100_000` | `infrastructure-service.ts:85-94` | source-verified |
| Add asset | unique id, known kind, condition 0-100, due day from kind, repair cost, registration year | `infrastructure-assets.ts:734-775` | source-verified |
| Public registration | `register_infrastructure_asset` ignores caller condition/due/repair (echoed), charges 100,000 c structures/cash, repair 15,000 c | `src/farmbench/tools/registry/infrastructure.ts:135-235` | source-verified |
| Bounds | `assertInfrastructureState` | `infrastructure-assets.ts:3073-3160` | source-verified |
| Discovery | `get_infrastructure_status` with overdue, service and enabling tool | `tools/registry/infrastructure.ts:392-440` | source-verified |

Stage verdict: **fully functional**.
