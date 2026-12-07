# Gate 1 — Triggerable and reachable

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Public tool/action | `buy_livestock`, `manage_livestock` (`milk_screen`, `treat`, `collect`, `sell`), health programme, tank/cooler, Night dairy tick | `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3361`) | source-verified |
| Buy path | `dairy_cow` 6–40 head, cap 40 | `HERD_HOUSING_CAPS` (`livestock-constants.ts:56`) | source-verified |
| Availability predicate | Same cap across buy/tick/welfare | `livestock-constants.ts:56`, `:73` | source-verified |
| Handler | Live daily tick dairy block | `livestock-tick.ts:997-1075` | source-verified |
| Engine mutation | lactation day, SCC, mastitis, missed milkings, tank temp | `livestock-tick.ts:1007-1067`, `:1766-1777` | source-verified |
| Scheduler/Night | Night dairy tank tick and dump posting | `dairyTankTick` (`dairy-operations.ts:525`) via `livestock-tick.ts:1523`, dump ledger `:632-659` | source-verified |
| Observation | `bulkTankObservation` (`dairy-operations.ts:372`), `buildObservation` (`observe.ts:2931`) | source-verified |
| Recovery | milking, treat_mastitis, cooler service, tank clean, dry-off, cull | `care.ts:22`, `COOLER_SERVICE_COST_CENTS` (`dairy-operations.ts:294`) | source-verified |
| Buyer gate | `milkOutletBlock` (`dairy-operations.ts:768`), product gate `MILK_HOLD` (`registry-livestock-sales.ts:344-360`) | source-verified |
| Ledger/NAV | `postLedgerEntry`, `computeNav` (`scoring.ts:777`) | source-verified |

## Verdict

Partially reachable. Missed milking, mastitis/SCC, cold-chain failure, dump and hold are reachable. Fire/spill milkhouse consequences and end-to-end dispatch were not runtime-confirmed.
