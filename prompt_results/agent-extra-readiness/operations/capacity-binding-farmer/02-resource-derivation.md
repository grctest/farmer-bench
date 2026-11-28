# 2. Resource derivation — real slots from state

**Verdict: PASS (source-verified + runtime-probed; prior defect fixed).**

## Contract / docs

`lat.md/scheduler.md#Capacity` — `DEFAULT_CAPACITY_RESOURCES` is a floor/fallback, never a phantom slot; slots follow the delivered, serviceable fleet.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/capacity.ts:66-70` defines the defaults; `capacityResourcesForState:211-236` filters the fleet by condition/out-of-service/grounded/laid-up/delivery, and sets `machines: state.machinery.machines.length > 0 ? serviceable.length : base.machines`, `trucks: serviceableTrucks`, `crew: 1 + employed`. This replaces the prior `Math.max(base.machines, serviceable.length)` seam (CB-01 now fixed).
- **runtime-probed** — seed-1 state with all machines set to `condition:0` → `{crew:1, machines:0, trucks:0}`; with `machinery.machines=[]` → `{crew:1, machines:1, trucks:0}` (documented no-state fallback, not a farm with a phantom slot).

## What works

A grounded or laid-up fleet binds zero slots; only a farm with no machines at all uses the fallback count.

## What is broken / missing

No phantom-slot defect remains on current source.

## Fix

None for this stage; keep the grounded-fleet probe as a regression assertion.
