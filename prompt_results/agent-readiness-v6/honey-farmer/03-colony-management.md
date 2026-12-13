# Stage 3 - Colony management (feed, water, treat, requeen, split, reposition, upkeep)

Do colony actions consume real inventory, move real economics, and recover from
rejections with actionable guidance?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `manage_bees` actions `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `stand_upkeep`, `dispose_colony`, `sell_hive` routed in `registry-livestock-bees.ts#manageBeesCore` | source-verified | pass |
| Reachable - labour | `beeChoreBlocked` (`registry-livestock-bees-actions.ts#beeChoreBlocked`) gates chores on owner/hired availability and names the rest action | source-verified | pass |
| Reachable - capacity | direct-charge chores increment a per-phase counter; above `APIARY_CHORE_PHASE_CAP` (`8`) one once-keyed overtime posting (`professional_fees`/`cash`) and a `CHORE_CAP_EXCEEDED` notice are emitted (`withApiaryChoreCount`) | source-verified | pass |
| Executed - feed/water | consume real inventory/water, charge ledger entries, and publish `enablingTool` on shortage | source-verified | pass |
| Executed - treat | requires a real `mite-treatment` lot (`INSUFFICIENT_INVENTORY` otherwise), charges `calibratedVarroaTreatmentCentsPerHive`, applies immediate efficacy, sets `honeyWithdrawalUntilTick = ticks + (treatment + post-withdrawal days) * 4`, ignores caller `efficacy`/`withdrawalDays` (`manageBeesTreat`) | source-verified | pass |
| Executed - forced treatment | `force` condemns standing honey (`forcedTreatmentCondemnedKg`), posts shrinkage, applies `forcedTreatmentStandingHit` (`manageBeesTreat`) | source-verified | pass |
| Executed - split | `splitGate` (queenright, >=10,000 population, health >= 50, no withdrawal, >=5 kg syrup, season recovery) then `allocateColonyId` + high-water persistence (`manageBeesSplit`, `apiary-gates.ts#splitGate`) | source-verified | pass |
| Executed - requeen | recovery window from `requeenUntilTick`/`queenPopulationRecoveryCap`, consumed by the tick | source-verified | pass |
| Executed - upkeep | `stand_upkeep` charges `2500 + 20/kg extraction + 20/kg storage`, raises seam capacity, sets `waterCheckPassed` and +1 health (`manageApiaryUpkeep`) | source-verified | pass |
| Effective - mite/winter | `updateColony` applies `MITE_HEALTH_DEBIT_PER_TICK` above `MITE_HEALTH_DEBIT_THRESHOLD`; winter ration/starvation in `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` | source-verified | pass |
| Effective - contract safety | `disposeColony`/`sellHiveColony` refuse a colony reserved by an accepted contract with `CONTRACT_REVIEW_REQUIRED` and name `manage_bees action=cancel_contract` | source-verified | pass |
| Observable / recoverable | `get_apiary_quality`, `get_bee_treatment_guard`, apiary alerts (`observe.ts:3782-3809`), notices for chore cap, winter loss, move stress | source-verified | pass |
| Settled / durable | every mutation posts balanced ledger entries and persists colony/seam/inventory state; `assertApiaryContracts` guards contract/colony consistency | source-verified | pass |

## Trace

- Public tool/action: `manage_bees action=feed|water|treat|requeen|split|reposition|stand_upkeep|dispose_colony|sell_hive`.
- Handler: `registry-livestock-bees-actions.ts#manageBeesFeed`, `#manageBeesWater`,
  `#manageBeesTreat`, `#manageBeesRequeue`, `#manageBeesSplit`, `#manageBeesReposition`;
  `registry-apiary-upkeep.ts#manageApiaryUpkeep`.
- Engine mutation: `ColonyState` (health, population, honeyKg, miteLevel, waterL),
  `ApiaryState` (queen status, treatment, withdrawal, seams, standing), inventory
  lots, ledger.
- Scheduler/Night: `src/farmbench/engine/bees.ts#createApiarySystem` runs the colony
  tick, queen-failure checkpoints, spray-drift roll, forage/dearth, winter settlement
  (`settleApiaryWinterAndStorage`), and contract settlement.
- Observation/alert: notices `APIARY_WINTER_LOSS`, `APIARY_CONTRACT_CANCELLED`,
  `HIVE_MOVE_STRESS`, `CHORE_CAP_EXCEEDED`; apiary taint/hold rows.
- Ledger/NAV: feed/treatment/water/move/upkeep costs post against `cash`; hive value
  sits in the `apiary` NAV bucket.

## Notes

- `deriveSplitReady` in `src/farmbench/engine/bees.ts:346` has no production caller
  (tests only); observation and `get_apiary_quality` use
  `splitGate(...).ready` (`observe-views.ts:3803`, `foundation.ts:841`) (HNY-07).
