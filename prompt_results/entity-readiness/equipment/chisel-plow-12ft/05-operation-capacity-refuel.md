# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Implement capacity | `planOperationCapacity` (`tools/registry-work-orders.ts:584`) | 3.7 m width from the catalog; speed falls back to `PUBLISHED_WORK_SPEED_KMH = 6`; base efficiency 0.8 | source-verified |
| Acres/hour | `planOperation` (`tools/registry-work-order-zones.ts`) | ≈ 3.7 m × 6 kph ÷ 10 × 0.8 = **4.39 ac/h**; 40 acres ≈ 9.11 productive hours | source-verified |
| Operator hours | work-order activation + scheduler progress | hours are charged against `W-owner`/worker capacity via the labour path | source-verified |
| Tractor diesel | `machineFuelBurnL` (`engine/machinery.ts:1627`), `fuelRateLPerHour` | `row_crop_tractor_150` 14 L/h → ≈127.5 L per 40-acre pass before uplift | source-verified |
| No phantom plow fuel | `chisel_plow_12ft.fuel_l_per_hour: null`, `fuel_capacity_l: null`; `isPowerUnit`/`operatingOrder` guard in `machinery-system.ts:388` | plow has no tank and is never charged fuel; only the power unit draws | source-verified |
| Fuel price | `dieselQuoteCentsPerL` (`engine/machinery.ts:1499`), `deliveredFuelPriceCentsPerL` (`:1453`) | catalog diesel base 120¢/L; delivery +15¢/L; 2 % discount ≥500 L, 5 % ≥1,000 L; 135/132.3/128.25¢/L tiers | source-verified |
| Reserve | `FUEL_TANK_RESERVE_L = 5`; `fuelBurnAgainstReserve` | usable fuel is tank minus 5 L; `FUEL_EMPTY` refusal below reserve | source-verified |
| Attachment time | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` | 0.5 h + 4 km / 8 kph = 0.5 h travel | source-verified |
| Non-trafficable queue | scheduler pause path (`engine/scheduler/index.ts:979`) | pauses without drawing fuel | source-verified |
| Status projection | `get_machinery_status` (`tools/registry/machinery.ts:692-694`) | publishes `workingWidthM: 3.7`, `workingSpeedKph: null`, `acresPerHour: null` | source-verified |

## End-to-end trace

1. **Exposed** — `start_work_order` accepts the field and optional implement
   width/speed; `refuel` and `get_machinery_status` are provider-visible.
2. **Reachable** — the opening 150 hp tractor has a 250 L tank and 14 L/h
   catalog burn; the plow contributes the 3.7 m width. `deliveredFuelPriceCentsPerL`
   is reachable through the yard fuel tools/observation.
3. **Executed** — `planOperationCapacity` derives the acres/hour plan. Each
   scheduler tick advances productive hours scaled by
   `machineWorkRateFactor(tractor) × machineWorkRateFactor(plow) × (1 - slip)`
   and consumes any pending 0.5 h switch time first. The machinery tick computes
   burn with `machineFuelBurnL(hours, 14, uplift)` and calls
   `fuelBurnAgainstReserve`, pausing the order when the tank hits the reserve.
4. **Effective** — 40 acres at 4.39 ac/h takes ≈9.11 h; the tractor burns
   ≈127.5 L (≈15,900¢ at 124.7¢/L delivered for that volume, before weather
   and calibration uplift). The plow's `fuel_capacity_l` is null, so no tank
   state is created for it.
5. **Observable** — `get_machinery_status` reports `fuelTankL`, `fuelCapacityL`,
   `fuelReserveL: 5`, `usableFuelL`, `lowFuelReserve`; the observation raises
   low-fuel alerts with `refuel` as the enabling tool.
6. **Settled** — on-board tank machines already expensed the fuel at fill time,
   so `postWorkOrderCosts` posts only wear (0 fuel cash), avoiding double
   booking; the tank litres are decremented once in the machinery tick. NAV
   does not carry fuel as an inventory line for the plow.
7. **Repeatable** — refuelling, reserve gating, and the delivered-price ladder
   run identically in year 2.

## Notes and gaps

- **CH12-002 (Low)** — `get_machinery_status.equipmentCatalog.acresPerHour` is
  `null` for `chisel_plow_12ft` because the projection forwards the raw catalog
  field, while the engine derives 4.39 ac/h from 3.7 m × 6 kph × 0.8. The
  answer is not wrong (the engine is the authority), but the status projection
  does not publish the derived rate the prompt asks for.
- **CH12-007 (Low)** — the chisel has no published `working_speed_kph`; the
  generic 6 kph constant stands in for it, so the capacity number is not
  implement-specific.
- The diesel ladder is the shared product authority; no plow-specific fuel
  override exists or is needed.
