# Gate 7 — Recoverable at real cost

## Verdict

**Functional, with two caveats.** Feed, treat, requeen, split, reposition, clean-storage and harvest-after-withdrawal are reachable, bounded and charged once. Caveats: the +1 health/tick baseline makes some recovery cheaper than intended (F-04), and direct-charge chores post no labour cost except the >8-per-phase overtime (F-13).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_bees` `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `place`, `clean_storage`, `stand_upkeep`, `harvest`, `clear_honey_residue`. |
| Registration / availability | `manage_bees` unconditionally; `beeChoreBlocked` gates each chore on `beeChoreWorkerAvailable` (`WORKER_UNAVAILABLE` + `rest_worker`). |
| Handler | `manageBeesFeed`, `manageBeesWater`, `manageBeesTreat`, `manageBeesRequeue`, `manageBeesSplit`, `manageBeesReposition`, `manageBeesCleanStorage`, `manageApiaryUpkeep` (`stand_upkeep`), `harvestApiaryHoney`. |
| Engine mutation | `feed` adds `syrupReserveKg`; `treat` sets `miteLevel×(1−0.83)` and a 224-tick withdrawal; `requeen` sets `queenStatus:'recovering'` + `queenPopulationRecoveryCap`; `split` halves colony and allocates a queenless daughter; `reposition` sets placement/placementFactor/geographyBasis; `clean_storage` removes 25 taint points; `harvest` clears a fractional honeyKg and creates a lot. |
| Scheduler / Night caller | The next winter tick drains syrup; requeen recovery and population recovery happen in `createApiarySystem`; split recovery in `splitGate` (`lastSplitTick`). |
| Persisted state | `syrupReserveKg`, `syrupReserveValueCents`, `miteTreatment`, `honeyWithdrawalUntilTick`, `queenStatus`, `requeenUntilTick`, `queenPopulationRecoveryCap`, `lastSplitTick`, `placement`, `placementFactor`, `smokeTaintPct`, `apiaryColonyHighWater`. |
| Observation / alert | `apiary:feed`, `apiary:mite`, `apiary:queen`, `apiary:split`, `apiary:withdrawal`; `get_apiary_quality.splitReady/splitBlockers`. |
| Recovery action | Bounded and paid: feed = syrup lot value; treat = dose cost (capped at 800c `calibratedVarroaTreatmentCentsPerHive`); requeen = queen lot value (≈4500c); split = colony-split lot value (≈6000c); reposition = `repositionCost` at loaded wage; clean_storage = 1200c; water = 2c/L; stand_upkeep = 2500c + 20c/extra unit. |
| Buyer / disposal gate | Recovery cannot bypass sale gates: withdrawal and residue flags still block `sell_product`; the harvest action refuses while a withdrawal is active (`LABEL_VIOLATION`). |
| Ledger / NAV settlement | Each action posts once via `postLedgerEntry` (feed debits `apiary`/credits `inventory`; treat debits `chemical`; requeen debits `veterinary`; split debits `veterinary`; reposition debits `professional_fees`; clean_storage debits `storage`; water debits `utilities`); `apiaryChoreOvertimeOnceKey` guards the >8 chore overtime; `apiaryColonyHighWater` prevents duplicate ids. |
| Exact source symbols | `registry-livestock-bees-actions.ts#manageBeesFeed/#manageBeesTreat/#manageBeesRequeue/#manageBeesSplit/#manageBeesReposition/#manageBeesCleanStorage`; `registry-apiary-upkeep.ts#manageApiaryUpkeep`, `#repositionCost`; `apiary-quality.ts#repositionCost`; `apiary-gates.ts#splitGate`, `#splitRecoveryUntilTick`. |
| Evidence class | `source-verified`. No runtime probe. |

## Recovery cost / gain table

| Action | Cost | Bounded gain | Residual |
|---|---|---|---|
| `feed` | syrup lot value (120c/kg) | raises reserve; sets `forageDearthTicks=0`; raises feed ETA | taint/health/mite unaffected |
| `treat` | ≤800c/dose | mite ×0.17 immediately, ×0.08 at 42d; blocks harvest 56 days | 14-day withdrawal + 42-day treatment window; health still −0.5/tick until mite ≤0.5 |
| `requeen` | queen lot value | queenStatus → recovering; +2%/day population up to 20000 after 25 days | 25-day recovery; queenless mortality continues until then |
| `split` | colony-split lot value | new queenless daughter B-<n+1> | daughter needs requeen; `lastSplitTick` blocks a second split 25 days |
| `reposition` | `repositionCost` (≥0.5h at loaded wage) | removes siting hazard / sets placementFactor | health already lost not restored; move stress if unplanned |
| `clean_storage` | 1200c | −25 smokeTaintPct | capped once per action; below 8 taint it stops mattering |
| `harvest` | extraction labour (`apiaryExtractionLabour`) | creates lot at persisted grade | honey remains if capacity-bound (`unharvestedKg`) |
| `clear_honey_residue` | none | clears residue after disposal or a passing `residue_test` | withdrawal clock still independently blocks |

## Retry / double-charge checks

- `treat` refuses when `miteTreatment !== undefined` or withdrawal active; `requeen` refuses a non-queenless colony; `split` gated by `lastSplitTick`; `dispose`/`sell_hive` remove the colony (second call `UNKNOWN_ID`); `water` dedupes on `colony-water-haul:{year}:{day}:{colony}:{actionId}`; `harvest` refuses a second same-day harvest; `storage` carryover once-key `honey-carryover:{year}:{week}`.
