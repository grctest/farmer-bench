# Stage 5: Operation, capacity, buffers and refuel

Verdict: **Partial**. The 9 ac/h and 12.2 m govern work-order progress, seed is
reserved per order, and diesel is charged through the tractor, but there is no
distinct "seed buffer sized for 9 ac/h" mechanism.

Trace: `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:860-999`)
→ `areaRateAcH` from the catalog row → `advanceWorkOrder`
(`src/farmbench/engine/scheduler/work-orders.ts:1144-1210`) → seed consumption
(`src/farmbench/engine/scheduler/index.ts:1419-1448`; `consumeSeedInventoryForPlantOrder`)
→ operator hours (`recordOperatorHoursWorked`) → tractor fuel
(`workOrderFuelBurnL` `src/farmbench/engine/machinery-system.ts:892`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| 9 ac/h governs acres per day | catalog row `acres_per_hour:9`; override `registry-work-orders.ts:987-997`; progress `scheduler/work-orders.ts:1170, 1186` | `workedAcres = hours × areaRateAcH` | source-verified |
| 12.2 m geometry respected | `working_width_m:12.2`; `planForZoneRequest` pass geometry `registry-work-orders.ts:960-985` | Width sets passes/distance; catalog rate overrides the derived rate when published | source-verified |
| Seed debited per order | `scheduler/index.ts:1419-1448` | Seed units consumed at activation; shortage keeps order queued with `order_input` | source-verified |
| Seed buffer sized for 9 ac/h | searched planting/scheduler/input-market | No per-hour seed buffer exists: seed is a whole-order quantity (`seedUnits`) | source-verified (absence) |
| Operator-hours charged | `scheduler/index.ts` labour path; `recordOperatorHoursWorked` `src/farmbench/engine/labor.ts` | Hours recorded against the shift cap | source-verified |
| Travel at 8 kph and attachment time charged | `FALLBACK_TRAVEL_SPEED_KMH` `machinery.ts:835`; `SWITCH_TRAVEL_KMH` `machinery.ts:819`; `ATTACH_SWITCH_HOURS` `machinery.ts:814` | Planter has no `working_speed_kph`, so 8 kph applies; 0.5 h switch debits the order | source-verified |
| Diesel through tractor, not phantom implement fuel | planter `fuel_capacity_l:null`, `fuel_l_per_hour:null`; `fuelCapacityFor` `machinery-system.ts:860-866`; `workOrderFuelBurnL` `machinery-system.ts:892-942` | Implement draws no onboard tank; the tractor's tank burns | source-verified |

## Findings

- **SEED-BUFFER-CLAIM** (Low): the prompt's "seed buffer sized for 9 ac/h" is
  not a source mechanism. The enforceable truth is whole-order seed reservation
  at activation. Fix (documentation): describe the actual seam, or add an
  explicit seed-hopper capacity if a buffer is intended.
