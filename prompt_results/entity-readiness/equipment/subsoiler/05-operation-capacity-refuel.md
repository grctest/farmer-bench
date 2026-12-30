# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional** (with the calibration-uplift caveat
SUB-03 shared with stage 4) — the 3 m × 5 kph subsoiler plan, tractor fuel
burn, reserve, delivery pricing and attachment/travel time are live.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Capacity | `engine/physics.ts#planOperation` + `tools/registry-work-orders.ts#planOperationCapacity` | width 3 m, speed 5 kph, baseEfficiency 0.8 ⇒ `areaRateHaH = 3×5×0.8/10 = 1.2 ha/h` ≈ 2.97 ac/h; a 40-acre field ≈ 13.5 h; caller geometry ignored | source-verified |
| Depth vs capacity | `planOperationCapacity` | depth does **not** derate capacity (SUB-06) | source-verified |
| Fuel burn | `engine/machinery.ts#machineFuelBurnL` | `hours × rate × (1 + calibration + terrain + quality)`, rounded to 0.01 L; caretaker 150 hp tractor catalog rate 14 L/h | source-verified |
| Deep draft uplift | `engine/machinery-system.ts#deepTillFuelUpliftPct` | up to 15 % extra burn for a `deep_till` effect (reach × spacing) | source-verified |
| Diesel quote | `engine/machinery.ts#dieselQuoteCentsPerL` + `fuel-pricing.ts#fuelDeliveryCostCents` | 120 ¢/L fallback (catalog diesel when present), supply-shock/macro adjusted, + 15 ¢/L delivery, bulk 2 % at 500 L and 5 % at 1,000 L (no stacking) | source-verified |
| Reserve floor | `engine/machinery.ts#FUEL_TANK_RESERVE_L` (5 L) + `fuelBurnAgainstReserve` | tank never drops below 5 L; a burn the usable litres cannot cover marks the machine dry and pauses the order | source-verified |
| Tank capacity | `engine/machinery.ts#YARD_TANK_CAPACITY_L` (2,000 L) + `refuel` tool | refuel fills up to capacity; overfill is `TANK_OVERFILL` | source-verified |
| No phantom implement fuel | subsoiler catalog row has `fuel_l_per_hour: null`, `fuel_capacity_l: null`; `refuel` refuses a tankless machine | no onboard fuel regime for the subsoiler; the tractor carries the burn | source-verified (committed-artifact: SUB test "refuelling the unfueled subsoiler fails closed") |
| Attachment/travel time | `ATTACH_SWITCH_HOURS` 0.5, `SWITCH_TRAVEL_KMH` 8 | activation charges `switchHoursPending` 0.5 and `switchKm` 4.0 km; `switchDebit` consumes field hours before work | source-verified |
| Forced pass | `trafficOverride` on order/effect + `terrainFuelUplift` | forced work adds fuel uplift and wear; a non-trafficable field is otherwise refused at order creation/dispatch | source-verified |
| Cash accounting | `engine/scheduler/index.ts#postWorkOrderCosts` | a tanked machine has already bought its fuel at refuel, so the burn is drawn from `fuelTankL` and not double-expensed; a tankless machine is charged `burnL × delivered price` at completion | source-verified |

## End-to-end trace

1. **Exposed** — `start_work_order`/`activate_work_order` (capacity+binding),
   `refuel`, `buy_machine`, `lease_machine`, `get_machinery_status`.
2. **Reachable** — a 150 hp tractor is owned; the agent refuels it to the
   catalog tank (250 L), attaches the 3 m subsoiler, and starts a `till`
   order.
3. **Executed** — `planOperationCapacity` resolves 3 m/5 kph from the bound
   catalog row; the scheduler debits 0.5 h attach and 4 km travel, then
   advances progress by `productiveHours × machineWorkRateFactor(tractor) ×
   machineWorkRateFactor(subsoiler)`.
4. **Effective** — 13.5 h of a 40-acre pass at 14 L/h consumes ≈ 189 L, up to
   ≈ 217 L with the deep-till draft uplift, drawn from the 250 L tank; the
   cash for the fuel was charged at refuel at the delivered price.
5. **Observable** — `get_machinery_status` shows the remaining fuel and the
   `FUEL_RESERVE_LOW` alert; `get_work_order_capacity` shows the plan;
   `TANK_OVERFILL` and `FUEL_EMPTY` are actionable.
6. **Settled** — fuel cost settles at refuel (`fuel_expense`/inventory or
   cash) and the reservoir draw persists in `fuelTankL`; the machinery tick
   records wear and engine hours; `postWorkOrderCosts` posts no duplicate
   fuel charge for the tanked tractor.
7. **Repeatable** — the tractor refuels again after the pass; the reserve floor
   guards a dry tank across a year boundary.

## Notes

- The 5 L reserve is enforced inside `fuelBurnAgainstReserve`; `FUEL_EMPTY`
  is returned when the tank is at or below it.
- **SUB-03**: an overdue `cultivator_depth` stamp on the subsoiler is not
  visible to the tick's `regimeFuelUplift` call, so the advertised 3 % draft
  penalty does not reduce `fuelTankL` on the tank path.
- **SUB-06**: a deeper pass costs more fuel but does not take longer per acre;
  the plan is width/speed only.
