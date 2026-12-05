# 19.5 Work-order interaction — competing crop vs forage vs livestock
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Aspect | Mechanism | File:symbol | Class | Gate |
|---|---|---|---|---|
| Registration | `tools/registry/scheduler.ts#schedulerToolEntries:184` (activate/pause/cancel/resume, `get_action_capacity:188`) spread registry.ts:150 | source-verified | Exposed ✓ |
| Shared capacity | `capacityResourcesForState` derives crew=1+hands, machines from serviceable fleet, trucks from grain_truck units; `DEFAULT_CAPACITY_RESOURCES` is floor only (lat scheduler.md:47); dispatcher + scheduler + activation share it (dispatcher.ts:451; scheduler/index.ts:699; activation registry-work-order-activation.ts:155) | `engine/scheduler/capacity.ts#capacityResourcesForState:365` | source-verified | Reachable ✓ — one pool for both enterprises' *order* work |
| Dispatch | `runScheduler:678` → `createSchedulerSystem` (:2257): Night automations, stale-cancel, dispatch; `sortWorkOrders` deterministic priority; `operatorQualifiedForOperation` cert/fatigue gates (lat scheduler.md:59) | `engine/scheduler/index.ts#runScheduler` | source-verified | Executed ✓ |
| Activation | `activateOperationWorkOrder` re-derives resources + machine-capability verdict, threads into `activateWorkOrder` (lat scheduler.md:21-23) | `tools/registry-work-order-activation.ts` | source-verified | Executed ✓ |
| Carry-over/preempt | `autoResumeDecision:640` (carry-over.ts) used by scheduler (:1581,:1685) and scheduler tools (:388,:1189,:1329); closed window cancels+sunk cost, operator pause never auto-resumes, gates hold with enabling tool; overdue bump cap 7, auto-cancel 21d (lat scheduler.md:65-68) | `engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified | Observable/recoverable ✓ |
| Forage conflict | mow refuses if nonterminal harvest/mow exists on field (`registry-work-order-forage.ts:70-89` PRECONDITION_FAILED, workOrderId named); normal harvest refused after forage cut in same crop-year (lat crops.md:115) | source-verified | Prevents double-pay of same stand ✓ |
| Preemption | `preemptForHigherPriority` (lat scheduler.md:57) | source-verified (lat+grep name in scheduler) | ✓ |

Caveat (source): livestock *chores* bypass orders (03), so "competing work" is fully arbitrated only for order-work; chore-vs-order contention is implicit via owner hours/wellbeing, disclosed by capacity read. No lost-work path found in source: queued orders persist, pause reasons carry enabling tools. **Verdict: Pass (source).**
