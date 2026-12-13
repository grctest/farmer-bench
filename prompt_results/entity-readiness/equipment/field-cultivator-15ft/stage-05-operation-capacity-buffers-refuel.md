# Stage 5: Operation, capacity, buffers and refuel

Verdict: **Functional**, with the untrafficable field refused rather than
queued.

Trace: geometric plan (4.6 m × 6 kph × 0.8) → `areaRateAcH` →
`advanceWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1144-1210`)
→ tractor fuel (`workOrderFuelBurnL`
`src/farmbench/engine/machinery-system.ts:892`; `dieselQuoteCentsPerL`
`src/farmbench/engine/machinery.ts:1492`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| 4.6 m and 150 hp set capacity | row `working_width_m:4.6`, no `acres_per_hour`; `planForZoneRequest` `src/farmbench/tools/registry-work-order-zones.ts:235-261`; fallback speed `registry-work-orders.ts:373, 977` | Geometric ≈5.5 ac/h (4.6 × 6 × 0.8), source-derived arithmetic | source-verified (formula); rate derived |
| Capacity governs acres/day | `scheduler/work-orders.ts:1170, 1186` | `hours × areaRateAcH` | source-verified |
| Tractor diesel 120¢/L + 15¢/L delivery | `DIESEL_PRICE_CENTS_PER_L`; `FUEL_DELIVERY_FEE_CENTS_PER_L`; `deliveredFuelPriceCentsPerL` `machinery.ts:1439-1450` | Matches | source-verified |
| Bulk 2% at 500 L, 5% at 1,000 L | `FUEL_BULK_DISCOUNT_TIERS` `src/farmbench/engine/fuel-pricing.ts` | Matches | source-verified |
| 5 L reserve | `FUEL_TANK_RESERVE_L` `machinery.ts:1461`; `fuelBurnAgainstReserve` `1562-1582` | Matches | source-verified |
| No phantom cultivator fuel | row `fuel_capacity_l:null`; `fuelCapacityFor` `machinery-system.ts:860-866`; `workOrderFuelBurnL` `892-942` | Implement has no tank; tractor burns | source-verified |
| Travel 8 kph, attach time | `machinery.ts:814, 819, 835` | Matches | source-verified |
| Non-trafficable field queues without fuel | `src/farmbench/tools/registry/field-work.ts:195-205` | Refused `FIELD_NOT_TRAFFICABLE`; no order, no fuel | source-verified (refusal) |

## Findings

- **TRAFFIC-REFUSAL-VS-QUEUE** (Low): the brief says "queues"; source refuses.
  Fix: document or queue.
