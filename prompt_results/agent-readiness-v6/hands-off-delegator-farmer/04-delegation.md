# Stage 4 - Delegation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional for a hand-off to a valid worker; partially functional as
an authority boundary.** Employment, fatigue, injury, qualification, foreman
allowlists and spend limits are checked. The org tree is not consulted, so a
foreman can delegate to a hand outside their reports.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `delegate_work_order` | order 120, M/A/E, hire + external-labour gated | delegation entry | order operator | scheduler | `operatorId` | `WORK_ORDER_DELEGATED` notice + log | fuel/wear/pay | `tools/registry/delegation.ts:276-328`; `engine/delegation.ts:686-779` | source-verified |
| Exposed | `assign_task` | order 48.5, M/A/E, hire + external-labour gated | labor entry | task | chore pass | task record | queue | wages | `tools/registry/labor.ts:1127-1140`; `task-assignments.ts#planChore` | source-verified |
| Executed | manager authority | - | `canSupervise` | refuses | - | - | `MANAGER_NOT_FOREMAN` | - | `delegation.ts:697-699` | source-verified |
| Executed | order state | - | - | refuses non-queued/proposed | - | - | `WORK_ORDER_NOT_QUEUED` + `activate_work_order` | - | `delegation.ts:700-707` | source-verified |
| Executed | worker | - | - | employed only | - | - | `UNKNOWN_WORKER` | - | `delegation.ts:708-711` | source-verified |
| Executed | availability | - | - | fatigue/injury/illness | - | - | `OPERATOR_EXHAUSTED` + `rest_worker` | - | `delegation.ts:715-721` | source-verified |
| Executed | foreman block | `FOREMAN_BLOCKED_OPERATIONS` | `foremanCanAssignOrder` | refuses spray/harvest | scheduler gate shares it | - | `FOREMAN_NOT_AUTHORISED` | - | `delegation.ts:542-552, 722-724` | source-verified |
| Executed | spend | `withinSpendAuthority` | - | refuses | - | seam `spendLimitCents` | `APPROVAL_REQUIRED` | - | `delegation.ts:725-731`; `workforce.ts:945-956` | source-verified |
| Executed | qualification | - | `operatorQualifiedForOperation` via handler | refuses | - | - | `OPERATOR_NOT_QUALIFIED` + `manage_workforce` | - | `delegation.ts:732-737`; `delegation.ts:298-305` | source-verified |
| Executed | proposed -> queued | - | - | status queued | scheduler | order | - | - | `delegation.ts:738-743` | source-verified |
| Executed | preference | - | - | keeps `operatorId` | scheduler dispatch | - | `WORK_ORDER_REASSIGNED` if unavailable | - | `scheduler/index.ts:1378-1390` | source-verified |

## Trace

- `delegateWorkOrder` requires a supervisor manager, a queued/proposed order,
  and an employed worker; it refuses an exhausted, injured or ill hand; a
  non-owner foreman cannot delegate spray or harvest (the same predicate the
  scheduler uses); both manager and worker must be within spend authority;
  and the optional qualification callback is the scheduler's own
  `operatorQualifiedForOperation` (`delegation.ts:686-737`; `delegation.ts:298-305`).
- On success a proposed order becomes queued, `operatorId` is set, a
  `WORK_ORDER_DELEGATED` notice is appended with a unique id and one
  operations-log row is written (`delegation.ts:738-778`).
- The scheduler honours the bound operator while free and qualified and emits
  `WORK_ORDER_REASSIGNED` when it must substitute (`scheduler/index.ts:1378-1390`).
  Fuel/wear/pay are posted by the scheduler, not by the delegation helper.

## Findings

- **HD-04 (Medium).** `delegateWorkOrder` never checks that `workerId` reports
  to `managerId` through `managerFor`; any foreman can hand work to any
  employed hand in the farm, bypassing the org tree built by
  `assign_report` (`delegation.ts:686-737`). Fix: require
  `managerFor(state, workerId) === managerId` unless the manager is the owner.
- **HD-07 (Low).** `assign_task` is not exposed through this prompt's named
  registry entry evidence beyond its labor registration; its delegation-side
  authority is the chore planning path, not `delegateWorkOrder`.
