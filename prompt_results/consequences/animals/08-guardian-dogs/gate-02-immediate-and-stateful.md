# Gate 2 - Immediate and stateful

**Verdict: Partially functional.**

Each trigger below is followed to its first persisted mutation. "Stateful" means the mutation is
written into `FarmState`, survives the tool call, and is read by a later system - not a notice or
response-only label.

## Trace tuple

- **Tool/schema**: `buy_livestock`, `perform_species_chore`, `manage_predation`,
  `manage_livestock`, `cull_livestock`, `send_to_processing`, `pledge_collateral`.
- **Availability**: phase `M/A/E` (reads `*`), livestock domain for the sale/processing entries
  (`src/farmbench/tools/registry.ts#availableToolsForState`).
- **Handler**: `registry-livestock-sales.ts#buyLivestock`; `registry/species-husbandry.ts#speciesHusbandryToolEntries`;
  `registry/predation.ts#predationToolEntries`; `registry-livestock.ts#manageLivestock`;
  `registry/animal-care.ts#animalCareEntries`.
- **Engine**: `predation.ts#registerPredation`, `#assignGuardian`, `#advancePredationNight`,
  `#installPredatorControl`, `#checkBarnHygiene`, `#chooseDisposalMethod`;
  `species-husbandry.ts#performSpeciesChore`, `#guardianWalkReduction`,
  `#withoutGuardianWalkStamp`; `livestock-tick.ts#advanceHerdForTick`;
  `livestock-tick-helpers.ts#settleMortality`; `livestock-value.ts#removeHeadAndValue`.
- **Night caller**: `labor-system.ts#runNightDomainPasses` (`advancePredationNight` ->
  `advanceSpeciesChoresNight` -> `advanceHerdIncidentsNight`).
- **Persisted state**: listed per trigger below.
- **Observation/alert**: `speciesChoreAlerts`, `predationAlerts`, `predationRiskView`,
  herd observation fields, `get_herd_status` care block.
- **Recovery**: the remedies in `gate-07-recoverable-at-real-cost.md`.
- **Buyer/disposal gate**: `gate-08-valued-and-refused-correctly.md`.
- **Ledger/NAV**: `postLedgerEntry`; livestock bucket in `scoring.ts#computeNav`.
- **Evidence class**: source-verified.

## First persisted effect per trigger

| Trigger | Before | First persisted after | Later reader |
|---|---|---|---|
| `buy_livestock species=guardian_dog head=1 housing=confined` | no dog herd | New herd: `head:1`, `valueCents:40000`, `healthPct:100`, `feedReserveKg:1.5`, `waterReserveL:12`, `workingAnimal:true`, `yardSiting:{secured:true,sheltered:true,water:true}`, purchase movement; ledger `livestock` debit 40,000, `inventory` debit 45, `cash` credit 40,045 | `herdStatus`, `herdWelfare`, `predationRiskView` |
| `perform_species_chore choreId=walk_guardian_dogs` (dog registered for predation) | no walk stamp | `speciesDetail.lastGuardianWalkYearIndex/Day`, `predation.guardianWalkYearIndex/Day`; `healthPct +1` capped 100; `cash -800` | `guardianWalkReduction`, `assignGuardian` |
| `perform_species_chore choreId=walk_guardian_dogs` (dog **not** registered) | no walk stamp | Only `speciesDetail.lastGuardianWalk*`; `healthPct +1`; `cash -800`. No `predation` stamp | `guardianWalkReduction` still returns 0 |
| `perform_species_chore choreId=repair_yard` | `yardSiting` with any false flag | `yardSiting:{secured:true,sheltered:true,water:preserved-or-reserve>0}`; `cash -12,000` | `herdWelfare`, `guardianWalkReduction` |
| `perform_species_chore choreId=water_yard` | stale water | `waterReserveL +40`, `yardSiting.water=true`, `care.lastWaterCheck*`; `cash -400` | `guardianWalkReduction` water freshness |
| `manage_predation action=register herdId=<dog>` | no predation seam | `predation:{events:[],controls:[],beddingConditionPct:90,pestCount:4}` | Night draw, alerts |
| `manage_predation action=assign_guardian herdId=<protected> guardianHerdId=<dog>` | `guardianHerdIds` absent | `protected.predation.guardianHerdIds:[dogId]` | `predationRisk` reduction |
| `manage_predation action=install controlId=electric_fence` | no control | `controls` gains `{id:'PRED-CTRL-<herd>-0',conditionPct:100,...}`; `cash -35,000` | `controlEfficacy` |
| `manage_predation action=hygiene` | bedding drifting down | `beddingConditionPct:95`, `pestCount` re-rolled, `lastHygieneDay`, bedding+clean care stamps; `cash -1,200` | `predationIntroductionMultiplier` |
| `manage_predation action=dispose method=render` | no disposal record | `disposalMethod:'render'`, one `dispose` care stamp; `cash -1,800` | carcass attractance, disease multiplier |
| Night predation kill | herd head n | `head n-1`, `valueCents` reduced, `predation.events += {kind:'kill',head:1,...}`, `death` movement, `losses` debit / `livestock` credit; at head 0 the walk stamp is removed | disposal clock, `predationLossCents`, alerts |
| Night mortality | head n | head loss, `tickMortalityDebt`, `death` movement, write-off; at head 0 walk stamp removed | sale gate deadstock, disposal |
| `manage_livestock action=sell` (last dog) | head 1, walk stamp | head 0, `valueCents 0`, sale movement, `losses` debit 40,000 for 0 proceeds; **walk stamp retained** | `assertPredationState` rejects the transient state |
| `send_to_processing` (dog) | head 1 | herd spliced out, scheduled processing item `productId:'guardian_dog'`, `amountCents>0`, receivable posted | `settleDueProcessing` pays cash later |
| `pledge_collateral collateralId=<dog herd>` | no pledge | **No mutation**; refusal because `resolveCollateralValueCents` finds no machine/structure/lot | - |
| Bite liability | any | **No persisted effect is reachable** | `GD-BITE-UNREACHABLE` |

## Statefulness check

- Walk, yard, assignment, events, movements, mortality debt and every cash posting are persisted on
  `HerdState`/`LedgerState`, not response-only.
- The bite-liability trigger is the one advertised consequence with no reachable persisted write;
  `postGuardianDogLiability` is a real writer but its only caller's guard cannot be satisfied
  (see findings).
- `yardSiting` is `readonly` on `HerdState` and is only rewritten whole by `repair_yard`,
  `water_yard` and the purchase contract - no caller-supplied label can set it.

## Evidence

Source-verified: `registry-livestock-sales.ts#buyLivestock` lines 2180-2262;
`species-husbandry.ts#performSpeciesChore` lines 462-530; `predation.ts#assignGuardian` lines
301-350; `predation.ts#advancePredationNight` lines 880-1050; `livestock-tick.ts` lines
1816-1826; `livestock-value.ts#removeHeadAndValue`; `registry-livestock.ts#sellLivestock`
lines 2872-3002. Committed-artifact: `animals.json` guardian row.
