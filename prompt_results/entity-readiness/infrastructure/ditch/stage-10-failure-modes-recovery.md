# Stage 10: Failure modes and recovery

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Failure | Observable as | Recovery | file:line | Evidence |
|---|---|---|---|---|
| Overdue inspection | due notice + status `enablingTool: inspect_infrastructure_asset` | inspect | `src/farmbench/engine/infrastructure-assets.ts:3262-3298`; `tools/registry/infrastructure.ts:392-440` | source-verified |
| Failed asset | `INFRASTRUCTURE_FAILED(_KIND)` notice, NAV write-down, service derate | repair | `infrastructure-assets.ts:3299-3400` | source-verified |
| Blocked field | order paused/skipped with asset ids/kinds and repair tool | repair | `src/farmbench/engine/scheduler/index.ts:959-985` | source-verified |
| Storm/flood damage | condition and `stormDamagePct` drop, `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` | repair or construct | `infrastructure-assets.ts:1440-1462`, `:1930-1960` | source-verified |
| Repair refusals | `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED` | borrow / start_work_order | `tools/registry/infrastructure.ts:300-370` | source-verified |
| Lien-blocked sale | **not applicable**: no infrastructure-asset sale outlet is registered | - | `tools/registry/infrastructure.ts` (no sell action) | source-verified |

Every rejection is specific and non-destructive: the repair handler checks cash and
binding before any mutation, and a rejected construct path returns the original
state. A repair cannot mint condition or cash: it either charges the recorded
cost or applies a bounded +10 from a completed order once.
Stage verdict: **fully functional**.
