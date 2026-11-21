# Stage 4 — Delegation

Intended behavior: the agent hands queued/proposed work orders and one-off chores to qualified hands under a foreman, with over-limit approval gating, foreman allow/block lists, proposed→queued conversion and reassignment notices (`lat.md/scheduler.md#Work orders`, `lat.md/scheduler.md#Supervisor hierarchy`, `lat.md/tool-domains.md#Work-order tools`).

## What works now

- **`delegate_work_order` is exposed and functional.** `src/farmbench/tools/registry/delegation.ts:243-292` registers it (state-gated until first hire) and passes `operatorQualifiedForOperation` into the engine. `delegateWorkOrder` (`src/farmbench/engine/delegation.ts:435-495`) validates the manager, order status, worker employment, foreman operation restrictions, spend authority and operator qualification, then mutates `workOrders[index].operatorId` and appends a `WORK_ORDER_DELEGATED` notice (`:471-493`).
- **All documented guards are live:**
  - `APPROVAL_REQUIRED` on over-limit orders (`:462-464`, via `withinSpendAuthority`).
  - `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` (`:296-301`); a foreman delegating those returns `FOREMAN_NOT_AUTHORISED` (`:459-461`).
  - Proposed→queued conversion (`:474`) and qualification rejection `OPERATOR_NOT_QUALIFIED` (`:465-470`).
  - Unknown order / not-queued results carry `enablingTool: 'get_work_orders'` / `'activate_work_order'` (`delegation.ts:283-287`).
- **Chore delegation reaches work grading.** `assign_task` (`src/farmbench/tools/registry/labor.ts:671-997`) resolves a standing foreman from the worker seam even when the caller names the owner (`:757-766`) and passes `managerId` plus `workerSkillFactor` into `planChore` (`:767-799`), closing CF-6 and v2 NEW-1. **Seed-1 probe:** `assign_task({kind:'ditch_mowing', workerId:'W-3', managerId:'W-2', ...})` returned `supervisorId: "W-2"` and `workQuality: "fair"`.
- **Foreman chore allowlist is enforced and documented.** `FOREMAN_TASK_ALLOWLIST` (`src/farmbench/engine/delegation.ts:278-293`) is checked in `assign_task` (`:747-753`); the codes are now listed verbatim in `assign_task`'s and `get_org_chart`'s descriptions (`labor.ts:682`, `delegation.ts:95`), closing v2 NEW-2. Probe: `ditch_mowing` (critical but allowlisted) succeeded under a foreman.
- **Scheduler owns progress and reassignment.** The engine emits `WORK_ORDER_REASSIGNED` when the delegated hand is unavailable, and activation honours the delegated-hand preference; capacity now derives from headcount (`capacity.ts:55-78`) and `runScheduler` uses `capacityResourcesForState` (`src/farmbench/engine/scheduler/index.ts:263`).

## What is broken or missing now

- No functional defect remains in this stage. Residual observations:
  - The allowlist still excludes most `critical: true` chores (`night_check`, `lambing_watch`, `scouting_transect`, `spray_guard`, `harvest_support`; `src/farmbench/engine/task-assignments.ts:41-127`). This now matches the tool descriptions, so it is a deliberate policy, not a discovery trap.
  - `delegate_work_order` returns data `{orderId, workerId, managerId}` but not the `workOrderId`/`workOrderStatus`/`enablingTool` triple that crop-work creation returns (`lat.md/tool-domains.md#Work-order tools`); the agent can find the work order with `get_work_orders` via the rejection hints. Low-priority response-shape nicety.

## Exact fixes

- Optional: include `workOrderId`, `workOrderStatus: 'queued'` and the resolved `operatorId` in the success payload of `delegate_work_order` (`delegation.ts:269-274`) for symmetry with `maybeActivateCropWorkOrder`; not required for functionality.
- Preserve `FOREMAN_BLOCKED_OPERATIONS`, `FOREMAN_TASK_ALLOWLIST`, `withinSpendAuthority` gating and the shared qualification predicate — all are working.

**Stage verdict:** exposed, reachable, functional. Delegation mutates real work-order/task state, enforces approval and foreman restrictions, and hands progress to the scheduler.
