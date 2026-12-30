# 5. Operation, capacity, buffers and refuel

## Scope

Set a field capacity from the 4.6 m width and 150 hp draft and verify it
governs acres per day, operator-hours and tractor diesel burn. The implement
is tractor-drawn with no onboard fuel regime, so verify `machineFuelBurnL`
charges the tractor burn while `dieselQuoteCentsPerL` quotes the catalog
diesel base and `deliveredFuelPriceCentsPerL` applies 15¢/L delivery with
bulk discounts of 2 % at 500 L and 5 % at 1,000 L, against a 5 L reserve, and
no phantom cultivator fuel. Check travel at 8 kph and attachment time are
charged, and that a non-trafficable field queues the job without consuming
fuel.

## Verdict

**Partially functional** — capacity, hours, burn, fuel pricing, reserve and
travel are live. The status projection hides the derived capacity (FC-03).

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Field capacity | `start_work_order` response `areaRateAcH` | phase `M/A/E` | `planOperation`: passes = ceil(widthM / implementWidthM), `areaRate = width × speed × eff / 10` ha/h; cultivator width 4.6 m from catalog (caller width ignored); speed 6 kph (`PUBLISHED_WORK_SPEED_KMH` when catalog speed null); `baseEfficiency 0.8` → **2.208 ha/h ≈ 5.46 ac/h** | `workOrders[].areaRateAcH` persisted and drives productive hours | response publishes `areaRateAcH` and `ignoredArgs` for caller width; `get_machinery_status` publishes `workingWidthM: 4.6` but `workingSpeedKph: null`, `acresPerHour: null` (FC-03) | none | `src/farmbench/engine/physics.ts:33+`; `src/farmbench/tools/registry-work-orders.ts:382`, `:675-720` | `source-verified`; committed test FC-05 |
| Hours and operator capacity | scheduler + labour | active order with operator | productive hours = f(order remaining hours / area rate) × `machineWorkRateFactor(condition)` × (1 − slip); condition 60 → 0.867, 90 → 1.0, <40 → 0; owner-day budget and hired shift cap enforced at activation | `workOrders[].progressAcres/progressHours`; worker `hoursWorked`/fatigue; owner `workedHoursToday`; activator refuses `OWNER_HOURS_EXCEEDED` / `DAILY_HOURS_EXCEEDED` | status publishes `hoursUntilService`, `odometerKm`, `dueInKm`; activation refusals name the enabling tool (`end_day`, `rest_worker`) | operator pay accrues through the labour path; owner hours recorded in wellbeing | `src/farmbench/engine/machinery.ts:362-370`; `src/farmbench/engine/scheduler/index.ts:1107-1160`; `src/farmbench/engine/crop-operations.ts:440` | `source-verified` |
| Tractor diesel burn | n/a (engine) | only power-unit machines with `fuelTankL` and an active order | `machineFuelBurnL(hours, rate, uplift)`: `hours × 14 L/h × (1 + calibration + terrain + quality)`; the tractor's 14 L/h catalog rate (`row_crop_tractor_150`) is used; the cultivator has `fuel_capacity_l: null` so it never becomes a burn source | tank level written to `machine.fuelTankL` by the tick; dry tank → order paused before wear | `get_machinery_status` shows `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `fuelReserveL: 5`; low-reserve notice names `refuel` | when the tractor carries a tank the fuel was expensed at refuel, so `postWorkOrderCosts` posts wear only; tankless machines pay `burn × delivered price` once | `src/farmbench/engine/machinery.ts:1627-1657`; `src/farmbench/engine/machinery-system.ts:385-420`, `:819-838`, `:925-995`; `src/farmbench/engine/scheduler/index.ts:2152-2225` | `source-verified` |
| No phantom cultivator tank | `refuel {machineId:'field_cultivator_15ft', litres, grade}` | domain `machinery`, phase `M/A/E` | `catalogFuelStamp` is absent for `fuel_capacity_l: null`; `refuel` refuses a null-capacity machine with `POWER_UNIT_REQUIRED` and no state change | refusal leaves state unchanged | response code names the missing power unit | none | `src/farmbench/tools/registry/machinery-logistics.ts:774+`; committed test FC-06 | `source-verified` |
| Diesel quote + delivery | `refuel`, `buy_input` / fuel delivery paths | same | `dieselQuoteCentsPerL` starts from catalog diesel `base_price.amount_cents = 120`, applies supply-shock multiplier and macro move; `deliveredFuelPriceCentsPerL(litres, quote) = (quote + 15) × (1 − tier)`; tiers 2 % ≥ 500 L, 5 % ≥ 1,000 L | fuel purchase posts once; yard tank capacity 2,000 L | quote published in tool responses and the fuel observability block; `get_machinery_status` reports the 5 L reserve | `fuel` debit / `cash` credit; liquid fuel inventory when delivered to the yard tank | `src/farmbench/engine/machinery.ts:1453-1465`, `:1499+`; `src/farmbench/engine/fuel-pricing.ts:16-55` | `source-verified` |
| 5 L reserve | `get_machinery_status` `fuelReserveL` | — | `fuelBurnAgainstReserve(tank, burn)` keeps the 5 L floor; `machineCapabilityVerdict` refuses `FUEL_EMPTY` when `fuelTankL <= 5` | tank never silently drops below 0; reserve floor observable | `FUEL_RESERVE_LOW` notice → `refuel` | none | `src/farmbench/engine/machinery.ts:1475`, `:1440-1452`; `src/farmbench/engine/scheduler/machine-capability.ts:276-290` | `source-verified` |
| Travel at 8 kph | scheduler | any active order with off-field travel or a switch | `travelSpeedKphFor` falls back to 8 kph; `travelKm / 8` hours are charged before productive hours; 0.5 h attach switch charged separately | travel hours reduce productive time on the tick | status/travel reported with the work order | travel hours consume fuel at 14 L/h and operator hours | `src/farmbench/engine/machinery.ts` (`FALLBACK_TRAVEL_SPEED_KMH`, `SWITCH_TRAVEL_KMH`); `src/farmbench/engine/scheduler/index.ts:1107-1124` | `source-verified` |
| Non-trafficable queue | scheduler pause | active order | pause before advancing when `field.trafficable === false` (or infra-blocked) | status `paused`, reason `field not trafficable` | reason string + `enablingTool` | no fuel, no wear, no hours | `src/farmbench/engine/scheduler/index.ts:978-1010` | `source-verified` |

