# Stage 5: Rebinding

Re-run the same fixed-seed phase; do dispatch slots expand to reflect the new
resources instead of a snapshot taken at session start?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `end_phase` / scheduler tick |
| Registration/availability | Always in the standard set |
| Handler | `runScheduler` (`engine/scheduler/index.ts:663-...`) |
| Engine mutation | `availableSlots` computed from recomputed resources (`:684`, `:767-773`) |
| Scheduler/Night caller | Every phase |
| Persisted state/invariants | No cached resource set on the dispatch path |
| Observation/alert | Dispatch counts/progress visible next tick |
| Ledger/NAV | Fuel/wear for the extra dispatched orders |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Evidence class | source-verified |

## What works

- `effectiveResources = capacityResourcesForState(state, resources, equipment)`
  runs inside `runScheduler` (`:684`), overriding the session base with live
  crew/machine/truck counts. The dispatcher's stored `capacityResources`
  (`runner/dispatcher.ts:404`) is only a base, not a frozen authority.
- The same recomputation feeds the reserve and `get_action_capacity`, so
  dispatch and reporting agree (`:758-766`).

## What is broken or missing

- No runtime before/after dispatch-count comparison was performed.

## Fix

None required for rebinding.
