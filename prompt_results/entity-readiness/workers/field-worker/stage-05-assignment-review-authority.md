# Stage 05 — Task assignment and review/delegation authority

## Scope

Verify field work orders bind through `TASK_KIND_SPECS` and `delegateWorkOrder`, and that
`verifyTask` routes field work under owner or foreman review where allowed. Check
`FOREMAN_TASK_ALLOWLIST` interaction (field irrigation/fence-style tasks may be delegable,
crop scouting may not) and that a rejected binding rolls back without consuming hours or a
phantom completion.

## Evidence matrix

| Claim | Tool/symbol | Where | Result | Evidence |
|---|---|---|---|---|
| chore kinds spec'd with minSkill per kind | `TASK_KIND_SPECS` | `task-assignments.ts:54` | pass | source-verified |
| foreman allowlist (chores) | `FOREMAN_TASK_ALLOWLIST` = water_round, water_rounds, records_filing, parts_run, forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check | `delegation.ts:682` | pass | source-verified |
| scouting not foreman-delegable | `scouting_transect` not in allowlist | same | pass | source-verified |
| foreman work-order blocklist | `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` | `delegation.ts:688` | pass | source-verified |
| irrigation-style order delegable by foreman | `foremanCanAssignOrder('irrigate_run')` = true | `delegation.ts:708` | pass | source-verified |
| `delegateWorkOrder` binds operator | sets `order.operatorId`, status proposed→queued, notice | `delegation.ts:845` | pass | source-verified |
| rejected binding does not consume hours | returns `{ok:false}` before mutation (`OPERATOR_EXHAUSTED`, `APPROVAL_REQUIRED`, `OPERATOR_NOT_QUALIFIED`, `FOREMAN_NOT_AUTHORISED`, `NOT_TASK_MANAGER`) | `delegation.ts:845` | pass | source-verified |
| foreman review needs autonomy policy & floor | `verifyTask` `AUTONOMY_POLICY_BLOCKED`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | `delegation.ts:270,45` | pass | source-verified |
| `verify_task` routes field work orders | **only lifecycle tasks or `haul` orders**; other work orders → `UNKNOWN_TASK` | `delegation.ts:290` | **gap** | source-verified |

## Trace

- **Exposed:** `delegate_work_order` (order 120.5), `verify_task` (order 114),
  `get_org_chart`, `get_task_queue`.
- **Reachable:** delegation unlocked after first hire; a foreman is needed for the manager
  id (or the owner).
- **Executed:** `delegateWorkOrder`; scheduler still owns progress, fuel and wear and prefers
  the named hand.
- **Effective:** chosen hand appears on the order; spend authority bounded by
  `MAX_SPEND_AUTHORITY_CENTS` and `withinSpendAuthority`.
- **Observable:** `get_task_queue` reports lifecycle tasks; `readiness` shows
  `foremanAllowlist`, `foremanBlockedOperations`, `taskKindMinSkill`.
- **Rollback:** a rejected binding returns without state change.

## Findings

- **FW-03** (Medium): `verify_task` cannot review a non-haul field work order; field crop
  work orders have no review path, so `advanceWorkerPerformanceNight` never scores them.
- **FW-04** (Medium): a `field` hand with no specialty cannot bind specialty-mapped orders.

## Verdict

**partial** (source-verified) — binding and rollback are correct; review coverage for field
work orders is missing.

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
