# Stage 7 - Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Injury gates availability | `workerAvailable` (`labor.ts:491-502`); `rollInjury` private (`labor-system.ts:245`) | source-verified |
| Milk-quality gates exist | bulk-tank cap `BULK_TANK_CAPACITY_L` (`src/farmbench/engine/dairy-operations.ts`); withdrawal handling in food-safety path | source-verified |
| MILK-01 prior caveat | specialty persists on the worker seam, not in `WorkerState` - not re-confirmed | historical |

## Trace

- Tool: collect
- Mutation: milk lot
- Symbols: `workerAvailable`, `BULK_TANK_CAPACITY_L`
- Class: source-verified / historical

## Assessment

Partial: health gates are real, but the prior MILK-01 persistence caveat was not re-confirmed in this pass.
