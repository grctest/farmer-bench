# Stage 6 — Default fallback

## Question

Is `DEFAULT_CAPACITY_RESOURCES` only a fallback/floor, or is it a value captured once at session creation that overrides live state after purchases?

## Intended contract (docs)

`lat.md/scheduler.md#Crew capacity caveat:65-67` says `DEFAULT_CAPACITY_RESOURCES` "is the floor and `get_action_capacity` reports the same slots." The source comment at `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:46-54` says `base` is "kept as a floor and as the fallback when a session supplies no resources of its own; with the published default a farm with no delivered machines still gets one slot."

## What works

- `DEFAULT_CAPACITY_RESOURCES` (`capacity.ts:40-44`, `{crew:2, machines:1, trucks:1}`) is used as the default argument of `capacityResourcesForState` (`:57`), of `runScheduler` (`index.ts:249`), of `createSession` (`dispatcher.ts:362`), of `activateOperationWorkOrder` (`registry-work-order-activation.ts:63`) and in `createStandardSystems` (`systems.ts:155`). It is a true fallback, not a hard override of the whole resource set.
- The machine floor is honoured: `capacity.ts:72` uses `Math.max(base.machines, serviceableMachines)`, so a farm with no delivered machines still gets one machine slot. Opening seed 1 shows the live value 10, not the default 1, so the constant does not replace live state.
- An explicit session base still reaches the tick system: `createSession(run, capacityResources)` stores it in `systemOptions.resources` (`dispatcher.ts:386-388`) and in `session.capacityResources` (`:407+`), and the dispatcher passes it as the `base` to the per-call recomputation (`:1310-1313`).

## What is broken or missing for an AI agent

- **`trucks` is frozen at the default.** `capacity.ts:73` returns `trucks: base.trucks` with no live derivation. Probe `defaultFallback`: `truckFleetBefore: 1`, `truckFleetAfter: 2` (new `M-11`, `equipmentId grain_truck_second`, `buyTruckCode: OK`), yet `trucksSlotBefore: 1`, `trucksSlotAfter: 1`, `directTrucks: 1` while `machinesAfter: 12`. A session that supplies `capacityResources: {trucks: 4}` would report four slots regardless of fleet; the default session always reports one. This is the exact "constant captured once and never refreshed after purchase" pattern, confined to the truck dimension.
- **`crew` ignores the default floor.** `capacity.ts:71` returns `crew: 1 + employed`, so `DEFAULT_CAPACITY_RESOURCES.crew = 2` never reaches any result: the seed-1 probe reported `crew: 1`. A caller passing `createSession(run, {crew: 4})` has its override silently discarded. This contradicts both the source comment at `:51-53` and `lat.md/scheduler.md#Crew capacity caveat:67`; the same discrepancy is recorded in `agent-readiness-v3/large-crew-multi-foreman-farmer/findings-and-fixes.md#NEW-V3-1`.
- `ownerCapacityMultiplier` and `overheadReserveHours` in the default are `undefined` and resolved live (`capacity.ts:74-77`, `:229-241`), which is correct.

## Fix

1. Change `capacity.ts:73` to derive trucks from delivered, serviceable truck machines with a `Math.max(base.trucks, …)` floor, so the default becomes a floor rather than a frozen value; add a test that buying a truck raises `get_action_capacity.trucks`.
2. Change `capacity.ts:71` to `crew: Math.max(base.crew, 1 + employed)` to honour the documented floor, or correct the comment and `lat.md/scheduler.md#Crew capacity caveat` to say crew overrides are ignored and the default crew value is vestigial. Add a test with an explicit `createSession` base.
3. Keep `DEFAULT_CAPACITY_RESOURCES` exported as a fallback only; remove any remaining reads that bypass `capacityResourcesForState`.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES:40-44,#capacityResourcesForState:55-78,#resolveOverheadReserveHours:229-241`; `src/farmbench/runner/dispatcher.ts#createSession:360-388`; `src/farmbench/engine/systems.ts:155`; `src/farmbench/engine/scheduler/index.ts:249`; `--seed 1` probe fields `baseline.defaultConstant`, `baseline.direct`, `defaultFallback`, `truck`.
