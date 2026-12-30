# Gate 2 — Immediate and stateful

**Verdict: Met** (source-verified; no runtime probe).

Every reachable trigger writes a persisted `HerdState` field, a care stamp, a predation structure, a movement or a ledger/notice entry before any read path sees it. The one unreachable trigger (bite handling) would settle via `postGuardianDogLiability` but cannot be initiated (see gate 1 / H1).

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | `buy_livestock`, `perform_species_chore`, `manage_predation`, `manage_livestock` (`feed|water|treat|report_disease|depopulate|clean_incident`), `open_incident`, `cull_livestock`, `rehome_livestock`, `euthanize_livestock`, `process_livestock`. |
| Registration / availability predicate | As gate 1: `M/A/E` phase for mutations; `available: state.livestock.length > 0` on `manage_livestock` and the animal-care disposal tools. |
| Handler | `buyLivestock`, `performSpeciesChore`, `assignGuardian`, `installPredatorControl`, `chooseDisposalMethod`, `checkBarnHygiene`, `advancePredationNight`, `seedHerdIncidentsFromEvents`, `advanceHerdIncidentsNight`, `reportDiseaseFollowup`, `depopulateFollowup`, `rehomeLivestock`, `cullLivestock`. |
| Engine mutation | Each handler returns a new immutable `FarmState`; first write is the persisted herd/ledger/notice mutation itself, not a projection. |
| Scheduler / Night caller | `runNightDomainPasses` (`labor-system.ts`) invokes `advancePredationNight`, `advanceSpeciesChoresNight`, `advanceHerdIncidentsNight`; `advanceHerdForTick` applies `settleMortality` and daily care health effects. |
| Persisted state | `HerdState.{head,valueCents,healthPct,conditionScore,feedReserveKg,waterReserveL,yardSiting,workingAnimal,care,speciesDetail,predation,movements,incident}`, `state.ledger`, `state.notices`. |
| Observation / alert | Derived from the persisted fields on the next read: `careStatus`, `herdWelfare`, `speciesChoreAlerts`, `predationAlerts`, `predationRiskView`, `get_observation` herd slice. |
| Recovery action | `perform_species_chore` (`walk_guardian_dogs`, `water_yard`, `repair_yard`), `manage_livestock` (`feed`, `water`, `treat`, `clean_incident`), `manage_predation` (`install`, `hygiene`, `dispose`), `buy_livestock`. |
| Buyer / disposal gate | `cull_livestock` / `process_livestock` route through `livestockSaleGate` and/or product-species checks; `manage_predation action=dispose`; `rehome_livestock` has no gate. |
| Ledger / NAV settlement | Immediate balanced postings on each handler (`postLedgerEntry`); persisted `state.ledger` and `state.finance.cashCents`; NAV is derived (not stored) by `computeNav`. |
| Exact source symbol | `buyLivestock` (`registry-livestock-sales.ts:1980-2400`), `performSpeciesChore` (`species-husbandry.ts:281`), `assignGuardian` (`predation.ts:301`), `advancePredationNight` (`predation.ts:895`), `advanceHerdForTick` (`livestock-tick.ts`), `advanceHerdIncidentsNight` (`species-husbandry.ts:1357`). |
| Evidence class | source-verified |

## First persisted mutation per trigger

| Trigger | First persisted change | Before → after (source) | Evidence |
|---|---|---|---|
| `buy_livestock species=guardian_dog head=1 housing=confined` | New `HerdState`: `workingAnimal: true`, `yardSiting:{secured:true,sheltered:true,water:true}`, `valueCents` 40,000, starter `feedReserveKg` 1.5, `waterReserveL` 12; ledger `livestock`/`inventory` debit, `cash` credit | No dog herd → dog herd row + 3 ledger lines | source-verified |
| `buy_livestock ... housing=range` (no `housingId`) | `yardSiting:{secured:false,sheltered:false,water:true}` | Writes a fail-closed siting at creation | source-verified |
| `perform_species_chore walk_guardian_dogs` | `speciesDetail.lastGuardianWalk*` and, if `predation` exists, `predation.guardianWalkYearIndex/Day`; `healthPct` +1 (capped 100); ledger `labor`/`cash` 800 | Walk age resets to 0; health rises by at most 1 | source-verified |
| `perform_species_chore water_yard` | `waterReserveL += 40`, `yardSiting.water = true`, `care.lastWaterCheck*` stamped; ledger `labor`/`cash` 400 | Water freshness resets to 0 days | source-verified |
| `perform_species_chore repair_yard` | `yardSiting.secured=true, sheltered=true` (water preserved); ledger `labor`/`cash` 12,000 | Yard siting state changes even without a housing move | source-verified |
| `manage_predation action=register herdId=<protected>` | `predation {events:[],controls:[],beddingConditionPct:90,pestCount:4}` | Herd becomes eligible for risk/assignment | source-verified; `predation.ts:237` |
| `manage_predation action=assign_guardian` | `predation.guardianHerdIds = [...current, dogId]` | Link persisted; `assignedGuardianReduction` now evaluates the dog | source-verified; `predation.ts:301-352` |
| `manage_predation action=install controlId=electric_fence` | New `controls` record + ledger `repairs`/`cash` 35,000 | Risk reduction term appears | source-verified; `predation.ts:699` |
| `advancePredationNight` kill | `head -= 1`, `valueCents` reduced, `events` append, `movements` append `death`, ledger `losses`/`livestock`; if `head=0` walk stamp removed | Immediate loss in state and ledger | source-verified; `predation.ts:895-1030` |
| `advancePredationNight` injury | `healthPct -= 5` (floor 0), `events` append `injury` | Immediate health loss | source-verified |
| `advanceHerdForTick` neglect | `healthPct` declines from `herdSufficiency`/mortality; at `head=0` walk stamp removed | Care debt becomes health loss | source-verified; `livestock-tick.ts:1844` |
| `open_incident kind=barn_fire` (Night) | `incident {kind:'fire',severityPoints:40,history:[40]}`, then health/condition/feed debits by `consumeHerdIncidentTick`; if freshly walked, one liability ledger pair | Persisted incident + bounded damage | source-verified; `species-husbandry.ts:1270,1357` |
| Dispose carcass | `care.recentTasks` append `dispose`; ledger `veterinary`/`cash` 400-1,800 | Disposal clock clears one death | source-verified; `predation.ts:750` |
| Rehome dog | `head` reduced, book value written off, movement `transfer`; ledger `professional_fees`/`cash` caller fee; reputation/neighbour standing gain | Dog removed outside sale gate | source-verified; `animal-care.ts:1782` |
| Depopulate dog after disease report | Herd removed, `losses`/`livestock` write-off, `cash`/`gov_payments` +50% indemnity, `DEPOPULATION_ORDER` notice | Cash mint from a no-sale species | source-verified (bypass) |

## Notes

- No helper or schema-only field was treated as an implemented consequence: every row above has a live public handler and a persisted write.
- `predationRiskView` and `predationAlerts` alone do not change state; they are observation only and were not counted as triggers.
