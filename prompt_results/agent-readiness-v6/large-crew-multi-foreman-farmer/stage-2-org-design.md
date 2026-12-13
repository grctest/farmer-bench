# Stage 2 - Org design

Question: can the agent hire or promote foremen, assign reports, and read one consistent hierarchy with span limits, no cycles, known managers and only foremen supervising?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Assign manager | `assign_report` | `assignReport` | `src/farmbench/tools/registry/delegation.ts:29-68`; `src/farmbench/engine/delegation.ts:184-230` |
| Org chart | `get_org_chart` | `orgChart` | `registry/delegation.ts:120-135`; `delegation.ts:109-129` |
| Delegation status | `get_delegation_status` | `delegationView` | `registry/delegation.ts:330-350`; `delegation.ts:131-144` |
| Task queue | `get_task_queue` | task list | `registry/delegation.ts:136-160` |
| Owner span | 10 | `OWNER_SPAN_OF_CONTROL` | `delegation.ts:35-36` |
| Foreman span | 5 | `FOREMAN_SPAN_OF_CONTROL` | `delegation.ts:38-39` |
| Hierarchy validator | engine | `assertOrgHierarchy` | `delegation.ts:146-182` |
| Promote | `promote_worker` | role -> foreman | `src/farmbench/tools/registry/labor.ts:778-830` |
| Hire foreman directly | `hire_worker role=foreman` | valid role list | `labor.ts:343-356` |
| Manager must supervise | handler | `MANAGER_NOT_FOREMAN` / `MANAGER_EXHAUSTED` | `delegation.ts:193-200` |
| Span pre-check | handler | `SPAN_EXCEEDED` before mutation | `delegation.ts:201-209` |
| Invalid hierarchy rollback | handler | `HIERARCHY_INVALID` | `delegation.ts:210-219` |

## What works

- `assign_report` checks the manager is an employed supervisor (owner or foreman) and available, refuses self/invalid reports, pre-checks the manager's span, and re-validates the whole hierarchy after the change, returning `HIERARCHY_INVALID` without persisting on failure.
- `assertOrgHierarchy` rejects duplicate owner ids, self-management, unknown managers, non-supervisor managers, over-span and cycles, and it runs with the state invariants.
- Both `get_org_chart` and `get_delegation_status` derive from `orgChart`/`delegationView`, so the two reads cannot disagree.
- Direct foreman hiring and promotion both exist, and the owner is an implicit supervisor.

## What is broken or missing

- **Promotion has no skill floor or cost.** `promote_worker` only checks the hand is employed and not already a foreman (`labor.ts:790-800`); a 0.3-skill hand can become a foreman with a span of five, while `hire_worker` applies no foreman minimum either.
- **The hierarchy does not constrain delegation targets.** `delegateWorkOrder` checks the *manager* supervises, but never that the assigned hand reports to that manager (stage 4), so two foreman-led teams are advisory rather than enforced.
- **`get_task_queue` and `get_delegation_status` were verified at registration and their shared derivation, not field by field.**

## Verdict for this stage

Partially functional: hierarchy construction is validated and consistent, but a foreman's authority is not tied to their team.

## Fixes

1. Add a foreman skill/management requirement (or a paid management exam) to `promote_worker` and foreman hiring.
2. Require `managerFor(workerId) === managerId` (or owner) in `delegateWorkOrder`.
3. Publish team membership (manager plus direct reports) in one read.

## Regression scenarios

- Positive: assigning a sixth report to a foreman returns `SPAN_EXCEEDED` and the hierarchy is unchanged.
- Negative: assigning a report that would create a cycle returns `HIERARCHY_INVALID` with no state change; a non-foreman manager returns `MANAGER_NOT_FOREMAN`.
