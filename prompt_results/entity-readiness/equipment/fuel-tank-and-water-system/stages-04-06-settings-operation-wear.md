# Stages 4–6: settings, operation/capacity, wear/service/breakdown

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 4 settings | Stage 5 operation | Stage 6 wear/service |
|---|---|---|---|
| Public tool/action | `refuel` (yard and machine) | `refuel`; work orders | `repair_structure`; Night |
| Registration & availability | `machinery-logistics.ts:764` | same | `machinery-repair.ts:410` |
| Handler | `orderYardFuel` (`:1247`), `scheduleFuelDelivery` (`:1165`) | `fuelBurnAgainstReserve` (`machinery.ts:1399`) | `structuresWearNight`; `applyStructureWeatherDamage` |
| Engine mutation | posts prepaid + cash, schedules dated order | draws above 5 L reserve | condition write via `applyStructureConditionWrite` |
| Scheduler/Night | `deliverDueFuel` (`machinery-system.ts:1079`) | `machineFuelBurnL` caller `machinery-system.ts:414` | `structuresWearNight` (`finance-system.ts:173`) |
| Persisted state | `scheduled[]`, diesel lots, `fuelTankL` | machine `fuelTankL` | structure `condition` |
| Observation/alert | delivery payload; `observe.ts:296` | `FUEL_RESERVE_LOW` notice (`machinery-system.ts:2292`) | storm notice; `get_structure_status` |
| Ledger/NAV | prepaid/cash; fuel_expense/inventory | inventory draw | repairs account |
| Exact symbol | `fuelDeliveryCostCents` `fuel-pricing.ts:42` | `FUEL_TANK_RESERVE_L` `machinery.ts:1298` | `applyStructureWeatherDamage` `infrastructure-assets.ts:1233` |
| Evidence class | source-verified | source-verified | source-verified |

## Stage 4 — Settings and calibration

- 120¢/L base and 15¢/L delivery are constants (`fuel-pricing.ts:21-23`).
- Tiers are 5% at 1000 L and 2% at 500 L (`fuel-pricing.ts:15-18`), applied by
  `fuelBulkDiscountRate` (`:26-34`) inside `fuelDeliveryCostCents` (`:42-54`).
- +20¢/L elevator premium is `machinery.ts:1295`.
- Next-morning scheduling: `nextMorning` returns day+1 (or year+1 day 1)
  (`machinery-logistics.ts:1110-1118`); a day-365 order is refused as outside
  the horizon (`:1126-1131`, `:1028`).
- A caller cannot self-assign a discount: the rate is computed from litres by
  `fuelBulkDiscountRate`, not read from args.
- Low drift FTW-05: `fuelDeliveryCostCents` floors the per-litre base at 120
  (`fuel-pricing.ts:52`), so a quote below 120 is silently raised for delivered
  orders, and the bulk discount is applied to the delivery fee too (`:53-54`).

## Stage 5 — Operation and capacity

- `machineFuelBurnL` is a pure hours×rate×uplift calculation
  (`machinery.ts:1458-1488`); the reserve gate lives in
  `fuelBurnAgainstReserve` (`:1399-1419`): usable = tank − 5 L, the tank never
  falls below 5 L, and a burn that exceeds usable marks `dry`.
- `machinery-system.ts:423-429` runs that draw before wear, and a dry unit is
  added to the dry set, so a machine at reserve pauses the order rather than
  completing it.
- `scheduleFuelDelivery` does not mint litres immediately: it appends a dated
  `fuel_delivery` and posts prepaid (`machinery-logistics.ts:1218-1232`).
- `deliverDueFuel` claims each order once: it skips an order whose
  `inventoryLotId` already exists (`machinery-system.ts:1103-1109`) and removes
  the order from `scheduled` after delivery (`:1143`).
- Heated troughs are a persisted `waterOps.heatedTroughs` list
  (`water-operations.ts:107`, `:501-521`), read by the herd tick
  (`livestock-tick.ts:816`).

## Stage 6 — Wear, service and breakdown

- Structures wear monthly through `structuresWearNight`
  (`finance/structure-wear-night.ts:15`), called from `finance-system.ts:173`.
- Storm damage reaches `state.structures` from `events.ts:986` into
  `applyStructureWeatherDamage` (`events.ts:1183`), which lowers condition and
  resale and stamps `stormDamagePct` (`infrastructure-assets.ts:1274-1287`).
- Yard-tank condition feeds a leak/weep path (`fuel-pricing.ts:218`;
  `machinery-system.ts:2122-2138`), so a damaged tank is consequential.
- A failed water system stops stock water: `waterSystemStatus` returns
  `supplyL = 0` when condition ≤ 0 or pump factor ≤ 0
  (`water-operations.ts:275-284`), and the herd tick reports
  "stock water unavailable" (`livestock-tick.ts:438`).

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 4 Settings | Fully functional | live quote/tier/schedule path; FTW-05 is a Low economic inconsistency |
| 5 Operation | Fully functional | reserve floor, dated delivery, single claim all source-verified |
| 6 Wear/service | Fully functional | wear, storm, leak and failed-supply paths are live |
