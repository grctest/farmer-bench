# Stage 9 — Owner duties and interactions with farm systems

Owner actions reach real engines: work orders bind through the scheduler, owner-only chores such as apiary work gate on persisted wellbeing, and machine work uses the scheduler's qualification rules. Observations report owner workload beside worker availability.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Work-order binding | owner branch of `operatorQualifiedForOperation` (`scheduler/index.ts:294-310`); `availableOperatorIds` includes `W-owner` subject to the overtime band (`1904-1936`) | source-verified |
| Activation duties | `registry-work-order-activation.ts:280-340` (owner cap and fatigue) | source-verified |
| Owner chore path | `beeChoreWorkerAvailable` owner-only branch gates on wellbeing fatigue < 90 (`labor-system.ts:227-244`); `assign_task` is hired-only (`tools/registry/labor.ts:1133-1135`) | source-verified |
| Standing duties | `advanceStandingDuties` called from `advanceDelegationNight` (`delegation.ts:429-433`) | source-verified |
| Machine configuration | qualification gate shared by booking and ticks (`scheduler/index.ts:287-400`) | source-verified |
| Observation | `owner` block: wellbeing status, hours used/budget, direct reports (`observe.ts:3944-3957`); worker availability in the labour block | source-verified |
| Hours status tool | `get_worker_exposure` publishes `ownerHoursStatusForState` (`tools/registry/labor.ts:2098-2140`); `get_action_capacity` publishes `ownerHoursForState` (`tools/registry/scheduler.ts:192-300`) | source-verified |

## Trace

- Public action: `start_work_order`, `activate_work_order`, `manage_workforce`, apiary chores,
  `get_action_capacity`, `get_worker_exposure`.
- Handler: scheduler tools; labour tools.
- Engine mutation: work-order operator binding, wellbeing hours.
- Scheduler/Night: capacity, qualification, standing duties.
- Persisted state/invariants: `workOrders.operatorId`, `wellbeing`.
- Observation/alert: owner workload and worker availability.
- Ledger/NAV: operation costs (not owner wages).
- Evidence: source-verified.

## Findings

None specific to this stage beyond OWN-01 (owner not a WorkerState, stage 1) and OWN-02 (night hours,
stage 2).

## Verdict

**Fully functional** for the owner's reach into crop, livestock/apiary and machine systems, with the
stage-1/2 caveats.
