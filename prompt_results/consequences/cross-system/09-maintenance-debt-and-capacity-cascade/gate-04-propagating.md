# Gate 4 — Propagating

**Verdict: pass (with one automation gap).**

A broken unit reaches the order, the paired implement, shared slots and other
enterprises through real callers.

| Field | Trace |
|---|---|
| Public tool/action and schema | work-order tools; `repair_machine`; `resume_work_order` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/machinery-system.ts` breakdown branch: `pauseWorkOrder(order,'operator','machine breakdown')`; grounded branch pauses with `machine grounded — service required`; `frozenPaused` pauses on frozen ground |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` excludes `outOfService`, grounded, laid-up and undelivered machines from `machines`/`trucks`; `#groundedMachineCountForState` |
| Persisted state | order status `paused_operator`; machine `outOfService`; capacity counts recomputed from fleet |
| Observation/alert | pause notices; `namedDeadlines` `due_service`; shop `replacementCover` alert |
| Recovery action | `repair_machine`; `manage_shop` replacement cover; `resume_work_order` |
| Buyer/disposal gate | replacement cover is recorded-only (`mintsLots:false`, `mintsInventory:false`) |
| Ledger/NAV settlement | custom-hire fee posts to `contractor_expense`/`cash`; repair posts `repairs`/`cash` |
| Exact source symbol | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Evidence class | source-verified |

## Gap G4-1 (Medium)

`capacityResourcesForState` drops real slots correctly (`serviceable.length -
grounded`, truck slots follow serviceable trucks, `DEFAULT_CAPACITY_RESOURCES`
is only a no-fleet fallback). But after `repair_machine` or a shop repair the
machine returns to service while the work order stays `paused_operator`
(`carry-over.ts#autoResumeDecision` holds operator pauses unless
`allowOperatorResume`). After `MACHINE_HOLD_DAYS = 5` the machine binding is
released (`releaseStaleMachine`), so the repaired capacity does not automatically
re-bind to the stalled order. The agent must call `resume_work_order` (and may
need a fresh machine bind). Capacity loss is real, recovery is real, but the
resume is not automatic.
