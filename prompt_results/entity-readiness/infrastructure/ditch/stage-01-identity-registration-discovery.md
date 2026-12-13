# Stage 1: Identity, registration and discovery

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Kind is registered | `INFRASTRUCTURE_ASSET_KINDS` includes `ditch` | `src/farmbench/engine/infrastructure-assets.ts:161-175` | source-verified |
| Due day | `infrastructureDueDay('ditch') = 90` | `src/farmbench/engine/infrastructure-service.ts:47-76` | source-verified |
| Registration cost | `infrastructureRegistrationCostCents('ditch') = 100_000` | `infrastructure-service.ts:85-94` | source-verified |
| Add asset | `addInfrastructureAsset`: unique id, valid kind, condition 0-100, `dueDay = input.dueDay ?? infrastructureDueDay(kind)`, repair cost whole cents, registration year | `infrastructure-assets.ts:734-775` | source-verified |
| Public registration | `register_infrastructure_asset` ignores caller `conditionPct`/`dueDay`/`repairCostCents` (echoed), charges 100,000 c structures/cash, sets repair 15,000 c | `src/farmbench/tools/registry/infrastructure.ts:135-235` | source-verified |
| Structural bounds | `assertInfrastructureState`: <=100 assets, unique ids, known field, due day 1-365, condition, failure date | `infrastructure-assets.ts:3073-3160` | source-verified |
| Status tool | `get_infrastructure_status` exposes condition, due day, overdue, service factor, enabling tool | `tools/registry/infrastructure.ts:392-440` | source-verified |

Caller cannot forge a longer due day: the tool always passes
`infrastructureDueDay(kind)`, and the engine clamps only structurally
(1-365). Stage verdict: **fully functional**.
