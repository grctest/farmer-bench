# Stage 6 — Defaults

Question: are `DEFAULT_CAPACITY_RESOURCES` only a baseline overridden by live state?

## What the code does (source-verified)

`capacity.ts#DEFAULT_CAPACITY_RESOURCES` (`:81-85`) is `{ crew: 2, machines: 1, trucks: 1 }`.
`capacityResourcesForState` (`:343-408`) merges it as `...base`, then overwrites:

- `crew: 1 + employed` (`:389`) — `base.crew` is never used.
- `machines: state.machinery.machines.length > 0 ? serviceable.length - grounded : base.machines`
  (`:391-394`) — the floor is used **only when the fleet list is empty**.
- `trucks: serviceableTrucks` (`:381-383, 398`) — `base.trucks` is never used.

Live caller chains:

- Tool: `get_action_capacity` passes `context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES`
  (`registry/scheduler.ts:201-205`); dispatcher supplies a state-derived value
  (`runner/dispatcher.ts:1537-1542`), so in a live run the tool's base is already derived.
- Scheduler system: `options.resources` (the session value, defaulting to
  `DEFAULT_CAPACITY_RESOURCES` in `createSession`, `dispatcher.ts:409-411`) is passed into
  `capacityResourcesForState(state, options.resources, options.equipment)`
  (`scheduler/index.ts:2292-2296`).
- Activation: `registry-work-order-activation.ts:155-158` uses the passed `capacityResources`
  (again either the session default or a derived one).
- Pure-derivation callers without a base: `herd-work.ts#herdWorkPhaseHours:212-215` uses the
  constant explicitly; `observe-views.ts:2115` and `:5325` call `capacityResourcesForState(state)`
  with no base, inheriting it.

## What works

`lat.md/scheduler.md#Capacity:49,174` and `#Crew capacity caveat:100-104` are correct that hiring
a hand and buying/repairing a truck immediately change reported and dispatched capacity: crew and
trucks are always derived from payroll and the serviceable fleet, and a grounded unit drops a
real slot (`groundedMachineCountForState`, `:147-152`). The `crew: 2` constant never mints a
phantom crew slot.

## What is broken or missing (F3)

- With an **empty fleet**, `base.machines = 1` survives, so `capacityResourcesForState` — and
  therefore `get_action_capacity` (`machines`, `schedulableMachines`) and dispatch's
  `effectiveResources.machines` — report one machine that does not exist. The baseline is a
  phantom machine slot exactly where the docs say "`DEFAULT_CAPACITY_RESOURCES` ... is a
  floor/fallback, never a phantom slot" and where the remediation acceptance asks for
  `machines: 0, schedulableMachines: 0` when every machine is sold
  (`core_plans/15-operations-clock-capacity-and-interaction.md:55`, historical artifact).
- The crew/truck parts of the constant are dead numbers in every live path, while the machine
  part is live only for an empty fleet; callers that omit a base (herd-work, observe-views) get an
  undocumented merge. The constant is not a neutral "baseline" in the sense the docs describe.
- An observed capacity block (`observe-views.ts:5323-5336`) derives from the catalog-blind
  no-base call and therefore can differ from the tool's catalog-aware machine count when a
  yard-only implement is owned.

## Fix

In `capacity.ts#capacityResourcesForState`, return `machines: 0` when
`state.machinery.machines.length === 0` (drop the `base.machines` fallback), or change the
signature so callers with a `FarmState` must pass a zero baseline
(`{ crew: 0, machines: 0, trucks: 0 }`) and keep `DEFAULT_CAPACITY_RESOURCES` solely for
no-state callers. Update `herd-work.ts:212` and `observe-views.ts:2115,5325` to pass that zero
baseline and document the precedence in the function comment. In `get_action_capacity`, assert
`machines: 0` and `schedulableMachines: 0` for an empty fleet.

**Evidence:** source-verified; no runtime probe.
