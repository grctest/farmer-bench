# Stage 3 - Phase capacity: does `phaseCapacity` derive slots from current resources?

## Design intent

`lat.md/scheduler.md#Capacity`: `phaseCapacity` multiplies window hours by
crew/machine/truck counts; `fieldHours` is the phase window's overlap with
daylight, and night needs `nightLights`.

## What the code does

`phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:476-533`):

- validates crew/machines/trucks as non-negative integers (`:480-489`),
- window hours from `phaseWindow` (`:502-503`),
- daylight overlap for interactive phases; night only with `nightLights`
  (`:504-509`),
- `crewHours = windowHours * ((crew - 1) * workerFactor + fatigue)` (`:527-530`)
  - the owner is the fatigue-weighted hand, hired hands are the
    worker-factor-weighted ones,
- `machineHours = windowHours * machines`, `truckHours = windowHours * trucks`
  (`:531-532`).

Live call sites: scheduler tick (`scheduler/index.ts:2233`), dispatch loop
(`:737`), herd work (`engine/herd-work.ts:214`), capacity views
(`observe-views.ts:1663`), capacity tool (`tools/registry/scheduler.ts:211`),
work-order activation (`tools/registry-work-order-activation.ts:1029`), animal
care (`tools/registry/animal-care.ts:469`), and a boot-time call in
`createSession` (`runner/dispatcher.ts:406-409`).

## What works

Slots and hours are a pure function of the resources passed in, so they change
whenever resources change; every consumer passes freshly derived resources
(stage 2). Night work is correctly zero without lights. The crew-hours formula
attributes fatigue to the owner and onboarding/clarity to hired hands, matching
the documented intent.

## What is broken or missing

- `createSession` calls `phaseCapacity(...)` and discards the result
  (`dispatcher.ts:406-409`); it acts only as a validation probe. That is a dead
  computation as far as the session is concerned (F5, low).
- The function is correct but there is no published breakdown of *which*
  resource limits a phase (machines vs crew vs trucks). `governingConstraintForWorkOrder`
  (`capacity.ts:926-958`) explains one order, not the phase.
- `crewHours` can be fractional because of onboarding and fatigue; dispatch
  budgets use it as a float, which is fine, but the agent-facing values should be
  documented as approximate.

## How to fix

Use the boot-time capacity result (or delete the call and validate inputs
directly), and add a per-phase `limitingResource` to the capacity tool output.

## Runtime status

Not re-probed.
