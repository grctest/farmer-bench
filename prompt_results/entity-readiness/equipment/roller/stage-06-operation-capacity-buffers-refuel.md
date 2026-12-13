# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Functional**.

Trace: geometric plan (6.1 m × 6 kph × 0.8) → `areaRateAcH` →
`advanceWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1144-1210`)
→ tractor fuel (`workOrderFuelBurnL`
`src/farmbench/engine/machinery-system.ts:892`) → dry-tank pause
(`machinery-system.ts:596-608`) → `refuel`
(`src/farmbench/tools/registry/machinery-logistics.ts`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Diesel 120¢/L + 15¢/L delivery | `DIESEL_PRICE_CENTS_PER_L`; `FUEL_DELIVERY_FEE_CENTS_PER_L`; `deliveredFuelPriceCentsPerL` `src/farmbench/engine/machinery.ts:1439-1450` | Matches | source-verified |
| Bulk 2% at 500 L, 5% at 1,000 L | `FUEL_BULK_DISCOUNT_TIERS` `src/farmbench/engine/fuel-pricing.ts` | Matches | source-verified |
| 5 L reserve enforced | `FUEL_TANK_RESERVE_L` `machinery.ts:1461`; `fuelBurnAgainstReserve` `1562-1582` | Matches | source-verified |
| `machineWorkRateFactor` from condition drives ac/h and hour accrual | `machinery.ts:427-434`; `scheduler/index.ts:1103-1106`; engine hours accrued in `applyMachineWear` `301-331` | Yes | source-verified |
| Partial fields stop at the capacity boundary | `advanceWorkOrder` caps `hours × areaRate` at remaining acres (`scheduler/work-orders.ts:1188-1196`) | Yes | source-verified |
| Dry tank queues a refuel step rather than silently completing | `machinery-system.ts:596-608` pauses with `machine refuel — tank dry` | Yes | source-verified |
| No seed/grain buffer on this implement | catalog row has no tank/tank-bu fields | Correct: the consumable is diesel | source-verified |
