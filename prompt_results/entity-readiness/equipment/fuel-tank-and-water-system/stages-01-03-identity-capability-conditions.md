# Stages 1–3: identity, capability and best/worst conditions

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 1 identity | Stage 2 capability | Stage 3 conditions |
|---|---|---|---|
| Public tool/action | `get_structure_status` / `sell_structure` / `repair_structure` | `refuel` (yard order), water tools in `foundation.ts` / `animal-care.ts` | `refuel`, `start_work_order`, observation |
| Registration & availability | structures are opening state, always present (`scenario.ts:780`) | `refuel` entry at `tools/registry/machinery-logistics.ts:764` | quote read in `observe.ts:249` |
| Handler | `structures.ts:137` sell; `machinery-repair.ts:410` repair | `machinery-logistics.ts:1039`, `:1296` | `machinery-logistics.ts` refuel |
| Engine mutation | `sell_structure` removes row; `repair_structure` writes condition | `scheduleFuelDelivery` posts prepaid + cash | `dieselQuoteCentsPerL`; `fuelBurnAgainstReserve` |
| Scheduler/Night | `structuresWearNight` (`finance/structure-wear-night.ts:15`) | `deliverDueFuel` (`machinery-system.ts:1079`) | morning delivery at `machinery-system.ts:1081` |
| Persisted state | `StructureState` (`state/storage-state.ts:11`) | scheduled `fuel_delivery` + diesel lot on `fuel_tank` | machine `fuelTankL`; yard lots |
| Observation/alert | `get_structure_status`; `events.ts:110` maps structures → it | `observe.ts:296` pending deliveries; `FUEL_RESERVE_LOW` | `lowFuelReserveObservation` (`machinery.ts:1375`) |
| Ledger/NAV | sale posts cash/structures/other_income (`structures.ts:195-229`) | prepaid debit/cash credit (`machinery-logistics.ts:1197`) | fuel_expense/inventory on draw |
| Exact symbol | `scenario.ts:119` STRUCTURES, `:145` fuel_tank, `:153` water_system | `YARD_TANK_CAPACITY_L` `machinery.ts:1292` | `dieselQuoteCentsPerL` `machinery.ts:1329` |
| Evidence class | source-verified | source-verified | source-verified |

## Stage 1 — Identity, catalog and acquisition

`STRUCTURES` defines `fuel_tank` (capacity 2000, unit `L`, condition 80,
resale 300000) and `water_system` (capacity 1, unit `farmstead`, condition 70,
resale 500000) as two separate rows (`scenario.ts:145-159`). They are copied
into `state.structures` at opening (`scenario.ts:780`). `StructureState`
carries per-row `id`, `capacity`, `condition`, `resaleValueCents`
(`storage-state.ts:11-37`), so the two are not aliases.

`STRUCTURES` is **not exported** (`scenario.ts:119` is a module-private
`const`), so the cited `scenario.ts#STRUCTURES` link cannot resolve. Recorded
as FTW-03 (Low).

## Stage 2 — Capability and compatibility

- The yard capacity gate compares against the constant
  `YARD_TANK_CAPACITY_L = 2000` (`machinery.ts:1292`) at
  `machinery-logistics.ts:1269`, and only *reports* the structure's
  `capacity`/`condition` in the refusal payload (`:1278-1285`). The persisted
  structure is not the capacity authority. Recorded as FTW-02 (Low).
- Diesel delivered into the yard is stamped `storageStructureId: 'fuel_tank'`
  (`machinery-system.ts:1139`), tying the lot to the tank.
- `waterSystemStatus` reads the real `water_system` row
  (`water-operations.ts:259`) and returns supply, condition, freeze fraction,
  heater state and failed pump ids (`:285-296`). Condition 0 or a failed pump
  forces `supplyL = 0` (`:275-284`), so the water system really gates stock
  water rather than publishing a label.

## Stage 3 — Best and worst conditions

- `dieselQuoteCentsPerL` is state-derived: catalog base (120¢/L fallback),
  supply-shock multiplier and macro coupling (`machinery.ts:1329-1359`).
- Delivery adds 15¢/L (`fuel-pricing.ts:23`) and bulk tiers 5%@1000 L,
  2%@500 L (`fuel-pricing.ts:15-18`).
- The elevator premium `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20`
  (`machinery.ts:1295`) is a live constant on the elevator path.
- `buildObservation` publishes yard diesel, per-machine reserve rows and the
  quote (`observe.ts:242-256`), so the agent sees level, reserve and price
  before running dry.
- Water freeze is weather-derived: `waterFreezeFraction(tMinC, heated)`
  (`livestock-reserves.ts:102`) is consumed by `waterSystemStatus`
  (`water-operations.ts:264`) and by the herd tick
  (`livestock-tick.ts:322`).

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 1 Identity | Fully functional | distinct persisted rows; only the export is missing (FTW-03) |
| 2 Capability | Fully functional | tank stores diesel, water gates stock supply; capacity read is a Low drift |
| 3 Conditions | Fully functional | quote, reserve, freeze and observation are state-derived |
