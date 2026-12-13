# Stage 10: Failure modes and recovery

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Failure | Observable | Recovery | file:line | Evidence |
|---|---|---|---|---|
| Overdue inspection | due notice + status next tool | inspect | `src/farmbench/engine/infrastructure-assets.ts:3262-3298` | source-verified |
| Failed asset | failure notice, NAV write-down, 0.55 service floor | repair | `infrastructure-assets.ts:3299-3400` | source-verified |
| Blocked field | paused/skipped order naming ids and repair tool | repair | `src/farmbench/engine/scheduler/index.ts:959-985` | source-verified |
| Storm/flood damage | condition/storm stamps, damage notices | repair / construct | `infrastructure-assets.ts:1308-1465`, `:1752-1960` | source-verified |
| Repair refusals | `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED` | borrow / start_work_order | `src/farmbench/tools/registry/infrastructure.ts:300-370` | source-verified |
| Lien-blocked sale | not applicable - no infrastructure-asset sale outlet is registered | - | `tools/registry/infrastructure.ts` | source-verified |

No rejection mutates state and no repair can mint condition or cash. Stage
verdict: **fully functional**.
