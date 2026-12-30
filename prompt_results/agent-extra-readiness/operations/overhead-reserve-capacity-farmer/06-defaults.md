# 06 — Defaults: is `DEFAULT_CAPACITY_RESOURCES` only a baseline?

**Result: works.** Live state overrides the baseline for crew and trucks
unconditionally and for machines whenever the farm owns one. The constant is a
caller fallback, not a phantom slot.

## The constant

`src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` is
`{ crew: 2, machines: 1, trucks: 1 }`.

## How live state overrides it

`capacityResourcesForState(state, base = DEFAULT_CAPACITY_RESOURCES, catalog)`
returns `{ ...base, ... }` with:

- `crew: 1 + employed` — the base crew never survives;
- `machines: state.machinery.machines.length > 0 ? serviceable - grounded :
  base.machines` — the base is only used by a state with no fleet records;
- `trucks: serviceableTrucks` — the base is never used;
- plus `bindableCrew`, `effectiveCrewHoursFactor`, `fatigueMultiplier`,
  `slipRisk`, `sleepDebt`, `nightLights`.

Its callers pass a base but are overridden:
`createSession(run, capacityResources)`,
`runScheduler(..., resources)`,
`get_action_capacity` (`context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES`),
`activateOperationWorkOrder` and `herdWorkPhaseHours`.

## Probe evidence

`probes/probe-06-defaults-override.seed1.out`:

| Input | crew | machines | trucks |
|---|---|---|---|
| `DEFAULT_CAPACITY_RESOURCES` | 2 | 1 | 1 |
| seed 1 live state | 1 | 10 | 1 |
| seed 1 live state + base `{99, 99, 99}` | 1 | 10 | 1 |
| no-fleet state + base `{crew: 2, machines: 4, trucks: 0}` | 1 | 4 | 0 |

The last row is the only place the base survives (machines) — exactly the
documented no-fleet fallback. `crew` is still the state's `1 + employed`.

`lat.md/scheduler.md#Capacity` ("`DEFAULT_CAPACITY_RESOURCES` ... is a
floor/fallback, never a phantom slot") matches the code.

## Note

`activateOperationWorkOrder` additionally computes
`effectiveCrew = Math.max(effectiveResources.crew, 1 + employedCount)`
(`src/farmbench/tools/registry-work-order-activation.ts`, ~line 1121). Since
`effectiveResources` is already derived from state, this is a defensive
no-op — not a defect, but a second derivation site that could drift.

## Evidence classes

`source-verified`, `runtime-probed` (`probe-06`), `test-verified`
(`p2-capacity-night-controls.test.ts`: "buying a second truck raises reported
truck slots").