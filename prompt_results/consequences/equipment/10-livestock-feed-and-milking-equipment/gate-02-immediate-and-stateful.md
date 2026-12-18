# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `buy_machine`, `buy_livestock`, `mix_tmr`, `manage_livestock feed/collect`, `manage_dairy bind_tank/service_cooler/cool_tank/treat_mastitis/clean_spill/repair_fire`, `calibrate_equipment`, `repair_machine`, `sell_product`. |
| Registration and availability predicate | As Gate 1; dairy mutation tools need a livestock domain and a dairy herd; `mix_tmr` needs a delivered, serviceable, non-grounded, non-laid-up, not-service-overdue mixer. |
| Handler | `inputs.ts#mix_tmr`; `registry-livestock.ts#feedLivestock` and `collectLivestock`; `animal-care.ts#manage_dairy`; `machinery-logistics.ts#calibrateToolEntry`; `machinery-repair.ts#repair_machine`. |
| Engine mutation (first persisted effect) | `mix_tmr` debits the four feed lots and writes one `tmr-ration` lot plus `herd.fedTMRUntilDay/Year`. `feed` adds kg/value to `feedReserveKg/ValueCents`, writes `feedLot.components`, `rationOutputDebitPct`, bunk cm/head, and can zero dairy `productUnits` on a mycotoxin lot. `collect` decrements `productUnits`, appends a milk lot stamped `milkFatPct/milkProteinPct/scc/grade/netPriceMultiplier`, stamps `lastMilkDay/Year`, `milkingsToday`, `lastMilkingOrdinal`, parlor wear/linerHours and possibly `outOfService/readyTick`. Night writes `lactationDay`, `scc`, `mastitis`, `missedMilkings`, `tankTempC`, `milkFatPct/milkProteinPct`, and zeroes `productUnits` at a full dump. `manage_dairy` writes `cooler`, `tankMachineId`, `tankTempC`, `mastitis/scc/treatments`, `incident`. |
| Scheduler/Night caller | Livestock tick every phase; Night branch in `livestock-tick.ts#advanceHerdForTick`; machinery Night pass; labour Night domain passes (herd incidents, emergencies). |
| Persisted state | Machine records, herd milking/health/cooler/incident fields, feed and milk inventory lots, notices, ledger. |
| Observation/alert | Tool result data (ignoredArgs, hazard, ration completeness, dump share), tank-dump alert, SERVICE_DUE, CALIBRATION_STATUS, DAIRY_PRODUCT_SPILL, herd health alerts. |
| Recovery action | Re-mix/feed a correct ration, calibrate, service cooler, cool tank, treat mastitis, CIP, repair, draw from lay-up. |
| Buyer/disposal outlet | Milk outlet gate; machine sale; processor cull. |
| Ledger/NAV settlement | Feed value moves from inventory to herd reserve (then `feed` expense on consumption); mix posts fuel/repairs cash; collect posts inventory debit / `livestock_sales` credit; services and treatments post cash; machine NAV follows `withRecomputedResale`. |
| Exact source symbol | `src/farmbench/tools/registry/inputs.ts#mix_tmr`; `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/tools/registry/animal-care.ts#manage_dairy`. |
| Evidence class | source-verified |

**Verdict: PASS.**

Every live dairy action writes persisted state in the same call, and the Night tick continues from that state. Two qualifications are recorded elsewhere rather than counted as passes:

- The product-unit loss from a full tank dump is persisted (units zeroed), but its paired ledger posting is P&L-neutral (FB-10-07).
- The tank's own condition is not advanced by dairy work (FB-10-08); its temperature and the herd's SCC are.
