# Operation, capacity, buffers and scheduling

## Scope

Verify throughput is bounded by 6 stalls, 2–3 h/day per 40 cows and 2–3
milkings/day; that a work order consumes operator-hours and cow-time; that 40+
cow herds pay the published time rather than a free instant action; that a
bulk-tank buffer blocks milking when full; and that per-cow `dailyMilkKg`,
`milkLbDay`, SCC and components reach persisted cow state and `dairyTankTick`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_livestock action=collect`; observation publishes `parlourCrew` (milkings due/done/missed, tank temp, SCC, mastitis, withdrawal, qualified crew, parlor condition) and bulk-tank occupancy. Evidence: source-verified. |
| Reachable | Pass | `parlorMilkingHours(head, sessions)` = `cows * 2.5 * sessions / 40` (rounded up 0.01); `PARLOR_HOURS_PER_40_COWS = 2.5`; `milkingSessionHours(head)` for one round. Scheduler `parlorHoursForState` reserves the day's parlor crew hours in `crewHoursAfterReserves`, and `get_action_capacity` publishes it. Evidence: source-verified. |
| Executed | Partial | Collect charges `milkingHours = milkingSessionHours(herd.head)` to the machine (`parlorOperatorHoursToday`) and, when a hired `milker` is bound, records `updateWorkerDay` + `recordOperatorHoursWorked`. A herd of 40 cows therefore consumes 2.5 h per round. It is **not** a work order, so no work-order operator-hours/cow-time settlement occurs; owner hours are only reflected through the parlor reserve. Evidence: source-verified. |
| Effective | Pass | One collect draws the herd's accrued `productUnits` (milk in lb, `productUnitsPerHead` = `dailyMilkKg * 2.20462 / 4` per tick). Tank check: `bulkTankOccupancyLitres` vs `tank.milkCapacityL` → `TANK_FULL` with `enablingTool: 'sell_product'`. Evidence: source-verified. |
| Observable & recoverable | Partial | `TANK_FULL` names the enabling sell; `MACHINE_OUT_OF_SERVICE`, `PARLOR_OVER_CAPACITY`, `PARLOR_BUSY`, `COOLER_UNAVAILABLE`, `MILK_HOLD`, `WITHDRAWAL_BLOCKED`, `SCC_DUMPED` all return specific non-destructive codes. No consolidated per-cow yield readout exists beyond `milkLbDay`. Evidence: source-verified. |
| Settled & durable | Pass | `dairyTankTick` runs each tick in `livestock-tick.ts` on `nextTankTempC` and drives `tankDumpShare`; per-cow `milkLbDay`, `scc`, `milkFatPct`, `milkProteinPct`, `lastMilkedDay` are persisted; lot carries `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`. Evidence: source-verified. |
| Repeatable | Partial | Multiple rounds per day work; cadence is not capped; per-cow milk is a flat average. Evidence: source-verified. |

## Trace

Night: `livestock-tick.ts` → `productUnitsPerHead` → `dailyMilkKg` (Wood curve,
frequency factor) × 2.20462 × missed factor × tank dump share × mastitis factor
× `machineWorkRateFactor(parlorCondition)` → `/4` per tick → `updateLivestock`
adds `head * unitsPerHead * productionSufficiency` to `herd.productUnits`.

Day: `manage_livestock action=collect` → `resolveProductUnitDraw` →
`TANK_FULL` check → `milkAndBlock` → `deriveMilkComponents` →
`milkComponentPricing` → `milkCollectValueCents` → `postLedgerEntry`
(`inventory` / `livestock_sales`) → inventory lot (`milkFatPct`, `scc`,
`grade`, `netPriceMultiplier`) → `state.livestock` (buckets, `milkingsToday`,
per-cow `milkLbDay`, `scc`, components) → machine wear.

## Verdict

**Partially functional** (source-verified): the throughput, tank and milk-state
loop is real; the missing work-order/cow-time binding, the flat per-cow
allocation and the uncapped cadence keep it from fully passing.

## Findings

- **MP-F03 (High)**: no work order binds the parlor; the live path is
  synchronous collect.
- **MP-F07 (Medium)**: per-cow `milkLbDay` is `stockUnits * 4 / ids.size`, not
  per-cow `dailyMilkKg`.
- **MP-F04 (Medium)**: cadence not capped.

