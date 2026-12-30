# 06 Default fallback — `DEFAULT_CAPACITY_RESOURCES` is not frozen

**Verdict:** works. The constant is a fallback/base only; live state overrides it on every call. The docs' "floor" wording overstates it (crew and truck counts are never floored by the constant).

**Evidence:** `source-verified`, `runtime-probed` (`probe-01`).

## Source trace

`src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` (line 88):

```ts
{ crew: 2, machines: 1, trucks: 1 }
```

`capacityResourcesForState(state, base = DEFAULT_CAPACITY_RESOURCES, catalog?)` (line 350) returns `{ ...base, ...derived }`:

- `crew: 1 + employed` — always overrides `base.crew`.
- `machines: state.machinery.machines.length > 0 ? serviceable.length - grounded : base.machines` — `base.machines` is used only when the state has no machine records at all.
- `trucks: serviceableTrucks` — always overrides `base.trucks` (a farm with no delivered `grain_truck` gets 0, not 1).
- `bindableCrew`, `effectiveCrewHoursFactor`, `nightLights`, `fatigueMultiplier`, `slipRisk`, `sleepDebt` — all derived.

Where the default enters the system:

- `createSession(run, capacityResources = DEFAULT_CAPACITY_RESOURCES, ...)` (`runner/dispatcher.ts:418`) stores it and passes it as `systemOptions.resources` (line 448).
- `createStandardSystems` (`engine/systems.ts:241`) passes it to `createSchedulerSystem`.
- `get_action_capacity`, `activateOperationWorkOrder`, `createOperationWorkOrder`, `bindRunnableCropWorkOrder`, `herdWorkPhaseHours`, and `capacityTruthView` all pass `DEFAULT_CAPACITY_RESOURCES` as the `base` argument.

No caller freezes the resulting counts into a session field. `session.capacityResources` is the *base*, and every read recomputes.

## Probe evidence

`probe-01-capacity-orientation.seed1.out` (`baseOverride` block): a session created with an explicit base of `{ crew: 9, machines: 9, trucks: 9 }` reports:

- `crew: 1`
- `machines: 10`
- `trucks: 1`

The session base never becomes a phantom slot or overrides live state. The same probe shows a hire driving `crew` 1 → 2 and two purchases driving `machines` 10 → 11 → 12, confirming live state is the authority.

## Doc vs code mismatch (F-08, doc-level)

`lat.md/scheduler.md#Capacity` (line 49) says: "`DEFAULT_CAPACITY_RESOURCES` (crew 2, machines 1, trucks 1) is a floor/fallback, never a phantom slot." In the code it is a fallback, not a floor: a farm with no hired hands reports `crew: 1` (below the constant's 2), a farm with no serviceable trucks reports `trucks: 0` (below 1), and a farm whose machines are all grounded/out of service reports `machines: 0` (below 1). This is the safer behaviour (no phantom slots), but the word "floor" is inaccurate and could mislead an agent reading docs to expect at least 2 crew.

## Fix

Reword the docs to "`DEFAULT_CAPACITY_RESOURCES` is a fallback used only when state supplies no value (machines with no fleet records) — never a floor and never a phantom slot." Optionally export it as `FALLBACK_CAPACITY_RESOURCES` with a compatibility alias to prevent the misread.
