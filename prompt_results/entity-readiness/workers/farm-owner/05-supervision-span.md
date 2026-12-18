# Stage 5 - Task assignment, supervision and span of control

Verdict: **Partial** (the hierarchy is real and the owner stays root; span is enforced but conflated with headcount; owner supervision is free and unbounded).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| Owner supervision is never assignable to another worker | source-verified | `delegation.ts#assignReport` (229-259: `workerId === ORG_OWNER_ID` -> `INVALID_REPORT`); `#orgChart` (108-127) always emits the owner root with `managerId: ORG_OWNER_ID`; `#managerFor` (78-85) maps owner to owner | Holds. A foreman supervises hands but never becomes the owner's manager. |
| `OWNER_SPAN_OF_CONTROL = 10` bounds direct reports in `orgChart` | source-verified | `delegation.ts` 34 (`10`), `#spanFor` (88-91), `#directReports` (94-104), `#assertOrgHierarchy` (191-198 span throw) | Holds at the invariant; reachability is another matter (OWN-09). |
| `FOREMAN_SPAN_OF_CONTROL` is strictly smaller | source-verified | `delegation.ts` 38 (`5`) vs 34 (`10`) | Holds. |
| A full span blocks delegation with a specific code | source-verified | `delegation.ts#assignReport` 245-251 -> `SPAN_EXCEEDED`; `#assertOrgHierarchy` throws on over-span | Holds for foremen (5 reports reachable at 10 headcount). For the owner it is unreachable: `hire_worker` blocks at 10 employed with `HEADCOUNT_EXCEEDED` (`registry/labor.ts` 332-341) using the same constant (OWN-09). |
| `delegateWorkOrder` credits delegation without reassigning authority | source-verified | `delegation.ts#delegateWorkOrder` (823-916): sets `operatorId` on the order, manager checked by `canSupervise`; owner default manager (827). No manager field changes. | Holds. |
| `verifyTask` credits owner review | source-verified | `delegation.ts#verifyTask` (266-465): owner is unconditional reviewer (`canSupervise` true, `supervisorAvailable` true for owner at 68-74), can reopen a failed critical ticket, releases withheld pay. Foreman override bounded by `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (41, 335-344). | Holds, but owner review costs no hours (see Notes). |
| Foremen cannot take blocked operations | source-verified | `scheduler/index.ts` 303-305 (`foremanCanAssignOrder`), `delegation.ts#FOREMAN_BLOCKED_OPERATIONS` (678), `#foremanCanAssignOrder` (686-688) | Holds. |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `assign_report`, `verify_task`, `get_org_chart`, `get_task_queue`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `delegate_work_order`, `get_delegation_status` (`registry/delegation.ts` 25-374) | One registration each | Exposed |
| Availability predicate | delegation write tools require an employed worker (33-34, 73-74, 167-168 ...) | Hidden on owner-only farms | Correct |
| Handler | `delegation.ts` handlers; `delegate_work_order` passes `operatorQualifiedForOperation` (297) | Owner can be manager, never assignee | Executed |
| Engine mutation | `workerSeams.managerId`, `taskAssignments`, order `operatorId` | Persisted | Executed |
| Scheduler/Night caller | `advanceDelegationNight` (580-657), called from `labor-system.ts` Night path (528, 649) | Critical unreviewed work fails closed | Executed |
| Persisted state/invariants | `assertDelegationState` (invariants-extra 680-751) -> `assertOrgHierarchy` | Span/cycle/manager checks | Holds |
| Observation | `delegationView` (delegation.ts 130-142), `delegationPolicyObservations` (521-576), `observe.ts` owner block span | Supervisors and span published | Observable |
| Ledger/NAV | owner review posts no ledger; withholding/release moves `wagesPayableCents` for hands | Owner unpriced | Unpriced |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- OWN-09 (Medium): `OWNER_SPAN_OF_CONTROL` is simultaneously the total headcount cap (`hire_worker`) and the direct-report span (`delegation`), so a foreman-heavy crew cannot exceed 10 hands and the owner's `SPAN_EXCEEDED` path is unreachable through tools.

## Notes

Owner supervision is charged no hours, no fatigue and no capacity: `verifyTask`, `delegateWorkOrder`, `reinstructTask` and `assignReport` never touch `wellbeing.workedHoursToday`, and `supervisorAvailable` exempts the owner unconditionally, even at fatigue 100. That is documented in source as deliberate ("the owner is exempt"), but it means supervision is not a working resource in the hour model, contrary to the entity premise.
