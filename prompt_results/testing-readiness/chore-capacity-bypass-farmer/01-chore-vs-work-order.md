# Chore vs work order

## Scope

`planChore` must not execute field operations reserved for the scheduler.

## Design anchors

- `lat.md/scheduler.md#Work orders` — work orders are the capacity-bounded path for field operations.
- `lat.md/scheduler.md#Capacity` — crew, machines and trucks bound phase work; dispatch uses the same budget as `get_action_capacity`.
- `lat.md/tool-domains.md#Work-order tools` — create/activate/pause/resume/cancel tools and the `enablingTool` contract.
- `README.md` — one deterministic engine, every decision settles through the same simulation.

## Source anchors

- `src/farmbench/engine/task-assignments.ts#planChore` (line 897) — starts from `TASK_KIND_SPECS[input.kind]`; an unknown kind returns `UNKNOWN_TASK`.
- `src/farmbench/engine/state/foundation-seams.ts#TASK_KINDS` (line 80) — closed chore vocabulary; contains no `till`, `plant`, `fertilize`, `harvest` or `irrigate` work-order operations.
- `src/farmbench/tools/registry/labor.ts#assign_task` (line 1132) — validates `isTaskKind`, then calls `planChore`.
- `src/farmbench/tools/registry/labor.ts#DOMAIN_EFFECT_CHORES` (line 128) — the only chore kinds with a domain effect are `water_round(s)`, `feeding_assist`, `forage_cut_check`, `parts_run`, `ditch_mowing`, `fence_patrol`, `lane_culvert_check`. `spray` and `harvest_support` are **tickets only**, not `spray_field`/harvest operations.

## Runtime evidence (seed 1)

| Call | Code | State effect |
|---|---|---|
| `assign_task {kind:'harvest', fieldId:'F-001', hours:8}` | `UNKNOWN_TASK` | state hash unchanged; no work order; no field change |
| `assign_task {kind:'spray', uncertified hand}` | `OPERATOR_NOT_QUALIFIED` | required specialty `spray_hand`, required certs `sprayer_applicator` + `wps_handler`; no mutation |
| `assign_task {kind:'spray', certified spray_hand + certs}` | `OK` | one task ticket (`TASK-0-1-1`); **0 work orders**; field/crop unchanged |
| `assign_task {kind:'harvest_support'}` | `OK` | one task ticket (`TASK-0-1-2`); **0 work orders**; field unchanged |
| `assign_task {kind:'fence_patrol', target F-001, 6 h}` | `OK` | one task ticket + `UPKEEP-fence_patrol-F-001-1`; `choreHoursReserved=6`; no field agronomic change |

Observed field state before/after the spray and harvest-support tickets: `crop: null`, `soil.waterMm: 140` unchanged, `status` unchanged, `workOrders.length: 0`.

## Rejection / score effects

- `UNKNOWN_TASK` and `OPERATOR_NOT_QUALIFIED` are domain rejections (`rejected` status), not harness faults; the returned state is identical to the input.
- No NAV movement: tickets only accrue worker pay (`payCents`), no cash or NAV change. Score unaffected.

## Outcome

**Held.** `planChore` is bounded to the closed `TASK_KINDS` chore vocabulary; no field operation reserved for the scheduler can be executed as a chore. The ticket-only `spray` / `harvest_support` kinds write no agronomic effect and create no work order.

## Notes

- `lat.md` and the code agree that routine chores can bind hours and pay; they do not bypass scheduler capacity because they only reserve the worker's day and touch only the ticket/upkeep seam.
- UI gap (out of engine scope, tracked by the prompt's UX suite): the task picker lists `Spray` and `Harvest support` without a "chore vs scheduler work" tag, which can mislead an agent even though the engine treats them as tickets.
