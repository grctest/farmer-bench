# Stage 6 - Default fallback: is `DEFAULT_CAPACITY_RESOURCES` a fallback or a frozen value?

## Design intent

`lat.md/scheduler.md#Capacity`: `DEFAULT_CAPACITY_RESOURCES` is "a floor/fallback,
never a phantom slot".

## What the code does

`DEFAULT_CAPACITY_RESOURCES = { crew: 2, machines: 1, trucks: 1 }`
(`src/farmbench/engine/scheduler/capacity.ts:86-90`). It is:

- the default `base` of `capacityResourcesForState` (`capacity.ts:364`),
- the default `capacityResources` of `createSession`
  (`src/farmbench/runner/dispatcher.ts:391`),
- the fallback `resources` in `StandardSystemOptions` when the standard systems
  are built without explicit resources (`src/farmbench/engine/systems.ts:24`,
  `:173`).

Inside `capacityResourcesForState` the only surviving field is `machines`, and
only when `state.machinery.machines.length === 0` (`capacity.ts:411-413`); crew
and trucks are always overwritten (`:411`, `:416`).

## What works

The constant is not frozen into sessions: every tick re-derives from state
(stage 5). A run with a real fleet never reads the default machine count.

## What is broken or missing

The fallback is asymmetric and can be a phantom slot (F4, low):

- With a normal fleet, `machines` is the serviceable count - fine.
- With **zero owned machines**, `machines` becomes 1, so `get_action_capacity`
  and `phaseCapacity` report one machine-hour of capacity while dispatch has no
  machine to bind. The scheduler's `availableSlotsFor` computes
  `min(machines - used, crewSlots - usedOperators)` (`capacity.ts:874-887`), so
  the phantom machine slot can raise the reported bound in a phase where crew
  would not otherwise allow it. Dispatch still cannot bind a machine, so orders
  stay queued - the number, not the physics, is wrong.
- `crew` and `trucks` never use the fallback, so "floor" is not a uniform
  concept: a lone owner with no workers is crew 1, not 2.

## How to fix

- Set the no-fleet machine count to 0 (`capacity.ts:411-413`) so the reported and
  bindable numbers agree; keep `base` only as an explicit argument for callers
  with no state (there are none in `src/` - every caller passes a state).
- Update `lat.md/scheduler.md#Capacity` to say the default is a caller fallback
  for the machine count only, never a floor.
- Add a unit test: empty fleet -> `capacityResourcesForState(state).machines === 0`.

## Runtime status

Not re-probed.
