# Stage 2: Baseline capacity

Trace `capacityResourcesForState`: does it derive resources from live state
(machinery, crew, contractors) rather than a constant?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_action_capacity`, scheduler tick |
| Registration/availability | Always available |
| Handler | `capacityResourcesForState` (`engine/scheduler/capacity.ts:326-389`) |
| Engine mutation | None; pure derivation |
| Scheduler/Night caller | `runScheduler` (`scheduler/index.ts:684`), `createSchedulerSystem` (`:2089`), tool (`scheduler.ts:199`) |
| Persisted state/invariants | Reads `state.labour.workers`, `state.machinery.machines`, `state.clock`, `extendedSystems.wellbeing` |
| Observation/alert | Published through the capacity tool |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Evidence class | source-verified |

## What works

- Crew is `1 + employed hands` from payroll (`capacity.ts:331-334`, `:372`).
- Machines are the delivered, serviceable fleet minus grounded units, excluding
  yard-only specialists when a catalog is supplied (`:355-366`, `:374-377`).
- Trucks are strictly serviceable `grain_truck` units (`:364-366`, `:381`).
- Onboarding, vague-instruction clarity, fatigue, slip risk and sleep debt are
  all folded in from state (`:335-354`, `:382-387`).

## What is broken or missing

- The `machines` fallback when the fleet is empty uses the caller's base, which
  can be a stale session snapshot (stage 6 / F03-1).

## Fix

See F03-1.
