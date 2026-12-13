# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Functional**.

Trace: catalog `acres_per_hour:8` → `areaRateAcH` →
`advanceWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1144-1210`)
→ tractor fuel (`workOrderFuelBurnL`
`src/farmbench/engine/machinery-system.ts:892`) → dry-tank pause
(`machinery-system.ts:596-608`) → `refuel`.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Diesel 120¢/L + 15¢/L delivery | `DIESEL_PRICE_CENTS_PER_L`; `FUEL_DELIVERY_FEE_CENTS_PER_L`; `deliveredFuelPriceCentsPerL` `src/farmbench/engine/machinery.ts:1439-1450` | Matches | source-verified |
| Bulk 2% at 500 L, 5% at 1,000 L | `FUEL_BULK_DISCOUNT_TIERS` `src/farmbench/engine/fuel-pricing.ts` | Matches | source-verified |
| 5 L reserve enforced before work | `FUEL_TANK_RESERVE_L` `machinery.ts:1461`; `fuelBurnAgainstReserve` `1562-1582` | Matches | source-verified |
| Service hours, condition and weather drive the 8 ac/h rate | `machinery.ts:427-434`; `scheduler/index.ts:1103-1106` | Yes | source-verified |
| Partial fields stop at the stored boundary | `scheduler/work-orders.ts:1188-1196` | Yes | source-verified |
| Dry tank queues refuel instead of silently completing | `machinery-system.ts:596-608` pause `machine refuel — tank dry` | Yes | source-verified |
| No seed/grain buffer | catalog row has none | Correct: diesel is the consumable | source-verified |
