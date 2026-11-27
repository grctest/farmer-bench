# Stage 5 — Work-order interaction

Stage verdict: **Fully functional by source**.

## Scope

Competing `plant_field`/`harvest_field`/forage/livestock chores; activation, priority, carry-over, pause/resume, overdue auto-cancel.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Competing `plant_field`/`harvest_field`/forage/livestock chores; activation, priority, carry-over, pause/resume, overdue auto-cancel. | source-verified |
| Reachable | Scheduler tool group (scheduler.ts#schedulerToolEntries) and work-order variants. | source-verified |
| Executed | Registered once each; `autoResumeDecision` is called by night scheduler, scheduler tools and carry-over helper. | source-verified |
| Effective | `runScheduler` indexes fields/machines once, applies capability gates to dispatch and paused resume, and binds completion to `recordCompletedWorkOrder`. | source-verified |
| Observable/recoverable | Paused orders surface alerts naming both repair and activation enabling tools. | source-verified |
| Settled/durable | No phantom charge on a proposed order; activation binds capacity before charging. | source-verified |
| Repeatable/economical | Compete two field orders for one machine; assert one active, one queued, and resume after capacity frees. / Cancel an overdue order; assert no orphaned charge and the other domain's work survives. | source-verified |

## Complete trace

- **Public tool / action and schema:** Competing `plant_field`/`harvest_field`/forage/livestock chores; activation, priority, carry-over, pause/resume, overdue auto-cancel.
- **Registration and availability predicate:** Scheduler tool group (scheduler.ts#schedulerToolEntries) and work-order variants.
- **Handler:** Registered once each; `autoResumeDecision` is called by night scheduler, scheduler tools and carry-over helper.
- **Engine mutation:** `runScheduler` indexes fields/machines once, applies capability gates to dispatch and paused resume, and binds completion to `recordCompletedWorkOrder`.
- **Scheduler / Night caller:** Night scheduler runs paused/overdue decisions; `setResumeConditions` requires explicit resumability.
- **Persisted state and invariants:** Work-order lifecycle persists across phases; settlement faults are recorded rather than illegal transitions.
- **Observation / alert:** Paused orders surface alerts naming both repair and activation enabling tools.
- **Ledger / NAV / settlement:** No phantom charge on a proposed order; activation binds capacity before charging.

Exact source symbols: src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState; src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision; src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries.

## Positive path

Compete two field orders for one machine; assert one active, one queued, and resume after capacity frees.

## Negative / guard path

Cancel an overdue order; assert no orphaned charge and the other domain's work survives.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
