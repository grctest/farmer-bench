# Stage 06 — Operation, capacity, buffers and refuel

**Stage question:** Is diesel the only consumable, enforced at 120¢/L + 15¢ delivery with bulk discounts and a 5 L reserve, does capacity come from 6.1 m and condition, and does a dry tank queue a refuel rather than completing?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Capacity from 6.1 m width | `tools/registry-work-orders.ts:900-990` | source-verified | true |
| Diesel 120¢/L + 15¢ delivery | `engine/fuel-pricing.ts:21-23` | source-verified | true |
| Bulk 2%/5%, 5 L reserve | `engine/fuel-pricing.ts:15-18`; `engine/machinery.ts:1298` | source-verified | true |
| Tankless implement burns no on-board fuel | `engine/machinery-system.ts:887` | source-verified | true |
| Dry tank pauses the order | `engine/machinery-system.ts:400-420` (`fuelDraw.dry`), pause path | source-verified | true |
| Fuel posted per order | `engine/scheduler/index.ts:1924` | source-verified | true |

## Trace

`start_work_order(roll)` -> plan from 6.1 m -> scheduler progress -> `workOrderFuelBurnL` (tractor) -> `postWorkOrderCosts` -> Night `fuelBurnAgainstReserve` -> dry/low-reserve sets -> order paused or continued -> persisted.

## Specifics and gaps

- The roller has no seed/grain buffer; its row has `fuel_capacity_l: null`, so the tractor pays.
- A dry tank is a pause, not a silent completion (source-verified).
