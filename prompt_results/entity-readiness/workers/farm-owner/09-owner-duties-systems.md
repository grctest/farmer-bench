# 09 — Owner duties and interactions with farm systems

**Stage verdict: partially functional.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| Crop work orders bind through scheduler | `start_work_order` (`registry/scheduler.ts:347`) → `activate_work_order` (`:393`) → `activateOperationWorkOrder` (`registry-work-order-activation.ts:143`) → `operatorQualifiedForOperation` + `reserveWorkOrder`; scheduler dispatch (`scheduler/index.ts:1250-1400`) | source-verified |
| Owner routes a crop work order | `operatorId: 'W-owner'` accepted; `operatorExists` true; activation checks owner wellbeing/fatigue (score<30 or fatigue>=90) and the 12 h projection (`registry-work-order-activation.ts:320-362`) | source-verified |
| Herd chores reach livestock systems | `activateOperationWorkOrder` early-returns `herd_work` (`:185-207`) → `activateHerdWorkOrder` (`herd-work.ts:477-531`) → herd-work session (`herd-work.ts`) | source-verified |
| Herd-work gate coverage | `activateHerdWorkOrder` checks operator existence/busy only — **no `operatorQualifiedForOperation`, no owner fatigue/hour gate** (F-06) | source-verified |
| Machine configuration uses scheduler qualification rules | **Not met** — `configure_machine` (`registry/machinery-configure.ts:148`) never calls `operatorQualifiedForOperation`; switch time is charged only when the bound operator is in `labour.workers` (`machinery-configure.ts:795-820`), so an owner bound to the order accrues no switch hours (F-13) | source-verified |
| Owner-hours tools reach engines | `build_structure` (`registry/structures.ts:532,690-708`), `bin_prep`/`store_root_crop` (`registry/storage.ts:523-556,934-988`), `calibrate_equipment` (`registry/machinery-logistics.ts:225-325`), `manure_storage` (`registry/manure-storage.ts:83-114`), `perennial_blocks` (`registry/perennial-blocks.ts:50-85`) write `workedHoursToday` | source-verified |
| Observations report owner workload alongside workers | `buildObservation` `owner` block publishes fatigue, stress, sleepDebt, hours used/budget, directReports, spanUsed/spanLimit; `readiness.crew` publishes eligible worker availability | source-verified |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — scheduler, herd-work, machine-configure, owner-hours tools | `TOOL_REGISTRY` |
| Reachable | yes for field work; herd work reachable but ungated | `registry-work-order-activation.ts:185` |
| Executed | yes — real engines mutate work-order/session/state | source-verified |
| Effective | partial — herd work bypass (F-06), configure switch time (F-13) | source-verified |
| Observable | yes — owner block + `get_work_orders` + `get_action_capacity` | `observe.ts:6520` |
| Settled / durable | yes — persisted state and invariants | source-verified |
| Repeatable | not re-probed | — |

## Gaps

- **F-06 (Medium):** `herd_work` bypasses owner qualification/fatigue/hour gates.
- **F-13 (Low):** `configure_machine` does not use scheduler qualification rules and skips
  owner switch hours.
- **F-05 (Medium):** direct owner-hour tools use different caps.
