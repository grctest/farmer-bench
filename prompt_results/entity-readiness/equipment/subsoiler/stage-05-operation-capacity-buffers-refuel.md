# Stage 5: Operation, capacity, buffers and refuel

Verdict: **Functional**, with the untrafficable field refused rather than queued.

Trace: geometric plan (3 m × 5 kph × 0.8) → `areaRateAcH` →
`advanceWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1144-1210`)
→ tractor fuel (`workOrderFuelBurnL`
`src/farmbench/engine/machinery-system.ts:892`; `dieselQuoteCentsPerL`
`src/farmbench/engine/machinery.ts:1492`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| 3 m width and 150 hp draft set capacity | row `working_width_m:3`, `working_speed_kph:5`, no `acres_per_hour`; `planForZoneRequest` `src/farmbench/tools/registry-work-order-zones.ts:235-261` | Geometric ≈3.0 ac/h (3 × 5 × 0.8), source-derived arithmetic | source-verified (formula); rate derived |
| High draft burns more fuel | `deepTillFuelUpliftPct` `machinery-system.ts:972-1035` up to 15%; weight uplift `machinery.ts:1381-1398` | Deep pass adds draft burn on top of the base rate | source-verified |
| Debits operator-hours and fuel | scheduler hours path; `recordOperatorHoursWorked` | Yes | source-verified |
| Diesel 120¢/L + 15¢/L delivery | `DIESEL_PRICE_CENTS_PER_L`; `FUEL_DELIVERY_FEE_CENTS_PER_L`; `deliveredFuelPriceCentsPerL` `machinery.ts:1439-1450` | Matches | source-verified |
| Bulk 2% at 500 L, 5% at 1,000 L, 5 L reserve | `FUEL_BULK_DISCOUNT_TIERS` `src/farmbench/engine/fuel-pricing.ts`; `FUEL_TANK_RESERVE_L` `machinery.ts:1461` | Matches | source-verified |
| No phantom subsoiler fuel | row `fuel_capacity_l:null`; `fuelCapacityFor` `machinery-system.ts:860-866`; `workOrderFuelBurnL` `892-942` | Implement has no tank; tractor burns | source-verified |
| Travel speed and attach time | `machinery.ts:814, 819, 835`; the 5 kph catalog row overrides the 8 kph fallback for this implement | 5 kph travel, 0.5 h switch | source-verified |
| Non-trafficable field queues without fuel | `src/farmbench/tools/registry/field-work.ts:195-205` | Refused `FIELD_NOT_TRAFFICABLE`; no order, no fuel | source-verified (refusal) |

## Findings

- **TRAFFIC-REFUSAL-VS-QUEUE** (Low): the brief says "queues"; source refuses.
  Fix: document or queue.
