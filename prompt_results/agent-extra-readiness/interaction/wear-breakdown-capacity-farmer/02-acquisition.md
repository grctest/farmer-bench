# Stage 2 — Acquisition

Persona step: buy kit and verify capacity rises and stays bound to that machine.

## Source-verified

`buy_machine` (`src/farmbench/tools/registry/machinery.ts:864`) validates catalog id, tier, used/new, factory options and price, posts capital, and appends a machine with `delivered`/lead-time fields (`lat.md/machinery-labor.md#Acquisition and auctions`). `capacityResourcesForState` (`engine/scheduler/capacity.ts#capacityResourcesForState:194-241`) counts machines whose `condition > 0`, `!outOfService`, `!machineGrounded`, `!machineLaidUpForYear`, `machineDelivered`, excluding yard-only `construct` implements when a catalog is supplied (169–181). `get_action_capacity` uses the same helper (`tools/registry/scheduler.ts:189`).

## Runtime probe (seed 1)

Pivot probe: `buy_machine({equipmentId:'utility_tractor_75'})` → `OK`, `machineId:M-1`, `purchaseCostCents:2800000`, `leadTimeDays:0`. Opening capacity with 10 machines reported `machines:10`. A separate probe with the original fleet and one grounded machine reported `machines:9`, showing slot binding to serviceable condition (source-verified filter + probe).

## What works / what is broken

- **Works**: buying a delivered machine genuinely raises serviceable count; grounding genuinely lowers it by one; capacity and observation share one helper (`lat.md/scheduler.md#Capacity`).
- **Broken**: `Math.max(base.machines, serviceable.length)` (capacity.ts:232) means the first delivered machine and the last surviving machine are indistinguishable in the slot count — a purchased slot can be silently "absorbed" by the floor until count exceeds 1.
- **Fix**: replace with `serviceable.length` when the farm has any machines (keep `base.machines` only as a fallback for states with no fleet), or expose `serviceableMachines` as the authoritative number for dispatch while retaining `machines` for reporting.
