# 3. Colony management

> **Remediation status (2026-12-31): fully functional.** The exported schema admits `quantityKg` and `quantityL` (HNY-08), and `forage` geography is state-derived (HNY-14). The text below is the original 2026-12-28 audit snapshot.

**Stage verdict: fully functional (source-derived)** — every management action mutates/persists state,
charges an engine-owned cost, blocks on missing inventory/labour/cash with a named enabling tool, and
reaches the live `createApiarySystem` tick. The provider schema omits `quantityKg`/`quantityL` (HNY-08).

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_bees` `feed` | order 82 `apiary` `M/A/E`; provider schema missing `quantityKg` | `manageBeesFeed` (actions:299) | consumes a `sugar-syrup` kg lot, adds `syrupReserveKg`/`syrupReserveValueCents`, resets `forageDearthTicks` | winter consumption in `createApiarySystem` | `inventory`, `apiary[].syrupReserve*`; invariant numeric | returns `feedEtaTicks`/`winterRationKg` | debit `apiary` / credit `inventory` | `manageBeesFeed`, `beeFeedTicksRemaining` | source-verified |
| Exposed | `manage_bees` `water` | provider schema missing `quantityL`/`actionId` | `manageBeesWater` (actions:439) | adds `waterL` up to 300 L; cost 2 c/L; idempotent per colony-day-action | `consumeColonyWater` 1 L/tick; stress -0.5 health/tick, 0.5 nectar | `apiary[].colony.waterL`; invariant finite | `waterL`, `waterStressed`, `waterCoverDays`, `waterHaulCostCents`; alert `apiary:water` | debit `utilities` / credit `cash` | `manageBeesWater`, `colonyWaterHaulCostCents`, `consumeColonyWater` | source-verified |
| Exposed | `manage_bees` `treat` | provider schema missing `force` | `manageBeesTreat` (actions:567) | requires `mite-treatment` dose; immediate efficacy 0.83, `miteTreatment` record, 56-day `honeyWithdrawalUntilTick`; `force` condemns honey (zeroes honey, residue flag, standing hit 5) | `varroaGrowthFactor` suppresses growth 42 days; `updateColony` mite health debit above 0.5 | `miteTreatment`, `honeyWithdrawalUntilTick`, `chemicalResidueViolation`, `buyerStanding`; invariant | `get_bee_treatment_guard`, alert `apiary:mite`/`apiary:withdrawal` | debit `chemical`/credit `inventory`; condemned: debit `losses`/credit `inventory` | `manageBeesTreat`, `calibratedVarroaTreatmentCentsPerHive`, `varroaTreatmentGrowthFactor` | source-verified |
| Exposed | `manage_bees` `requeen` | same | `manageBeesRequeue` (actions:842) | requires `queenless` + `requeening` lot; sets `queenStatus:'recovering'`, `requeenUntilTick`, `queenPopulationRecoveryCap` | tick recovers population to cap, returns to queenright at tick | `queenStatus`/`requeenUntilTick`; invariant enforces both-or-neither | alert `apiary:queen` before; observation `queenStatus` | debit `veterinary` / credit `inventory` | `manageBeesRequeue` | source-verified |
| Exposed | `manage_bees` `split` | same | `manageBeesSplit` (actions:977) | `splitGate`; `colony-split` lot; halves pop/honey/syrup; daughter `queenless`; `allocateColonyId` persists high-water | next tick; daughter population recovery after requeen | `apiary[]` + `apiaryColonyHighWater`; invariant duplicate-id/high-water | returns `splitBlockers` on refusal; alert `apiary:split` when ready | debit `veterinary` / credit `inventory` | `manageBeesSplit`, `splitGate`, `allocateColonyId`, `splitRecoveryUntilTick` | source-verified |
| Exposed | `manage_bees` `reposition` | provider schema missing `distanceKm` | `manageBeesReposition` (actions:1228) | placement/seam/geography, optional move plan, move cost, stress | tick | `apiary[]`, `apiarySeams[]`, `hiveMovePlans` consumed | `HIVE_MOVE_STRESS` notice | debit `professional_fees` / credit `cash` | `manageBeesReposition`, `repositionCost` | source-verified |
| Exposed | `manage_bees` `stand_upkeep` | schema includes `extraExtractionKg`/`extraStorageKg` | `manageApiaryUpkeep` (upkeep:328) | fee 2,500 c + 20 c/kg; raises seam extraction/storage; +1 health; sets `waterCheckPassed` | `harvestCapacityPreview` reads seam capacities | `apiarySeams[]` | observation storage/extraction capacity | debit `repairs` / credit `cash` | `manageApiaryUpkeep` | source-verified |
| Exposed | `manage_bees` `clean_storage` / `ventilate_storage` | same | `manageBeesCleanStorage` (actions:1514) | costs 1,200 c, cuts `smokeTaintPct` by 25 | tick smoke taint accumulation | `apiary[].smokeTaintPct` | alert `apiary:smoke` | debit `storage` / credit `cash` | `manageBeesCleanStorage`, `SMOKE_TAINT_MITIGATION_PCT` | source-verified |
| Exposed | `manage_bees` `dispose_colony`/`sell_hive` | same | `manageBeesCore` → `disposeColony`/`sellHiveColony` (bees.ts:2231/2295) | removes colony + seam; refuses reserved/withdrawal/distressed; keeps high-water id | tick | `apiary[]` shrinks; invariant high-water | returns `amountCents`, `grade`, `distressed` | write-off `losses`/`apiary`; sale `cash`/`apiary` | `disposeColony`, `sellHiveColony` | source-verified |
| Executed | winter loss | nightly `createApiarySystem` (bees.ts:1153) | day 365 Night `winterLossFraction` per colony; removes losses; `APIARY_WINTER_LOSS` notice; cancels accepted contracts + refunds deposit | Night | `winterLossAppliedYearIndex`, `springSurvivors`; `reconcileApiaryContractsAfterColonyLoss` | notice | write-off `losses` / `apiary` | `winterLossFraction`, `apiaryWinterSurvivors` | source-verified |
| Reachable | inventory prerequisites | `order_input` (`inputs.ts` order 51), supplier `coop_standard` includes `bee_supply` | `placeInputOrder` | next-morning delivery | delivery tick | creates lots unit kg / colony-treatment / colony | returns `dueDay`, `etaTick` | debit inventory / credit cash | `input-market.ts#placeInputOrder` | source-verified |
| Recoverable | labour gate | `beeChoreBlocked` (actions:71) | every chore checks `beeChoreWorkerAvailable` | no mutation on refusal | — | — | `WORKER_UNAVAILABLE` with `enablingTool: rest_worker`, chore hours | none | `beeChoreBlocked`, `labor-system.ts#beeChoreWorkerAvailable` | source-verified |

