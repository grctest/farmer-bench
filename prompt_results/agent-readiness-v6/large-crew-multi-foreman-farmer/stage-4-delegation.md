# Stage 4 — Delegation

**Question:** Do `delegate_work_order` bindings use qualified rested hands under the owner/foreman, with approval/allowlist gates, scheduler-owned progress and non-destructive recovery including `rest_until_fit`?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `delegateWorkOrder` exported and tool-backed | `src/farmbench/engine/delegation.ts#delegateWorkOrder` line 590; `tools/registry/delegation.ts:291` | source-verified | Pass |
| `APPROVAL_REQUIRED`, `FOREMAN_TASK_ALLOWLIST`, `WORK_ORDER_REASSIGNED` codes | `engine/delegation.ts:428`; `LIVESTOCK_SALE_GATE_CODES`-style code catalog | source-verified | Pass |
| Foremen cannot re-delegate spray/harvest | `FOREMAN_TASK_ALLOWLIST` / `foremanTaskAllowed` at `delegation.ts:442` | source-verified | Pass |
| Scheduler owns progress/fuel/wear | `engine/scheduler/index.ts#runScheduler` line 599 | source-verified | Pass |
| Capacity grows with employed hands | `engine/scheduler/capacity.ts#capacityResourcesForState` line 194; `remediation-state.md` (crew = 1 + employed) | source-verified | Pass |
| `OPERATOR_EXHAUSTED` recovery hint | `lat.md/agent-readiness`/scenario prompt; `rest_until_fit` in `labor.ts` | source-verified (capability) | Partial |
| Delegation Night pass live | `labor-system.ts:686,775,791` | source-verified | Pass |

## Trace

- **Public tools:** `delegate_work_order`, `assign_report`, `get_task_queue`, `activate_work_order`, `repair_machine`, `rest_until_fit`.
- **Handler:** checks worker employment, rest/fatigue, qualification, supervisor chain, spend authority and foreman allowlist before converting a proposal to a delegated/queued order.
- **Engine mutation:** work-order `assignedTo`, approval state, reassignment stamps.
- **Night caller:** `advanceDelegationNight` plus scheduler dispatch; worker fatigue recovered at Night.
- **Observation:** task queue with approval/blocker states; alerts naming enabling tools.
- **Ledger/NAV:** wages accrue from completed hours; work completion posts crop/livestock effects.

## What works

Delegation is a real state mutation with a single scheduler owning progress, fuel and wear, so a delegated order cannot be advanced by a duplicate tool path. Foremen are constrained by an explicit allowlist and cannot re-delegate sensitive work. Employed hands genuinely raise `capacityResourcesForState`, so the crew is not cosmetic.

## What is broken or missing

The `OPERATOR_EXHAUSTED` hint advertises `rest_until_fit`, but that tool is dispatcher-owned and centred on the **owner**; for an exhausted hired worker the recovery path is less direct (worker rest is Night-driven). An agent may be told to call a tool that does not address the blocked worker. `APPROVAL_REQUIRED` work stays queued without a published approver identity in the task queue.

## Fix

Return `blockedWorkerId` and a worker-specific `enablingTool` (e.g. `manage_workforce action:run_round` or a Night-rest hint) for `OPERATOR_EXHAUSTED`, and include `approverId` in `APPROVAL_REQUIRED` task rows.

## Regression scenarios

- **Positive:** delegate a harvest to a rested, certified hand → queued/active order → scheduler completes it and wages accrue once.
- **Negative:** delegate spray to a foreman who would re-delegate → `FOREMAN_TASK_ALLOWLIST` refusal with no order mutation; an exhausted worker returns a worker-specific recovery hint.
