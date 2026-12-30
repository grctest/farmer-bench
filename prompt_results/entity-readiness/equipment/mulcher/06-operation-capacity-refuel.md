# 06 — Operation, capacity, buffers and refuel

## Scope

Verify the mulcher has no seed/grain buffer and that diesel is the consumable: 120 c/L +
15 c/L delivery, bulk 2% at 500 L and 5% at 1,000 L, 5 L reserve enforced before work; that
hours, condition and weather drive the 8 ac/h rate and engine-hour accrual; that partial
fields stop at a stored boundary; and that an empty tank pauses rather than silently
completing.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Diesel base 120 c/L, delivery 15 c/L | Pass | source-verified | `engine/fuel-pricing.ts:22–24` |
| Bulk 2% at 500 L, 5% at 1,000 L, no stacking | Pass | source-verified | `FUEL_BULK_DISCOUNT_TIERS` `fuel-pricing.ts:16–19` |
| Reserve 5 L held | Pass | source-verified | `FUEL_TANK_RESERVE_L = 5` (`engine/machinery.ts:1475`); `fuelBurnAgainstReserve` refuses to draw below it (`machinery.ts:1568–1590`) |
| Fuel burn formula + uplifts | Pass | source-verified | `engine/machinery.ts#machineFuelBurnL` 1627–1650; terrain uplift `machinery.ts:190–221` |
| Pre-flight fuel gate names `refuel` | Pass | source-verified | `workOrderFuelBurnL` in activation `registry-work-order-activation.ts:1077–1115` (`FUEL_RESERVE_INSUFFICIENT`, `enablingTool: 'refuel'`) |
| Tank dry pauses the order | Pass | source-verified | `machinery-system.ts:421–427, 641–651` (`pauseWorkOrder(..., 'machine refuel — tank dry')`) |
| Rate derives from catalog 8 ac/h and condition | Pass | source-verified | `planOperationCapacity` (`registry-work-orders.ts:584–730`); `machineWorkRateFactor` multiplied at `scheduler/index.ts:1126` |
| Engine hours accrue with work | Pass | source-verified | `applyMachineWear` sets `engineHours += hours` (`machinery.ts:279–282`); `odometer` accrues per phase (`applyMachineOdometer`, `machinery-system.ts:2518`) |
| Partial fields stop at a stored boundary | Pass | source-verified | `advanceWorkOrder` writes `progressPct` from worked acres and `lastProgressTick/Hours`; order resumes from the persisted acres (mask/permille), `scheduler/index.ts:1120–1160` |
| Tank fuel is charged to the tractor on a mulcher order | Pass | source-verified | `workingMachineId` resolves the attachment but `workOrderFuelBurnL` reads the bound power unit's tank rate (`machinery-system.ts:925–990`) |
| Mulcher has no own tank | Pass (by design) | source-verified | `equipment.json` `fuel_capacity_l: null`; `defaultFuelCapacityL` returns 100 L only for untagged kinds, but a catalog-null row stays null (`machinery.ts:1609–1625`) |

## End-to-end trace

- **Exposed:** `start_work_order` / `activate_work_order` on the one side, `refuel` (order
  77) on the other; `get_machinery_status` reports `fuelTankL`, `fuelCapacityL`, the reserve
  and the cold regime.
- **Reachable:** the fuel pre-flight computes `usable = tank − 5 L`, bills the first hour
  projection and refuses with `FUEL_RESERVE_INSUFFICIENT` naming `refuel`. The `refuel` tool
  (`machinery-logistics.ts:774`) accepts litres or a fill; delivered yard diesel prices at
  `dieselQuoteCentsPerL` + delivery and bulk tier.
- **Executed:** `createSchedulerSystem` calls `workOrderFuelBurnL` per progressed order and
  posts the fuel cash cost (catalog-aware `dieselQuoteCentsPerL`, shocks and macro move,
  delivery/tier) at `scheduler/index.ts:2560–2600`. The machinery tick draws the tank and
  pauses on dry.
- **Effective:** `advanceWorkOrder` only advances headland-limited acres per tick; a
  multi-tick order retains `progressPct`, `lastMachineId` and `lastProgressHours` and resumes
  from that stored boundary.
- **Observable:** low-reserve alert code `FUEL_RESERVE_LOW` (`machinery.ts:1533–1565`);
  dry-tank pause reason visible on the work order and in alerts; `get_machinery_status`
  publishes the tank.
- **Settled:** fuel cash posts once per tick; the tank is drawn once; the reserve is never
  breached.
- **Repeatable:** refuelling restores usable litres and the paused order can resume.

## Findings

None specific to operation/fuel.

## Outcome

Operation, capacity and diesel accounting are wired. **Functional.**
