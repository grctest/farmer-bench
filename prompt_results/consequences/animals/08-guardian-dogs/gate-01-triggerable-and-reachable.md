# Gate 1 - Triggerable and reachable

**Verdict: Partially functional.**

Every case below is traced from a registered public tool to a persisted mutation. A helper
that no public path reaches is not counted.

## Trace tuple

- **Public tool/action and schema**: `buy_livestock` (species `guardian_dog`, head 1..4);
  `register_species_detail` and `perform_species_chore` (`walk_guardian_dogs`,
  `repair_yard`, `water_yard`, `mortality_pickup`); `manage_predation`
  (`register`, `assign_guardian`, `install`, `hygiene`, `dispose`, `risk`, `status`);
  `manage_livestock` (`feed`, `water`, `call_vet`, `clean_incident`, `sell`, `auction`);
  `cull_livestock`; `send_to_processing`; `pledge_collateral`.
- **Registration and availability predicate**: all entries are sorted into
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY`. `manage_livestock`, `manage_predation`,
  `perform_species_chore` and `buy_livestock` are phase `M/A/E`; `get_species_status` is phase
  `*` (the `manage_predation` risk/status actions remain inside the `M/A/E` tool entry).
  `send_to_processing`, `sell_product` and `cull_livestock` sit behind
  `hasDomain(state,'livestock')` (`src/farmbench/tools/registry.ts#availableToolsForState`),
  which a guardian herd activates.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`;
  `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`;
  `src/farmbench/tools/registry/predation.ts#predationToolEntries`;
  `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`;
  `src/farmbench/tools/registry/animal-care.ts#animalCareEntries`.
- **Engine mutation**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`,
  `#guardianWalkReduction`, `#withoutGuardianWalkStamp`;
  `src/farmbench/engine/predation.ts#registerPredation`, `#assignGuardian`,
  `#advancePredationNight`, `#installPredatorControl`, `#checkBarnHygiene`,
  `#chooseDisposalMethod`.
- **Scheduler/Night caller**: `src/farmbench/engine/labor-system.ts#runNightDomainPasses`
  calls `advancePredationNight` then `advanceSpeciesChoresNight` then
  `advanceHerdIncidentsNight` in that fixed order.
- **Persisted state**: `HerdState.head/valueCents/healthPct/feedReserveKg/waterReserveL/care`,
  `HerdState.workingAnimal`, `HerdState.yardSiting`,
  `HerdState.predation.{events,controls,guardianHerdIds,disposalMethod,beddingConditionPct,pestCount,lastHygieneDay,guardianWalkYearIndex,guardianWalkDay}`,
  `HerdState.speciesDetail.lastGuardianWalk{YearIndex,Day}`, `HerdState.movements`, `HerdState.incident`,
  `ExtendedSystemsState.herdIdHighWater`, the ledger.
- **Observation/alert**: `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`,
  `src/farmbench/engine/predation.ts#predationAlerts`, `#predationRiskView`,
  `src/farmbench/engine/observe-views.ts` herd fields `predationRiskBand`,
  `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak`, `historicalEvents`,
  `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`.
- **Recovery action**: feed/water/vet care, `walk_guardian_dogs`, `repair_yard`, `water_yard`,
  predator controls, barn hygiene, carcass disposal, `buy_livestock`.
- **Buyer/disposal gate**: product/processing/auction/live-sale/deadstock outlets listed in
  `gate-08-valued-and-refused-correctly.md`.
- **Ledger/NAV settlement**: `src/farmbench/engine/ledger.ts#postLedgerEntry`;
  `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`,
  `#livestockWriteOffEntries`; `src/farmbench/engine/scoring.ts#computeNav` (livestock bucket,
  forced haircut 0.85).
- **Evidence class**: source-verified; committed-artifact for catalog JSON and the guardian-dog
  test file (not executed).

## Case-by-case reachability

