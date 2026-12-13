# Stage 5 - Rebinding: do slots expand from resources instead of a session snapshot?

## Design intent

The suspicion to test: capacity resources frozen at session creation
(`DEFAULT_CAPACITY_RESOURCES` captured once) would mean purchases change state but
never the scheduler's dispatch slots.

## What the code does

- `createSession` stores `capacityResources` on the session
  (`src/farmbench/runner/dispatcher.ts:391` default, `:447`) and passes it as the
  `base` argument to `capacityResourcesForState` for tool context
  (`dispatcher.ts:1460-1462`) and as `resources` into the system options
  (`:415`, consumed by `createSchedulerSystem` via `systems.ts:171-185`).
- But every consumer re-derives from state: the scheduler tick calls
  `capacityResourcesForState(state, options.resources, options.equipment)`
  (`scheduler/index.ts:2219-2223`), and the dispatch loop calls it again
  (`:700-704`). Inside the function, `base` is overwritten for crew, trucks and
  (with a non-empty fleet) machines (`capacity.ts:410-418`). Nothing caches the
  result across ticks.
- `phaseCapacity` is then computed from the fresh resources each tick
  (`scheduler/index.ts:2233`, `:737`).

## What works

Rebinding is live. A machine purchase or hire changes state arrays; the next
tick's `capacityResourcesForState` sees them and `phaseCapacity` grows the
machine/crew hours. There is no session-start snapshot governing slots. The
`SYSTEM_SET_CACHE` in the facade caches systems, not resources
(`src/farmbench/engine/facade.ts:42-47`), and systems do not capture capacity.

## What is broken or missing

- The session field still exists and is threaded everywhere (F3, low): it is a
  misleading seam that suggests frozen capacity. Only the zero-fleet machine
  fallback can read it.
- Within the same phase, a purchase made mid-phase is visible to the next
  *tick*, not to an already-running dispatch pass (`capacity` and `resources` are
  derived once at the top of `run`) - correct, but the agent should not expect
  the current phase's slots to grow retroactively.
- No runtime proof (fixed-seed before/after dispatch counts) exists in this
  audit (F7, not re-probed).

## How to fix

Remove `capacityResources` from `ToolSession` (or rename it
`capacityFallback`) and pass `DEFAULT_CAPACITY_RESOURCES` explicitly where a
fallback is intended. Document that rebinding happens at the next tick.

## Runtime status

Not re-probed.
