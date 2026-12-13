# Gate 2 - Immediate and stateful

The first material effect changes persisted machine condition/fuel/
out-of-service, herd health/SCC, ration, tank temperature, milk grade/quantity,
inventory or liability.

## First persisted mutations (source-verified)

| Trigger | First mutation |
|---|---|
| `mix_tmr` with overdue calibration | TMR lot carries `tmrMix.calibrationDebitPct`; mixer wear and fuel tank drop; repairs/cash postings |
| Feed contaminated TMR | herd intake/health product state changes from `assessFeedHazard`; ration-switch/ sorting waste recorded |
| Collect with overdue parlor calibration | herd `scc` rises 120; milk component multiplier 0.9; `linerHours` rises; parlor wear; notice posted |
| Missed milking | herd `missedMilkings`; `missedMilkingFactor` lowers production |
| Warm tank (cooler failure) | herd `tankTempC` rises; dump share scales production; `WARM_TANK`/`COOLER_FAILURE` notice |
| Full dump | `productUnits: 0`; `losses` debit / `livestock_sales` credit posting |
| Mastitis treatment | cases cleared, SCC reset, withdrawal posted |
| Tank serviceability failure | `bind_tank`/collect refused with `COOLER_UNAVAILABLE`/`MACHINE_OUT_OF_SERVICE` |
| Machine breakdown | `outOfService`, `readyTick`, order/collection gated |

## Verdict

Every trigger examined writes persisted state. No notice-only consequence was
found among the required classes.