## Trace detail

- **Units and integer quantities**: `feed` requires an integer safe kg amount within the lot;
  `treat` consumes one `colony-treatment` dose (`lot.quantity >= 1`); `requeen`/`split` consume one
  `colony` lot; `water` uses litres with a 300 L cap and a 2 c/L haul cost.
- **Calibrated Varroa economics**: cost `calibratedVarroaTreatmentCentsPerHive()` (800 c), immediate
  efficacy `rules.mite_immediate_efficacy` (0.83), cumulative 0.92 at 42 days; the tick's
  `varroaGrowthFactor` suppresses mite growth while a treatment is inside the 42-day window.
- **Honey condemnation / withdrawal**: treating with honey on the hive is refused (`LABEL_VIOLATION`);
  `force:true` zeroes honey, sets `chemicalResidueViolation`, docks buyer standing by 5 and posts the
  condemned value to `losses`. `clear_honey_residue` (separate tool) recovers once the honey is gone
  or a re-sample passes. `honeyWithdrawalUntilTick` blocks harvest and every honey sale outlet.
- **Split gate**: `splitGate` requires queenright, ≥10,000 population, health ≥50, no withdrawal,
  ≥5 kg syrup, inside the 25-day recovery window and early enough in the year. The daughter is
  `queenless` and must be requeened.
- **Move stress**: `hiveMoveStress` (-3 unbriefed, -1 daylight night move) plus the `HIVE_MOVE_STRESS`
  notice.
- **Winter feed**: `winterFeedRationKg` ignores the catalog `winter_feed_target_kg` and returns
  `calibratedWinterRationKg()` (60 lb ≈ 27.2 kg); the tick consumes honey first, then syrup; day 365
  and the nectar start night assess the shortfall (health/population loss).
- **Open gates**: HNY-08 (provider schema omits `quantityKg`/`quantityL`/`force`); HNY-14 (forage
  readout), HNY-15 (observation bloom). `maxColonies` is not in reads (HNY-11).

## Status

- Exposed: **partial** (HNY-08).
- Reachable: **yes** (order_input path works; labour and cash gates are explanatory).
- Executed: **yes**.
- Effective: **yes** (calibrated cost/efficacy, withdrawal, splitting, winter loss all persist).
- Observable/recoverable: **yes**.
- Settled/durable: **yes** (balanced postings, invariants, year boundary).
- Evidence class: `source-verified`; no runtime probe.

