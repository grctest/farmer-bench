# Gate 2 - Immediate and stateful

**Verdict: Pass.** Each dairy trigger writes a persisted field that a later tick or outlet reads.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=collect/set_milking/treat/dry_off/milk_screen`, `manage_dairy`, `sell_product` |
| Registration/availability predicate | Dairy herd; parlor delivered for milking; tank serviceable to bind |
| Handler | `collectLivestock` (`registry-livestock.ts:1194`), `manage_dairy` handlers (`animal-care.ts:1909-2320`), `sellLivestockProduct` |
| Engine mutation | `updateLivestock` writes `productUnits`, `healthPct`, `conditionScore`, `head`, `valueCents` (`livestock.ts:198-354`); Night branch writes `lactationDay`, `scc`, `mastitis`, `missedMilkings`, `tankTempC`, `milkFatPct`, `milkProteinPct` (`livestock-tick.ts:1002-1073,1746-1783`); infection writes `disease` + `milkHoldUntilTick` (`livestock-disease.ts:350-357`, `livestock-reportable.ts#applyDairyHpaiMilkHold`) |
| Scheduler/Night caller | Night tick; `dairyTankTick` every tick |
| Persisted state | as in Gate 1 |
| Observation/alert | Tank/dump notices, SCC/welfare issues, hold status, withdrawal |
| Recovery action | Treatment, cooler service, tank cool-down, CADENCE, dry-off |
| Buyer/disposal gate | Hold/screen/withdrawal/temperature/SCC gates precede the lot |
| Ledger/NAV settlement | Wages, wear, treatment, service, dump loss, sale revenue |
| Exact source symbol | `updateLivestock`, `advanceHerdForTick`, `milkAndBlock` (`dairy-operations.ts:786`) |
| Evidence class | source-verified |

## First persisted mutation by trigger

- **Missed milking:** `missedMilkings` is recomputed each Night from `milkingsToday`/`lastMilkingOrdinal` (`livestock-tick.ts:1026-1038`), and `missedMilkingFactor` scales the next collection (`livestock-tick-helpers.ts:525`, `dairy-operations.ts:171-176`). `collect` clears `missedMilkings` to 0 and increments `milkingsToday` (`registry-livestock.ts:1880-1887`).
- **Mastitis/SCC:** Night applies `mastitisRiskFromMissedMilking` and `mastitisRiskFromBedding`, adding cases and SCC uplift (`livestock-tick.ts:1040-1071`); `scc` is persisted on the herd and stamped on milked cows.
- **Cooling failure:** `dairyTankTick` writes `tankTempC` every tick; `dumpShare` and the `COOLER_FAILURE`/`WARM_TANK` notice follow (`livestock-tick.ts:1528-1538`, `finalizeHerdTick:613-631`).
- **Full dump:** at `tankDumpShare >= 1` on Night, `productUnits` is zeroed and the foregone value is posted to `losses` (`livestock-tick.ts:632-659,1781`).
- **Hold:** infection stamps `milkHoldUntilTick`; collection refuses with `MILK_HOLD` (`registry-livestock.ts:1510-1525`).
- **Screen:** `milk_screen` writes `antibioticScreenPositive`, which refuses collection and sale (`registry-livestock.ts:3054-3085`).
- **Dry-off:** `lactationDay` reaches the calibrated dry day and yield becomes zero (`productUnitsPerHead` returns 0 when `dairyDryOffDue`, `livestock-tick-helpers.ts:511`).
- **Incident:** `manage_dairy clean_spill/repair_fire` consumes persisted severity points and keeps bounded residual history (`dairy-operations.ts:1603-1629`, `animal-care.ts:2170-2260`).
