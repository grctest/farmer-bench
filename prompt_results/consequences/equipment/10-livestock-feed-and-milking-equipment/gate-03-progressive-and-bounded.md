# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Omissions and delays: skip `collect`, skip `calibrate_equipment`, skip `manage_dairy service_cooler`, feed a wrong/incomplete ration through `manage_livestock feed`, keep a stale liner/vacuum set. |
| Registration and availability predicate | Same as Gate 1; the consequences run on the Night livestock tick even without a tool call. |
| Handler | `registry-livestock.ts#feedLivestock`; `livestock-tick.ts#advanceHerdForTick`; `dairy-operations.ts#nextTankTempC`, `#tankDumpShare`, `#mastitisRiskFromMissedMilking`, `#mastitisRiskFromBedding`, `#milkSpoilageShare`; `livestock-husbandry.ts#herdDiscipline`. |
| Engine mutation | Per tick: `nextTankTempC` = clamp(target 3 C, current + passive ambient leak + 3 C failure - cooler removal) rounded to 0.1; missed sessions clamp at 3; SCC decays x0.75 per Night (x1 while mastitis > 0) or gains 300 per case plus 40-60/session; mastitis rolls at 0.4%/0.8% per Night (2x/3x milking) times a bedding pressure multiplier capped at 2; lactation advances 1/day and the dry-off factor zeroes milk at the calibrated dry day. |
| Scheduler/Night caller | Livestock system, every phase; Night writes the herd state. |
| Persisted state | `tankTempC`, `scc`, `mastitis`, `missedMilkings`, `lactationDay`, `productUnits`, milk lot multipliers, machine condition/hours. |
| Observation/alert | `get_dairy_status` dumpShare/holdsTarget/SCC/mastitis/missed; tank-dump alert; herd health alerts; ration notices at feed time. |
| Recovery action | `cool_tank`, `service_cooler`, `calibrate_equipment`, `treat_mastitis`, resume milking. |
| Buyer/disposal outlet | Graded dump share discounts the sale; a full dump refuses it; SCC rejection refuses it. |
| Ledger/NAV settlement | Partial dump scales revenue; treatment and service post cash; the herd's product-unit loss is not in NAV (FB-10-07). |
| Exact source symbol | `src/farmbench/engine/dairy-operations.ts#nextTankTempC`; `#tankDumpShare`; `#mastitisRiskFromMissedMilking`; `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`. |
| Evidence class | source-verified |

**Verdict: PASS.**

The clamps are explicit and integer/rounded at each step: dump share is 0..1 with a linear 4-9 C band; mastitis SCC uplift is capped at 600k/mL per Night; missed sessions are capped at 3; milk spoilage is capped at 1; TMR calibration debit is 0.1; dairy incident grade write-down is capped at 0.5 with 8 history entries; machine wear is capped at 5 points per operation; cold-exposure nights are capped at 6 per machine-year. There is no instant reset: SCC decays gradually, tank temperature moves 1.5 C/tick toward target at best, and incidents decay only through paid ticks.

The one asymmetry worth recording: the tank chain is progressive (temperature -> graded dump -> spoilage), while the mixer chain is mostly binary (service overdue blocks mixing; a mouldy lot zeroes dairy product units in one call). That is bounded but not gradual, and the mixer has no breakdown progression at all (FB-10-05).
