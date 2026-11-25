# Stage 2 — Org design

## Intended behavior

The agent can make a worker a foreman, build two or more foreman-led teams, enforce owner/foreman spans, reject cycles and invalid managers, and inspect a consistent hierarchy. Design references: `lat.md/scheduler.md#Supervisor hierarchy`, `lat.md/machinery-labor.md#Worker performance and coaching`, and `lat.md/tools.md#Observations`.

## Exposure, reachability, and discovery

- **[R]** `promote_worker`, `hire_worker role=foreman`, `assign_report`, `get_org_chart`, `get_delegation_status`, and `get_task_queue` are registered.
- **[R]** `promote_worker` is discoverable before hiring; a field hand was promoted and then accepted a direct report.
- **[R]** Before the first hire, `assign_report` returns `NO_CREW` with `hire_worker` as the enabling tool. After hiring, delegation tools become available.
- **[R]** `get_delegation_status` is registered once. The full registry has 447 names and no duplicates.
- **[S]** Crew-tool generated schemas remain very broad and lack required fields; discovery depends heavily on descriptions. See V5-M8.

## Hierarchy construction and guards

- **[R]** Two foremen plus eight hands formed a valid tree: owner → W-1/W-2; each foreman → four hands.
- **[R]** Owner span is ten and foreman span is five (`src/farmbench/engine/delegation.ts#OWNER_SPAN_OF_CONTROL`, `#FOREMAN_SPAN_OF_CONTROL`).
- **[R]** A sixth direct report returned `SPAN_EXCEEDED`.
- **[R]** A non-foreman manager and an unknown manager both returned `MANAGER_NOT_FOREMAN`.
- **[R]** Creating a two-foreman cycle returned `HIERARCHY_INVALID` and preserved the previous valid tree.
- **[R]** Nested foreman reporting is accepted when spans allow; the model supports more than two levels.
- **[S]** `managerFor` heals a stored manager that is no longer an employed supervisor back to the owner. This makes firing a foreman safe, but means the invariant sees the healed tree rather than the raw invalid manager ID.
- **[S]** `assertOrgHierarchy` is called by `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState` on validated ticks.

## Status readers and observation

- **[R]** `get_task_queue` and `get_delegation_status` returned identical supervisor arrays.
- **[S]** Both use `src/farmbench/engine/delegation.ts#delegationView`, which derives supervisors from `orgChart`.
- **[R/S]** `buildObservation` publishes each employed worker's role, skill, fatigue, certifications, spend limit, qualified operations, manager, morale, performance, pay, payroll overdue days, and ramp remainder (`src/farmbench/engine/observe-views.ts#buildObservationContext`).
- **[R]** Critical unreviewed tasks appear in `reviewBacklog` and as `crew:review_backlog`; roster overdue duties appear through `standingDutyAlerts`.

## Capacity relationship

- **[R]** Capacity is headcount-driven: owner-only `crew: 1`; ten hires `crew: 11`; default reserve yields ten schedulable slots.
- **[S]** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` computes `crew: 1 + employed`, closing NEW-V3-1's base-floor discrepancy.
- **[S]** Foremen do not add a separate supervision bonus to scheduler capacity; `lat.md/scheduler.md#Crew capacity caveat` explicitly records this as an open design item.
- **[S]** Capacity counts employed heads without checking injury, approved leave, fatigue, or shift length; see V5-M2.

## State mutation and Night settlement

- **[R]** `assign_report` mutates `WorkerSeamState.managerId`; `promote_worker` mutates `WorkerState.role`.
- **[R]** Firing a foreman removes it from `orgChart` and heals its reports to the owner without an invariant failure.
- **[S]** Night labor settlement does not rewrite the hierarchy; invalid trees fail at the invariant boundary rather than being silently repaired, except for the documented `managerFor` healing behavior.

## Economics and 365-day feasibility

- Org design itself has no direct ledger cost.
- **[R]** The two-team tree persisted through the full 365-day run and all 52 weekly tasks were reviewed under the intended foremen.
- **[S]** Hierarchy authority is not consistently enforced on work-order delegation: a foreman can delegate another foreman's worker (V5-H6). It is also not consistently used for review of owner-issued tasks (V5-H1).

## Exact fixes

1. `src/farmbench/engine/delegation.ts#delegateWorkOrder`: when `managerId !== ORG_OWNER_ID`, require the worker's standing manager to equal that foreman, or explicitly require owner sign-off.
2. `src/farmbench/tools/registry/labor.ts#assign_task`: persist the resolved standing supervisor as the task's `managerId`, not only the caller-supplied manager.
3. `src/farmbench/tools/input-schema-fallbacks.ts` / `src/farmbench/tools/registry.ts`: replace broad generated schemas for crew tools with closed per-tool schemas and required argument alternatives.

## Verdict

**FIXED for tree construction and inspection; PARTIAL for authority enforcement.** Spans, cycles, manager validity, promotion, and shared status views work. Cross-team delegation and owner-issued review ownership remain high-severity residuals.
