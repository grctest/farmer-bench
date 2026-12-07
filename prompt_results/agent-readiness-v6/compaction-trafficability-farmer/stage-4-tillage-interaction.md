# Stage 4 -- Tillage interaction

`set_tillage_system` (`M/A/E`) and `start_work_order operation=till` (`M/A/E`), bound through
`activate_work_order`; `TILLAGE_POLICIES`/`tillagePolicyFor` and `applyFieldOperationCompletion`.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `set_tillage_system`, `start_work_order`, `activate_work_order` registered |
| Reachable | pass | `M/A/E` |
| Executed | pass | `createOperationWorkOrder` -> `applyFieldOperationCompletion` |
| Effective | pass | residue, erosion, fuel/wear, compaction relief, no-till refusal |
| Observable/recoverable | pass | tillage conflict reasons with enabling path |
| Settled/durable | pass | operation settles once (`crop-operations.ts`) |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `set_tillage_system`, `start_work_order operation=till`, `activate_work_order`.
- Engine: `tillagePolicyFor` (`src/farmbench/engine/tillage-policy.ts:68`),
  `TILLAGE_POLICIES` (`:23`), `tillageSystemForbids`/`tillageConflictReason`
  (`src/farmbench/tools/registry-work-orders.ts:76`),
  `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts`).
- Scheduler: `runScheduler` (`src/farmbench/engine/scheduler/index.ts`).
- Persisted state: `field.tillageSystem`, residue, compaction, machinery hours/wear.
- Source symbol: `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`,
  `#tillagePolicyFor`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`.
- Evidence class: **source-verified**.

## Notes

There is no `till_field` tool; tillage is a work-order operation, as the prompt states. This
stage is fully functional at the source level.
