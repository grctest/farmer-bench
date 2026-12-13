# Stage 5: Operation, capacity, buffers and refuel

Verdict: **Functional**, with one small drift: an untrafficable field is
refused at booking rather than queued.

Trace: `areaRateAcH` from the geometric plan (3.7 m × 6 kph × 0.8) →
`advanceWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1144-1210`)
→ tractor fuel (`workOrderFuelBurnL`
`src/farmbench/engine/machinery-system.ts:892`; `dieselQuoteCentsPerL`
`src/farmbench/engine/machinery.ts:1492`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| 3.7 m and 150 hp draft set field capacity | row `working_width_m:3.7`, `required_power_hp:150`, no `acres_per_hour`; `planForZoneRequest` `src/farmbench/tools/registry-work-order-zones.ts:235-261`; fallback speed `registry-work-orders.ts:373, 977` | Geometric ≈4.4 ac/h (3.7 m × 6 km/h × 0.8), source-derived arithmetic | source-verified (formula); rate arithmetic derived |
| Capacity governs acres/day and hours | `scheduler/work-orders.ts:1170, 1186` | `hours × areaRateAcH` | source-verified |
| Tractor diesel 120¢/L + 15¢/L delivery | `DIESEL_PRICE_CENTS_PER_L` `src/farmbench/engine/fuel-pricing.ts`; `FUEL_DELIVERY_FEE_CENTS_PER_L`; `deliveredFuelPriceCentsPerL` `machinery.ts:1439-1450` | Matches | source-verified |
| Bulk 2% at 500 L, 5% at 1,000 L | `FUEL_BULK_DISCOUNT_TIERS` `fuel-pricing.ts`; `fuelBulkDiscountRate` | Matches | source-verified |
| 5 L reserve | `FUEL_TANK_RESERVE_L` `machinery.ts:1461`; `fuelBurnAgainstReserve` `1562-1582` | Matches | source-verified |
| No phantom plow fuel | row `fuel_capacity_l:null`; `fuelCapacityFor` `machinery-system.ts:860-866`; `workOrderFuelBurnL` `892-942` | Implement draws no tank; the tractor burns | source-verified |
| Travel 8 kph and attach time | `FALLBACK_TRAVEL_SPEED_KMH` `machinery.ts:835`; `SWITCH_TRAVEL_KMH` `819`; `ATTACH_SWITCH_HOURS` `814` | Matches | source-verified |
| Non-trafficable field queues without fuel | field-work gate `src/farmbench/tools/registry/field-work.ts:195-205` | Refused `FIELD_NOT_TRAFFICABLE` at booking; no order and therefore no fuel | source-verified (refusal, not queue) |

## Findings

- **TRAFFIC-REFUSAL-VS-QUEUE** (Low): the brief says the job queues; source
  refuses the booking. Refusing is non-destructive, but an agent expecting a
  queued order gets an error instead. Fix: document the refusal or queue it.
