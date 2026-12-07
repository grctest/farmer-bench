# Stage 05 — Operation, capacity, fuel and refuel

**Stage question:** Does the 3.7 m width govern acres/day, operator-hours and tractor diesel, with no phantom plow fuel, and does a non-trafficable field queue without burning fuel?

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
| Capacity uses catalog `working_width_m` of the bound implement | `tools/registry-work-orders.ts:900-990` | source-verified | true |
| Implement rows with no speed fall back to 6 kph | `tools/registry-work-orders.ts:373`, `:970-978` | source-verified | true |
| Tractor burns diesel at 120¢/L + 15¢ delivery | `engine/fuel-pricing.ts:21-23`; `engine/machinery.ts:1329` (`dieselQuoteCentsPerL`) | source-verified | true |
| Bulk discount 2% at 500 L, 5% at 1,000 L | `engine/fuel-pricing.ts:15-18` | source-verified | true |
| 5 L reserve | `engine/machinery.ts:1298` (`FUEL_TANK_RESERVE_L`) | source-verified | true |
| Tankless implement burns no on-board fuel | `engine/machinery-system.ts:887` (`workOrderFuelBurnL`, null-capacity branch) | source-verified | true |
| Fuel cost posted per progressed order | `engine/scheduler/index.ts:1924` (`postWorkOrderCosts`) | source-verified | true |

## Trace

`start_work_order` -> plan with `areaRateAcH` from width/speed (`registry-work-orders.ts`) -> scheduler `runScheduler` progresses the order -> `workOrderFuelBurnL` prices the bound tractor's litres -> `postWorkOrderCosts` posts fuel + wear cents -> machinery Night tick draws the tractor tank (`machinery-system.ts`, `fuelBurnAgainstReserve`) -> persisted fuel tank, cash and order progress.

## Specifics and gaps

- The plow's catalog row has `fuel_capacity_l: null` and no burn rate, so it never enters the on-board fuel regime; fuel is charged to the tractor through the order's `machineId`.
- A non-trafficable field is refused before an order is dispatched (stage 03), so no fuel is consumed on the refusal path.
