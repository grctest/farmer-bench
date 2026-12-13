# Stage 10: Failure modes and recovery

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Failure | Observable | Recovery | file:line | Evidence |
|---|---|---|---|---|
| Overdue inspection | due notice + status next tool | inspect | `src/farmbench/engine/infrastructure-assets.ts:3262-3298` | source-verified |
| Failed asset | failure notice, NAV write-down, raised theft exposure | repair | `infrastructure-assets.ts:3299-3400`; `src/farmbench/engine/farm-security.ts:86-95` | source-verified |
| Pasture blocked | `PASTURE_ASSET_FAILED` + repair tool | repair | `src/farmbench/engine/housing.ts:588-603` | source-verified |
| Storm/flood damage | condition and damage stamps, notices | repair / construct | `infrastructure-assets.ts:1308-1465`, `:1752-1960` | source-verified |
| Repair refusals | `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED` | borrow / start_work_order | `src/farmbench/tools/registry/infrastructure.ts:300-370` | source-verified |
| Lien-blocked sale | not applicable - no infrastructure-asset sale outlet | - | `tools/registry/infrastructure.ts` | source-verified |

Every rejection is specific and non-destructive; no repair mints condition or
cash. Stage verdict: **fully functional**.
