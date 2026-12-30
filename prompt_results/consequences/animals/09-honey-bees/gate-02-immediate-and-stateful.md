# Gate 2 — Immediate and stateful

## Verdict

**Functional.** Every reachable omission/flaw writes a persisted colony, contract, lot, notice or ledger mutation on the same tick/action. No consequence is purely advisory.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_bees` actions (`establish`, `feed`, `water`, `treat`, `requeen`, `split`, `place`, `reposition`, `harvest`, `clean_storage`, `storage`, `dispose_colony`, `sell_hive`, `accept_contract`, `cancel_contract`); `sell_product` honey; `manage_sprayer action=notify`; Night `createApiarySystem`. |
| Registration / availability | Always-admitted `manage_bees`; `sell_product` via `hasDomain('apiary')` (F-14 on empty apiary); `manage_sprayer` admitted by sprayer domain. |
| Handler | `manageBeesCore`, `manageBeesFeed`/`Treat`/`Requeue`/`Split`/`Place`/`Reposition`/`Water`/`CleanStorage`; `harvestApiaryHoney`; `manageApiaryContracts`; `createApiarySystem`. |
| Engine mutation | `updateColony` (population, honeyKg, miteLevel, healthPct); `consumeColonyWater`; `settleApiaryWinterAndStorage`; `assessHiveSiting`; `beekeeperFallout`; `postLedgerEntry`. |
| Scheduler / Night caller | `createApiarySystem().run` executes on every phase/tick; day 365 night applies winter settlement; `endDay` night applies storage day. |
| Persisted state | First mutation per trigger: `treat` → `colony.miteLevel` (× (1−0.83)), `miteTreatment`, `honeyWithdrawalUntilTick` (+224 ticks), `chemicalResidueViolation` if forced; `feed` → `syrupReserveKg/.Cents`, `forageDearthTicks=0`, inventory/lot value; `requeen` → `queenStatus:'recovering'`, `requeenUntilTick`, `queenPopulationRecoveryCap`; `split` → parent/daughter population+honey split, `lastSplitTick`, `apiaryColonyHighWater`; `harvest` → new `honey_extracted` lot + `honeyGrade`, `buyerStanding`, `chainAudit`, inventory debit; tick → `smokeTaintPct`, `storageDays/TempC/Humidity`, `valueCents`, `forageDearthTicks`, `beeFeedTicksRemaining`, `sitingHazardFactor`, `driftExposureFactor`, `snow`-free `winterFeedDeficitKg`. |
| Observation / alert | `apiaryAlerts` (world `apiary:dead`, `apiary:health`, `apiary:mite`, `apiary:smoke`, `apiary:siting`, `apiary:queen`, `apiary:feed`, `apiary:withdrawal`, `apiary:starvation`, `apiary:split`); `apiaryStorageAlerts` (`apiary_taint`, `apiary_hold`); `get_apiary_quality`; `get_bee_treatment_guard`. |
| Recovery action | `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `clean_storage`, `harvest`, `clear_honey_residue`, `stand_upkeep`, `dispose_colony`/`sell_hive`. |
| Buyer / disposal gate | `apiarySaleBlocked` (withdrawal + `honeyResidueViolationActive`); `sellLivestockProduct` (grade + buyer band + channel cap); `buyerChannelGate`; `neighbourSaleBlock`; `disposeColony`/`sellHiveColony`. |
| Ledger / NAV settlement | Every trigger that moves cash or inventory posts a balanced `postLedgerEntry`; `computeNav` re-sums `state.apiary[].valueCents`; `honeyGradeCents` adjusts book value. |
| Exact source symbols | `bees.ts#updateColony`, `#createApiarySystem`, `#disposeColony`, `#sellHiveColony`; `bees-winter-storage.ts#settleApiaryWinterAndStorage`; `registry-livestock-bees-actions.ts#manageBeesTreat`; `registry-apiary-harvest.ts#harvestApiaryHoney`. |
| Evidence class | `source-verified`; catalog values `committed-artifact`. No runtime probe. |

## Immediate-mutation catalogue

| Trigger | First persisted mutation |
|---|---|
| Skip winter feed (no syrup) | `winterFeedDeficitKg` accumulates per winter tick; on day 365 night health −= deficit/27.2155×100, population ×(1−fraction) |
| Mite above 0.5 | `healthPct` −0.5/tick; `miteLevel` compounds by `varroaGrowthFactor` × `MITE_SEASONAL_GAIN`/4 |
| Queen failure checkpoint (days 30/120/240) | `queenStatus:'queenless'`; per-tick mortality `1−(1−0.075)^(1/28)` |
| Spray drift near active spray order | `healthPct` −5 one tick, `lastDriftExposureOrdinal`, `beekeeperHit` → `recordNeighbourComplaint` |
| Smoke index ≥ 55 | `smokeTaintPct` += `smokeHoneyTaintRisk(smokeIndex, 1/4)`, health −excess/4/100 |
| `harvest` (evening) | inventory lot + `apiary[].lastHoneyHarvestDay`; caller grade args ignored |
| `accept_contract` | `apiaryContracts[]` + `apiarySeams[]` + booking deposit (only if not internal; currently never) |
