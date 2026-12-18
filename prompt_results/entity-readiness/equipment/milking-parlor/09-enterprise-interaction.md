# Stage 9 — Interaction with the dairy enterprise it serves

**Stage verdict: Fully functional** (the parlor-to-milk loop is live and per-cow; no runtime probe).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Timed collect flows work-order-equivalent hours → `dailyMilkKg` → per-cow `milkLbDay`/SCC/components → inventory lot → saleable milk | `collectLivestock` lines 1320–1325, 1792–1804, 1865–1924, 1985–2035; `livestock-tick-helpers.ts#productUnitsPerHead`; `dairy-operations.ts#dailyMilkKg` | source-verified | Pass |
| Mastitis accrues .004/day at 2×, .008/day at 3×; SCC and components shift | `livestock-tick.ts:1099`; `livestock-cohorts.ts#advanceDairyCows` line 1209, `#dairyPerCow`; `dairy-operations.ts#mastitisSccUplift`, `#deriveMilkComponents` | source-verified | Pass |
| Withdrawal and `saleBlocked` exclude treated cows' milk | `collectLivestock` lines 1274–1281, 1624–1665, 1916; `livestock-cohorts.ts#dairyPerCow` line 1127; `livestock-health.ts#checkLivestockSaleAllowed` | source-verified | Pass |
| Condition 60 produces materially less saleable milk than 90 | `livestock-tick-helpers.ts#productUnitsPerHead` line 560–562 with `machineWorkRateFactor` | source-verified arithmetic | Pass (~13% less) |
| `dairyTankTick` receives persisted milk state | `livestock-tick.ts` lines 1532–1554; `dairy-operations.ts#dairyTankTick`, `#headWeightedTankTempC`, `#bulkTankObservation` | source-verified | Pass |

## Complete trace

- **Tool/action/schema.** `manage_livestock action:'collect'` (`product:'milk'`), `treat`, `milk_screen`, `get_dairy_status`, `sell_product`; caller `tankTempC` is echoed as `ignoredArgs` and cannot clear a persisted warm tank.
- **Registration/availability.** `livestockToolEntries`, `animalCareToolEntries`; dairy domain, herd, delivered parlor and serviceable tank required.
- **Handler/mutation.** Per-cow ids filtered by `checkAnimalSaleAllowed` and a second `saleGateForHerd` scoped to explicit ids. Herd-level `checkLivestockSaleAllowed(herd.id, herd.treatments, ticks)` blocks collection with `WITHDRAWAL_BLOCKED` incl. `withdrawalCause`. `milkAndBlock` derives `saleBlocked` from withdrawal/temperature/SCC at identical thresholds; `milkComponentPricing` settles fat/protein/SCC/screen once; `milkGrade` labels the lot and `netPriceMultiplier` is persisted on the lot. `decProductUnits` books the collected units; `bulkTankUsedL` updated from `bulkTankOccupancyLitres`.
- **Scheduler/Night.** Night dairy tick advances lactation, SCC decay, mastitis draw (0.004/0.008 × bedding pressure), missed-session pressure, dry-off at 305 d, and accrues `productUnits` from `dailyMilkKg` × factors × `machineWorkRateFactor(parlorCondition)`; `dairyTankTick` warms/cools the tank from cooler capacity and weather; `milkSpoilageShare`/`tankDumpNotice` drive dumps.
- **Persisted state/invariants.** `HerdState.productUnits`, `scc`, `mastitis`, `tankTempC`, `lactationDay`, `missedMilkings`, `treatments`; `AnimalState.scc`, `milkLbDay`, `milkFatPct`, `milkProteinPct`, `saleBlocked`, `lastMilked*`; `InventoryLotState` with grade/components/SCC/origin. Dispatcher invariants post-invoke.
- **Observation/alert.** `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE`, `ANTIBIOTIC_SCREEN_POSITIVE`, `MILK_HOLD`, `TANK_FULL` codes; `get_dairy_status`, `Observation.parlourCrew`, `herdWithdrawalClocks`.
- **Ledger/NAV.** Collect posts inventory/livestock_sales at catalog value; sale applies `milkOutletBlock` grade/SCC/dump truth at every outlet (processor + six alternates), caller overrides ignored. Parlor resale contributes to NAV; saleable milk contributes receivables/cash.
- **Repeat/economical.** A second collect re-reads persisted cow/tank truth; dumped milk decrements units and never becomes a saleable lot; a rejected collect changes no inventory. No runtime probe; no profitability claim.

## Resolved since prior audit

- The "record-only milking" concern is not present in current source: collect mutates per-cow state, herd state, machine state, inventory and the ledger, and the Night tick consumes the produced units.

Back to [pack index](README.md).
