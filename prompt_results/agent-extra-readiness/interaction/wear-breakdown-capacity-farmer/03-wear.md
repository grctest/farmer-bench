# Stage 3 - Wear

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/machinery.ts#applyMachineWear` is called from the live machinery Night pass for every worked machine
  (`src/farmbench/engine/machinery-system.ts`, machinery-system.ts:489 and 511).
- Wear hours come from the work plan (`planOperation`), with a wear factor that includes freezing conditions, implement fouling and fuel quality
  (machinery-system.ts:440-441; `lat.md/machinery-labor.md#Machinery wear`).
- Condition feeds the capacity fleet filter (`machine.condition > 0`, capacity.ts:375) and the welfare/repair quoting basis.
- Cold exposure raises `coldStartRiskPct` instead of silently ignoring weather
  (machinery-system.ts:490, 507, 513).

## What is broken or missing

- Condition decay is charged to `repairs` only through the scheduler's wear cents (`postWorkOrderCosts`, scheduler/index.ts:2163-2182); the machine Night pass itself applies condition loss without a ledger entry, so the fleet's book condition can fall while no repair expense is recorded until work orders post it.
- A machine at condition 0 is excluded from capacity but the agent gets no distinct "worn out" alert (only grounded/out-of-service).

## Fix

- Emit one condition-threshold notice (for example `MACHINE_WEAR_CRITICAL`) with an enabling repair tool before condition reaches zero, and reconcile condition loss with the repairs account.
