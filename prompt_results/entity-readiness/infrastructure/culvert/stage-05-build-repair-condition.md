# Stage 5: Build, repair and condition restoration

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Path | Behaviour | file:line | Evidence |
|---|---|---|---|
| Cash repair | condition 100, failed false, inspection stamped, repairCost repairs/cash | `src/farmbench/tools/registry/infrastructure.ts:291-380`; `src/farmbench/engine/infrastructure-assets.ts:996-1061` | source-verified |
| Construct repair | completed bound `construct` order -> +10 condition, idempotent on order id, no second cash charge | `infrastructure-assets.ts:1063-1151`; `CONSTRUCT_CONDITION_GAIN_PCT` `:110` | source-verified |
| Binding | order must be complete `construct_infrastructure` for this asset | `tools/registry/infrastructure.ts:310-340` | source-verified |
| Rejections | `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED` | `tools/registry/infrastructure.ts:300-370` | source-verified |

A rejected repair leaves state untouched; a completed construct order can never
restore the same asset twice. Stage verdict: **fully functional**.