## Trace

1. Opening field `F-001` (40 ac, 200 m × 809 m): 4.6 m implement → 44 passes;
   at 6 kph × 0.8 the plan is ~5.46 ac/h → ~7.3 productive hours. At
   condition 60 the rate factor 0.867 stretches this to ~8.5 h; at 90 it is
   ~7.3 h.
2. Diesel: 7.3 h × 14 L/h = ~102.6 L for the 40 ac, billed at
   `(120 + 15) = 135 ¢/L` = ~13,850 ¢ (below the 500 L bulk tier). Per acre
   ~2.6 L and ~346 ¢.
3. Refuelling the tractor posts the fuel expense at refuel; the tick draws the
   tank down and pauses the order when the tank would fall below the 5 L
   reserve. `get_machinery_status` exposes `usableFuelL`, `lowFuelReserve`,
   `fuelReserveL`.
4. The cultivator cannot be refuelled (`POWER_UNIT_REQUIRED`); all burn comes
   from the 150 hp tractor.
5. A non-trafficable field pauses the order before the scheduler advances it,
   so no fuel is consumed while waiting.

## Gaps

- **FC-03 (Low).** `get_machinery_status` publishes the cultivator's
  `workingSpeedKph: null` and `acresPerHour: null`, while the planner uses an
  unpublished `PUBLISHED_WORK_SPEED_KMH = 6` and `baseEfficiency = 0.8`
  fallback to get 5.46 ac/h. The agent cannot read the true capacity from the
  catalog projection.
- **FC-01 (Medium)** affects the burn uplift (see stage 4).

## Evidence classes

- `source-verified`: plan math, work-rate factor, fuel rate, fuel pricing
  tiers, reserve, travel/switch, pause path.
- `committed-artifact`: FC-05, FC-06, FC-12.
- `runtime-probed`: none.