| Case | Public path | Persisted effect | Verdict |
|---|---|---|---|
| Buy a working dog | `buy_livestock species=guardian_dog` | New `HerdState` with `workingAnimal: true`, `yardSiting`, 3-day feed/water reserve, 40,000 c + 45 c starter feed posted | Reachable |
| Feed / water / vet | `manage_livestock action=feed|water|call_vet`, `husbandry_task` | `care` stamps, reserves, health, cash postings | Reachable (vet needs `issue_vet_script`) |
| Yard repair | `perform_species_chore choreId=repair_yard` | `yardSiting.{secured,sheltered}` true, 12,000 c posting | Reachable only while `housing==='confined'` or `housingId` set |
| Yard water | `perform_species_chore choreId=water_yard` | `+40 L`, `yardSiting.water=true`, water care stamp, 400 c | Reachable |
| Walk | `perform_species_chore choreId=walk_guardian_dogs` | `speciesDetail.lastGuardianWalk*`; `predation.guardianWalk*` **only if the dog herd already has a predation seam** | Reachable but deterrence stamp conditional |
| Opt dog into predation | `manage_predation action=register herdId=<dog>` | `predation` seam `{events:[],controls:[],beddingConditionPct:90,pestCount:4}` | Reachable |
| Assign guardian | `manage_predation action=assign_guardian` | `protected.predation.guardianHerdIds += dogId` | Reachable only after register+walk+water freshness |
| Predation event | Night `advancePredationNight` | `events +=`, head removal, `death` movement, write-off posting | Reachable |
| Death from neglect | Night `settleMortality` | head loss, mortality debt, `death` movement | Reachable |
| Dog death clears walk | mortality and predation-kill paths | `withoutGuardianWalkStamp` | Reachable in those two paths |
| Dog death clears walk on sale | `manage_livestock action=sell` | **not cleared** | Gap (`GD-SALE-LEAVES-STAMP`) |
| Unassign / reassign | none | none | **Not reachable** (`GD-NO-UNASSIGN`) |
| Bite liability | Night `advanceHerdIncidentsNight` | condition requires a pre-existing dog incident with `history.length === 1` | **Not reachable** (`GD-BITE-UNREACHABLE`) |
| Dog product sale | `process_livestock` | refused `UNKNOWN_PRODUCT` | Reachable refusal |
| Dog processing | `send_to_processing` | accepted; scheduled `productId: 'guardian_dog'` payout | Reachable (inconsistent, `GD-PROCESSING-PHANTOM`) |
| Dog live sale | `manage_livestock action=sell` | 0 c/head, herd kept at head 0 | Reachable (`GD-ZERO-SALVAGE`) |
| Dog auction | `manage_livestock action=auction` | book-value bid ladder, herd removed at 0 head | Reachable |
| Dog collateral | `pledge_collateral` | refused: collateral must resolve to machine/structure/lot | Reachable refusal |

## Required proof

- Care, yard, walk, assignment, predation-event and death cases have public paths. **Met** with
  the caveats above.
- Every care/fatigue/injury/yard/assignment/death case reachable without undocumented
  prerequisites. **Not met**: the walk/assign chain needs a separate `manage_predation
  action=register` on the dog herd and fresh water care before assignment.
- Helpers alone do not count. **Met**: every helper cited here has the public caller named.

## Evidence

Source-verified: `species-husbandry.ts#performSpeciesChore` (walk branch writes the predation
stamp only inside `if (herd.predation !== undefined)`), `#guardianWalkReduction`,
`predation.ts#assignGuardian`, `#advancePredationNight`,
`registry-livestock-sales.ts#buyLivestock` (new-herd branch), `labor-system.ts#runNightDomainPasses`.
Committed-artifact: `tests/unit/entity-readiness/animals-guardian-dog.test.ts` builds the dog
seam by calling `registerPredation` on the dog before walking (lines 107-117) - the test itself
supplies the prerequisite the public flow does not.
