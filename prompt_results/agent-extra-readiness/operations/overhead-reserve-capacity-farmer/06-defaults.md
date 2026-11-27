# Stage 6 — Defaults

## Question

Is `DEFAULT_CAPACITY_RESOURCES` only a baseline overridden by live state?

## Intended contract (docs)

`lat.md/scheduler.md#Crew capacity caveat`: "`DEFAULT_CAPACITY_RESOURCES` is the floor" and "hiring or buying kit raises binding capacity." `lat.md/scheduler.md#Capacity`: "truck slots are bounded against the `trucks` fleet." The baseline should give a floor, with live state raising crew and machines (and trucks) above it.

## What works

- `DEFAULT_CAPACITY_RESOURCES` (`src/farmbench/engine/scheduler/capacity.ts:40-44`) is `{ crew: 2, machines: 1, trucks: 1 }` and is used as a fallback/baseline in `capacityResourcesForState` (`:55-58`), `createSession` (`runner/dispatcher.ts:360-362`), `createStandardSystems` (`engine/systems.ts:155`), `runScheduler` (`scheduler/index.ts:249`) and the tool handlers.
- **Crew is overridden by headcount.** `capacityResourcesForState:59-61,71` computes `crew = 1 + employed`; seed 1 opening reports `crew: 1` despite the default `2` (`out-orientation.json`), and hiring two workers raises it to `3` (`out-crew-slots.json`).
- **Machines are overridden by the serviceable fleet.** `:62-68,72` computes `Math.max(base.machines, serviceableMachines)`; seed 1 reports `machines: 10` despite the default `1` (`out-orientation.json`). Buying/servicing kit therefore raises the machine cap, matching the docs.

## What is broken or missing for an AI agent

- **Trucks are never overridden.** `:73` returns `trucks: base.trucks` on every path, so `capacityResourcesForState(...).trucks` is `1` forever. The seed-1 probe found 10 machines in the fleet but `trucks: 1`, `trucksDerivedFromFleet: false` (`out-overload.json`). No `buy_machine`, haul capability, or hiring action can raise the truck-slot cap, contradicting `lat.md/scheduler.md#Capacity` ("bounded against the `trucks` fleet"). An agent that over-orders haul work always sees exactly one haul order dispatch at a time (`:530-537`), no matter how many trucks it owns.
- **The default's extra crew slot is masked by the reserve.** With no hired hands, live `crew = 1` is *below* the baseline `2`; the reserve then drives `schedulableCrewSlots(1, 1.36) = 1` (`capacity.ts:223-225`), so a solo farm still binds one operator. The "floor" is not actually a floor for crew — doc wording in `lat.md/scheduler.md#Crew capacity caveat` ("is the floor") is misleading for crew, since live headcount can be lower than `base.crew`.
- **`overheadReserveHours` is absent from the baseline**, so the default path has no reserve value at all (Stage 3). The floor is only three numbers; the reserve is computed on demand by helpers, but never fed back into the scheduler system's resources.

## Fix

1. In `capacityResourcesForState` (`capacity.ts:69-77`), derive `trucks` from serviceable haul-capable machines with `Math.max(base.trucks, serviceableTruckCount)` so the documented fleet bound is live.
2. Either set `base.crew` as a true floor via `Math.max(base.crew, 1 + employed)` (changing solo-crew semantics deliberately) or correct `lat.md/scheduler.md#Crew capacity caveat` to say live headcount *replaces* the baseline crew value rather than raising it.
3. Include the resolved reserve in the resources handed to `createSchedulerSystem` (from `resolveOverheadReserveHours`) so the baseline/fallback object carries every bound the scheduler enforces.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts:40-44,55-78,223-225`, `src/farmbench/runner/dispatcher.ts:360-388`, `src/farmbench/engine/systems.ts:154-155`, `src/farmbench/engine/scheduler/index.ts:249,530-537`; `--seed 1` probes `out-orientation.json` (`crew 1`, `machines 10`, `trucks 1`), `out-crew-slots.json` (`crew 3` after hires), `out-overload.json` (`trucksDerivedFromFleet: false`).
