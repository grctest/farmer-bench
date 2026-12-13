# Stage 5: Operation, capacity, buffers and refuel

Verdict: **Partial**. Capacity, fuel and storage buffers are real; a wet
windrow still consumes fuel before its completion refusal.

Trace: geometric plan (1.5 m × 6 kph × 0.8) → `areaRateAcH` →
`advanceWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1144-1210`)
→ tractor fuel (`workOrderFuelBurnL`
`src/farmbench/engine/machinery-system.ts:892`) → storage intake
(`storageCapacityAvailable`, `src/farmbench/engine/storage-logistics.ts`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| 1.5 m and 75 hp set capacity | row `working_width_m:1.5`, no `acres_per_hour`; `planForZoneRequest` `src/farmbench/tools/registry-work-order-zones.ts:235-261` | Geometric ≈1.8 ac/h (1.5 × 6 × 0.8), source-derived arithmetic | source-verified (formula); rate derived |
| Governs acres/windrow length per day | `scheduler/work-orders.ts:1170, 1186` | `hours × areaRateAcH` | source-verified |
| Operator-hours and fuel debited | scheduler labour path; fuel post | Yes | source-verified |
| Diesel 120¢/L + 15¢/L, bulk 2%/5%, 5 L reserve | `DIESEL_PRICE_CENTS_PER_L`; `FUEL_DELIVERY_FEE_CENTS_PER_L`; `FUEL_BULK_DISCOUNT_TIERS`; `FUEL_TANK_RESERVE_L` `machinery.ts:1461` | Matches | source-verified |
| No phantom baler fuel | row `fuel_capacity_l:null`; `fuelCapacityFor` `machinery-system.ts:860-866`; `workOrderFuelBurnL` `892-942` | Tractor burns only | source-verified |
| Travel and attach time | `machinery.ts:814, 819, 835` | Matches | source-verified |
| Bale/storage buffers respected | `storageCapacityAvailable` gate `forage.ts:997-1020`; `STORAGE_FULL` with `nextStorage` or `sell_forage` | Yes | source-verified |
| Wet windrow queues without fuel | bale order creation does not check readiness (`registry-work-order-forage.ts:180-215`); completion refuses `forage.ts:922-932` | The order runs and burns fuel, then refuses (or salvage-bales). No queue. | source-verified |

## Findings

- **WET-WINDROW-FUEL** (Medium): a not-ready windrow can be bound and worked; the
  refusal happens at completion after the tractor burned diesel. Fix: gate the
  bale order on `windrow.status === 'ready'` (or queue with a named `manage_forage`
  check). Positive: a curing windrow queues with no fuel draw. Negative: a ready
  windrow still bales.
