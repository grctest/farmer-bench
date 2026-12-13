# Stage 5 - Operation, capacity, buffers and refuelling

**Verdict: Partially functional** (source-verified; Medium capacity-observation gap).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Width 6.1 m and 5 ac/h govern acres per day | catalog row; operation plan in `src/farmbench/engine/physics.ts` | source-verified |
| Work order debits seed and operator-hours, advances only allowed acres | `src/farmbench/tools/registry-work-orders.ts`; `src/farmbench/engine/crop-operations.ts` | source-verified |
| No phantom implement tank: diesel through the tractor | `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL`, `#roadHaulBurnL` (planter `fuel_capacity_l` null -> implement has no tank); refuel refuses the implement and points at its tractor (`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`) | source-verified |
| Diesel quote 120 c/L + 15 c/L; bulk tiers | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L` | source-verified |
| Travel 8 kph and attachment time charged | `src/farmbench/engine/machinery.ts#SWITCH_TRAVEL_KMH`, `#ATTACH_SWITCH_HOURS` | source-verified |
| Short seed queues with an actionable next tool | seed inventory checks in `registry-work-orders.ts` | source-verified |

## Finding

- **PL-F02 (Medium)** - CAP-OBS: `acres_per_hour` (5) and the planter's effective rate are not published in `src/farmbench/engine/observe.ts#buildObservation`; the agent must read the catalog or `get_machinery_status` to size a planting day. Capacity is real in the plan, but not observable where the agent looks first.

## Notes

- The implement correctly has no fuel tank; fuel draws from the bound tractor, in contrast to machines wrongly carrying their own fallback tank.
- No runtime planting was probed.
