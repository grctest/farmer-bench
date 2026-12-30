# 05 — Operation, capacity, buffers and refuel

## Verdict

**Partially functional (source-verified).** Boom width/7 ac/h plan, operator
hours, travel, attach time and tractor-fed diesel are live. There is no
chemical or water tank buffer and the short-inventory "queue" does not persist
a work order (PTS-60-03); the sprayer's own condition never scales the work rate
(PTS-60-06).

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| 18.3 m / 7 ac/h govern the plan | `registry-work-orders.ts#createOperationWorkOrder` | `areaRateAcH` overridden to catalog `acres_per_hour = 7`; width 18.3 drives the passes/distance | source-verified |
| Acres/hours mapping | `scheduler/work-orders.ts#advanceWorkOrder` | `workedAcres = min(remaining, hours × areaRateAcH)` | source-verified |
| Operator hours charged | `scheduler/index.ts` → `recordOperatorHoursWorked` | hours from productive progress; slip factor shortens | source-verified |
| Travel at 8 kph | `machinery.ts#travelSpeedKphFor` fallback 8, `SWITCH_TRAVEL_KMH` | switch km added to order distance and charged | source-verified |
| 0.5 h attach time | `ATTACH_SWITCH_HOURS`, `switchHoursPending` | charged before field hours | source-verified |
| Chemical consumption | `crop-operations.ts#applySprayWorkOrderCore` | `quantityL = appliedRate × acres`, debited from `L` lots | source-verified |
| Chemical tank buffer | catalog + sprayer state | **absent** | source-verified (PTS-60-03) |
| Water tank / water draw | `waterVolumeLPerAc` only in the setup factor | **absent** | source-verified (PTS-60-03) |
| Short tank queues a job | `createSprayWorkOrder` returns `QUEUED` before creating the order | **not persisted** | source-verified (PTS-60-03) |
| Actionable refill step | `enablingTool: order_input`, `missingL` | present in the reply | source-verified |
| Tractor diesel, no phantom sprayer tank | `machinery-system.ts#workOrderFuelBurnL`; `machineFuelBurnL`; `dieselQuoteCentsPerL` | catalog `fuel_capacity_l: null`, `fuel_l_per_hour: null` → 0 L on the sprayer (returns 0); the bound tractor draws from its own tank | source-verified |
| Fuel reserve / dry-tank pause | `fuelBurnAgainstReserve`, `dry` set | active for the tractor only | source-verified |
| Condition `machineWorkRateFactor` | `scheduler/index.ts#conditionScalingAttachment` | only `till`/`weed`; not `spray` | source-verified (PTS-60-06) |

## Trace

`spray_field` → `createOperationWorkOrder`:
`implementRow` resolved from `effectData.sprayerMachineId` / caller
`machineId` → `planForZoneRequest(width=18.3, speed=8)` →
`areaRateAcH = 7`.

Scheduler: `advanceWorkOrder(chargeOrder, productiveHours, ...)`;
`productiveHours = hours × machineWorkRateFactor(tractor.condition) ×
conditionScalingAttachment.condition × (1 − slip)`.

Machinery Night: `workOrderFuelBurnL` checks the bound machine. The sprayer's
catalog row has `fuel_capacity_l == null && fuel_l_per_hour == null`, so the
sprayer generates 0 L and no `fuelTankL` (no phantom tank); the tractor is the
power unit and its tank is drawn via `machineFuelBurnL` using
`fuelRateLPerHour(tractor)` and `dieselQuoteCentsPerL` pricing.

## Findings

- **PTS-60-03 (Medium)** — No chemical/water tank buffer and the `QUEUED` reply
  is not backed by a persisted order.
- **PTS-60-06 (Medium)** — The sprayer's condition does not slow the pass.

## Regression scenarios

- Positive: 40 ac spray at 7 ac/h consumes 5.714 tractor-hours (+0.5 attach)
  and 15.714 L diesel at the published rate; the sprayer carries no fuel tank.
- Negative: short inventory returns `QUEUED`/`INSUFFICIENT_INVENTORY` with
  `missingL` and `enablingTool: order_input`, and no partial pass, cash,
  chemical consumption or residue is created.

