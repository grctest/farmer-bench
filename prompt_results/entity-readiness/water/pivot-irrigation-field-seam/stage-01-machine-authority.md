# Stage 1: Machine authority

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Gate | Behaviour | file:line | Evidence |
|---|---|---|---|
| Machine capability | an out-of-service or zero-condition machine is refused (`MACHINE_OUT_OF_SERVICE`) | `src/farmbench/engine/scheduler/machine-capability.ts:111-128` | source-verified |
| Irrigation capability | `irrigation_pivot` maps to the `irrigation` capability | `src/farmbench/tools/registry/machinery-logistics.ts:92` | source-verified |
| Activated order binds | `activateOperationWorkOrder` re-derives resources and checks capability | `src/farmbench/tools/registry-work-order-activation.ts`; `src/farmbench/tools/registry-work-orders.ts:364` | source-verified |
| Pivot service | `servicePivot` requires an irrigation system, charges 6,000 c, raises uniformity +8 (or seeds 95 for unmetered) | `src/farmbench/engine/water-operations.ts:633-696` | source-verified |
| Uniformity factor | `pivotUniformityFactor`: >=85 -> 1; else `max(0.5, 0.55+pct/200)`; clogged < 70 | `src/farmbench/engine/water-rights.ts:907-925` | source-verified |
| Uniformity consumption | delivered depth multiplied in settlement | `water-rights.ts:1810-1815`, `:1833-1849` | source-verified |
| Wear | machinery Night reduces `pivotUniformityPct` | `src/farmbench/engine/machinery-system.ts:1355-1366` | source-verified |

The service tool cannot manufacture a pivot on a field with no system
(`NO_IRRIGATION_SYSTEM`, `water-operations.ts:650-667`), and a broken pivot
machine cannot be bound to an irrigation order. Stage verdict: **fully
functional**.
