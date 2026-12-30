# Gate 1 — Triggerable and reachable

**Verdict: Partially functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | `buy_livestock` (`species` from `ANIMAL_IDS`, `head`, `housing`, `housingId`); `manage_livestock` actions (`feed`, `water`, `minerals`, `footbath`, `drench`, `fec_test`, `fly_control`, `breed`, `sell`, `movement`, `depopulate`, `remediate_pen`, `clean_incident`, `pen_cleaning`); `perform_species_chore` (`hoof_check`, `parasite_check`, `mortality_pickup`); `register_species_detail`; `graze_paddock`, `rotate_pasture`, `move_herd`, `fence_check`, `establish_paddock`, `manage_pasture`; `shear_wool`; `husbandry_task` (`task=shear`, `dispose`, …); `sell_product`; `send_to_processing`; `cull_livestock`; `manage_predation` (`register`, `install`, `assign_guardian`, `dispose`, `hygiene`); `assess_copper_risk`; `get_herd_status`; `get_species_status`. |
| Registration / availability | `manage_livestock` and `buy_livestock` are spread into the registry by `tools/livestock/livestock.ts`; `perform_species_chore`/`register_species_detail`/`get_species_status` by `tools/registry/species-husbandry.ts`; `shear_wool` order 148 in `tools/registry/crop-animal-expansion.ts`; `manage_predation` order 95.4 in `tools/registry/predation.ts`; `graze_paddock`/`rotate_pasture`/`move_herd`/`fence_check` in `tools/registry/housing.ts`; `sell_product`/`send_to_processing` in `tools/registry/markets.ts`. Species chores require `register_species_detail` (or `registerSpeciesDetail`), with `detailKindFor('sheep') → 'small_ruminant'`. |
| Handler | `manageLivestock` → husbandry / followups (`mineralsFollowup`) / depth (`manageLivestockDepth`) / sales (`manageLivestockSales`); `performSpeciesChore`; `shearWool` (crop-animal-expansion); `predationToolEntries`; `liveAnimalSaleGateBlock`. |
| Engine mutation | `grazePaddock`/`restPaddockGrowth`/`advancePaddocksNight` (`grazing.ts`); `advanceHerdForTick` (`livestock-tick.ts`); `settleMortality`; `applyMineralTick`/`applyCopperPoisoning` (`livestock-nutrition.ts`); `advanceHerdDisease` (`livestock-disease.ts`); `advancePredationNight` (`predation.ts`); `performSpeciesChore`/`advanceSpeciesChoresNight`/`advanceHerdIncidentsNight` (`species-husbandry.ts`); `applyWoolClip` (`livestock-husbandry.ts`). |
| Scheduler / Night caller | `runNightDomainPasses` in `labor-system.ts` calls `advancePredationNight`, `advanceSpeciesChoresNight`, `advanceHerdIncidentsNight`; `advancePaddocksNight` is called from `livestock.ts`; `advanceHerdForTick` runs on the livestock tick. |
| Persisted state | `HerdState.healthPct`, `conditionScore`, `care`, `minerals`, `copperDoseStamps`, `copperAttributionCapped`, `treatments`, `disease`, `quarantineUntilDay`, `parasiteProgramme`, `woolLastShearYearIndex`, `predation`, `speciesDetail`, `mortalityDebt`, `paddockId`, `incident`; `PaddockState` (`forageKgHa`, `forageCeilingKgHa`, `restDays`, `residualCm`, `parasiteLoad`, `fenceOk`); `inventory` (`WOOL-<year>-<herdId>`); `ledger`. |
| Observation / alert | `get_herd_status` (`careStatus`, withdrawal, minerals, wool), `speciesChoreAlerts`, `herdHealthAlerts`, `predationAlerts`, `predationRiskView`, `get_observation`, `get_species_status`. |
| Recovery action | `graze_paddock`/`rotate_pasture`/`move_herd`, `hoof_check`/`parasite_check`, `manage_livestock action=minerals` (`sheep-mineral`), `footbath`/`drench`/`treat`, `vaccinate`, `shear_wool`, `cull_livestock`/`depopulate`, `husbandry_task action=dispose`, `manage_predation`, `remediate_pen`/`clean_incident`. |
| Buyer / disposal gate | `livestockSaleGate`; `processorDeliveryAcceptance`; `sheepCarcassGradeForHerd`; `woolGradeForHerd`; `husbandry_task action=dispose`. |
| Ledger / NAV | `postLedgerEntry`, `postOnceKeyedLedgerEntry` (`ledger.ts`); `computeNav`/`forcedLiquidationNav`/`scoreFarmRun` (`scoring.ts`). |
| Exact symbols | `grazing.ts#grazePaddock`, `#restPaddockGrowth`, `#checkRotation`, `#rotationGate`; `species-husbandry.ts#SPECIES_CHORES`, `#performSpeciesChore`; `animal-enterprises.ts#shearWool`, `#woolGradeForHerd`; `predation.ts#predationRisk`, `#installPredatorControl`, `#assignGuardian`; `livestock-cohorts.ts#cullClassForHerd`; `livestock-processing.ts#sheepCarcassGradeForHerd`. |
| Evidence class | **source-verified** (no runtime probe). |

## Coverage check

- **Reachable** from live public actions: feed/water neglect (`manage_livestock
  action=feed|water`), grazing/rotation (`graze_paddock`, `rotate_pasture`),
  rest/residual overgrazing, parasite pressure (`graze_paddock` +
  `parasite_check`), lameness (wet weather + stale footbath + density; `footbath`
  and `hoof_check` enable the managed leg), copper (`manage_livestock
  action=minerals` with `mineral-mix`, or `feed` with `allowHazard`), disease /
  quarantine (`report_disease`, `vaccinate`, `treat`), predation
  (`manage_predation`), overstocking (lambing can push head above the 80 cap;
  `buy_livestock` refuses a purchase over the cap), wool (`shear_wool`), cull
  and slaughter (`cull_livestock`, `send_to_processing`, `manage_livestock
  action=sell|auction`), disposal and incidents (`husbandry_task action=dispose`,
  `clean_incident`, `remediate_pen`).
- **Not reachable without seeded state**: `paddock.fenceOk = false` — no live
  tool or Night pass writes it; `rotationGate` refuses when false and
  `fence_check repair:true` repairs it (F-06). `herd.incident` is seeded only
  from a catalog `fire` event or an opened `barn_fire`/`chemical_spill`
  incident, not from a sheep-only event.
- **Configuration-only / dead helpers do not count**: `WOOL_KG_PER_HEAD`
  (zero callers), `divergentHerdCapacitySpecies` (build-time report),
  `survivorsAfterDays` (advisory projection).
- **Live writer differs from helper**: `fleeceConditionGrade`'s
  `moistureTaint` parameter is accepted but always passed `false`
  (`woolGradeForHerd`) — no live path sets it (F-10).

## Gate verdict

Every failure class named in the prompt has at least one live public trigger,
except the two noted gaps (fence-break writer; muddy-fleece taint). Overall:
**Partially functional**.
