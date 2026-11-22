# Stage 4 — Delegation: handing orders and chores to the foreman

**Agent goal:** hand a queued work order to a hand under the foreman, respect the foreman's spend authority, and have the order actually change state — not just emit a notice.

**Intent:** `lat.md/scheduler.md#Work orders` says agents create orders through tools and the scheduler decides who works next (`:7-11`); `#Supervisor hierarchy` says `delegate_work_order` hands a queued order to a qualified hand, delegating a `proposed` order queues it, and foremen may only re-delegate chores in `FOREMAN_TASK_ALLOWLIST` and may not hand off spray or harvest orders (`:53-55`). `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` says `setSpendLimit` bounds delegated spend and `delegateWorkOrder` returns `APPROVAL_REQUIRED` for an over-limit order (`lat.md/machinery-labor.md:59`). `lat.md/tool-domains.md#Work-order tools` covers create/activate/cancel (`lat.md/tool-domains.md:25-29`).

## What works now (verified)

- **Delegation is a real state mutation.** `delegateWorkOrder` (`src/farmbench/engine/delegation.ts#delegateWorkOrder:435-495`) validates manager (`MANAGER_NOT_FOREMAN`), order (`UNKNOWN_WORK_ORDER`, `WORK_ORDER_NOT_QUEUED`), worker (`UNKNOWN_WORKER`), foreman operation blocklist (`FOREMAN_NOT_AUTHORISED`), spend authority (`APPROVAL_REQUIRED`) and operator qualification (`OPERATOR_NOT_QUALIFIED`), then flips `proposed → queued`, stamps `operatorId` and appends a `WORK_ORDER_DELEGATED` notice. The tool has a hand-written closed schema (`src/farmbench/tools/registry/delegation.ts`).
- **Seed-1 probe, approval gating:** with a 1¢ spend limit on foreman W-1, `delegate_work_order(WO-001 → W-2, manager W-1)` on a 40-acre `till` order returned `APPROVAL_REQUIRED`; after raising the limit via `manage_workforce action=spend_limit`, the same call returned `OK` and the order became `{"status":"queued","operator":"W-2"}`. The check is `acres * DELEGATED_SPEND_CENTS_PER_ACRE <= spendLimitCents` (`src/farmbench/engine/workforce.ts#withinSpendAuthority:364-375`, setter at `#setSpendLimit:341-362`). A non-foreman manager returned `MANAGER_NOT_FOREMAN`.
- **Foreman restrictions reach both surfaces.** `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` is enforced for work orders (`delegation.ts:296-301,459-461`); `FOREMAN_TASK_ALLOWLIST` (9 chore kinds) is enforced in `assign_task` (`src/farmbench/tools/registry/labor.ts:742-766`), and the `assign_task` description now lists the allowlist explicitly (`:682`), closing the v2 discoverability residual.
- **Chore delegation is real.** `assign_task` calls `planChore` with `managerId`, `skillFactor: workerSkillFactor(...)` and a scored instruction; seed-1 probe produced `instructionQuality: 'specific'`, `workQuality: 'good'`, `supervisorId: 'W-1'`, real hours/pay and a lifecycle task ticket (`labor.ts:767-799`; `src/farmbench/engine/task-assignments.ts#planChore:597-767`). Vague wording still costs 1.5x hours and onboarding 1.25x (`:717-719`).
- **Capacity is honest.** The delegated `operatorId` is bound by the scheduler while the hand is free and qualified; `get_action_capacity` reports the same state-derived slots used by the scheduler (v2 CF-1 fixed and still correct).

## What is broken or missing now

- **Info — a configuration burst exceeds one phase's round budget.** Seed-1 probe: after eight setup calls on day 1 the session entered reflection, and `delegate_work_order` and `manage_workforce` then returned `PHASE_NOT_ALLOWED {"phase":"reflection"}`. Delegation still worked once those calls were moved to a fresh session (probe A above), so this is the documented three-phase round budget (`lat.md/simulation.md#Phase clock:7-11`), not a handler fault. An absentee manager should batch autonomy/spend/order setup early or across days; the tool descriptions do not warn about this.
- **Info — no per-round delegated-work alert.** `WORK_ORDER_DELEGATED` and `WORK_ORDER_REASSIGNED` notices live on the order/in notices; `buildObservation` alerts cover proposed/queued/paused orders but not a delegated-work or reassignment summary (`src/farmbench/engine/observe.ts:866-907`). The agent must call `get_delegation_status` or `get_work_orders`.

No functional defect blocks delegation in this stage.

## How to fix

1. Add a delegated-work / reassignment alert to `buildObservation` and name `get_delegation_status` in it.
2. Add a short note to `delegate_work_order` / `manage_workforce` descriptions that a burst of setup calls can exhaust a phase's round budget.
3. Preserve the `APPROVAL_REQUIRED`, allowlist, blocklist and proposed→queued behaviours; they are correct.
