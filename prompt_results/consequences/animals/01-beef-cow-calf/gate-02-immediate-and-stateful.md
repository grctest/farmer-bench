# Gate 2 - Immediate and stateful

Verdict: **PASS.** The first material effect of every attempt audited changes persisted reserve,
condition, health, care-stamp, colostrum, disease, quarantine or liability state on the same tick.
No audited consequence is a notice-only no-op.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock`, `manage_livestock` (`feed`, `water`, `treat`, `colostrum`, `breed`, `assist_birth`, `parturition`, `shelter`, `microclimate`, `minerals`, `clean_incident`, `remediate_pen`), `husbandry_task`, `manage_water`, `graze_paddock`, `rotate_pasture`, `manage_predation`, `send_to_processing`, `sell_product`, `cull_livestock`, `process_livestock` [source-verified] |
| Registration/availability predicate | Livestock domain active while `state.livestock.length > 0` (`hasDomain` in `active-domains.ts`); beef herd bought from opening cash [source-verified] |
| Handler | `manageLivestock` -> `LIVESTOCK_ACTION_HANDLERS` (`feedLivestock`, `waterLivestock`, `sellLivestock`, `cleanIncidentLivestock`, `remediatePenLivestock`), then follow-ups (`colostrumFollowup`, `mineralsFollowup`, ...) and husbandry (`treatLivestock`, `breedLivestock`, `assistBirthLivestock`, `parturitionLivestock`) [source-verified] |
| Engine mutation | `src/farmbench/engine/livestock.ts#createLivestockSystem` -> `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` -> `src/farmbench/engine/livestock.ts#updateLivestock`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`; `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`/`#giveColostrum` [source-verified] |
| Scheduler/Night caller | The livestock system is in the canonical system set (`systems.ts#createStandardSystems`, `tick.ts#CANONICAL_SYSTEM_ORDER`); mortality/gestation/disease settle on the night phase inside `advanceHerdForTick` [source-verified] |
| Persisted state | First mutations per chain: `feedReserveKg`/`waterReserveL` (consume) and `feedReserveValueCents` (feed); `healthPct` (starved -2.5/tick); `conditionScore` (drift); `care.lastFed/lastWaterCheck/lastBedding` (tool stamps); `colostrum.newborns/reserveL` (birth); `disease` with `quarantined:true` (infection); `quarantineUntilDay` (bought-in quarantine); `treatments[]` (treatment); `tickMortalityDebt`, `tickConditionOffset`, `thermalFactor`, `predationLossCents`, `realizedLossCents` [source-verified] |
| Observation/alert | `CARE_OVERDUE`, `STOCK_WATER_FROZEN`, `WATER_AVAILABILITY_LOW`, `HERD_INFECTION`, `HERD_PREVALENCE`, `HERD_ATTRITION`, `DYSTOCIA`, `COLD_STRESS_DANGER`, `MINERAL_BALANCED`, `DISPOSAL_COMPOUND`, plus the herd observation records (`src/farmbench/engine/observe.ts#HerdObservation`) [source-verified] |
| Recovery action | Same-tick reversal is possible only by paying: feed/water/bedding/vet/treatment/disposal (see gate 7) [source-verified] |
| Buyer/disposal gate | `livestockSaleGate` reads the persisted state immediately afterward [source-verified] |
| Ledger/NAV settlement | `settleMortality` -> `updateLivestock` -> `removeHeadAndValue` -> `settleHerdBookValue` -> `livestockWriteOffEntries` posts `losses` debit / `livestock` credit; NAV reads the resulting `valueCents` [source-verified] |
| Evidence class | Source-verified; no runtime probe |

## Stateful first effects, chain by chain

| Chain | First persisted mutation | Downstream reader |
|---|---|---|
| Feed omission | `feedReserveKg` falls to 0 through `updateLivestock`; `feedSufficiency` < 1 | `dailyMortality` rate; `conditionDrift`; `herdHasTickReserves`; `reserveAlerts` |
| Water omission / freeze | `waterReserveL` falls; `waterQuality.frozenFraction` is rewritten from `waterFreezeFraction` each tick (`thermalReserveForHerd`) | `waterAvailabilityForHerd`; `herdSufficiency.waterSufficiency`; `dailyMortality`; `WATER_AVAILABILITY_LOW` |
| Starvation | `healthPct` -2.5 per tick while `starved`; `conditionScore` drifts down | `clinicalSick` (`health <= 30`), `cullClassForHerd`, `cullValueCents`, `settleMortality` |
| Neglect care stamp | `care.recentTasks` grows (bounded 20) and `lastFed/lastWaterCheck/lastBedding` ages | `careStatus` health penalty; `beddingStalenessPenaltyPerDay` |
| Dystocia | `head` loses the birth gain when `dystocia.calfLost`; dam `healthPct` -5/-10; `DYSTOCIA` notice | `colostrum` (0 L booked), `breeding` reopens, next `rebirth` window |
| Colostrum miss | `colostrum.newborns > 0`, `calvesFed` 0, window open | `colostrumMortalityInputs` -> `neonatalMortality` in `settleMortality`; `newbornShare*(1-cover)*0.02` |
| Disease | `disease` record (pathogen, severity 0.3, daysRemaining 14, `quarantined:true`, prevalence) | `livestockSaleGate` `QUARANTINE_BLOCK`; `diseasePenalties`; `clinicalSick`; `neighbourIntroductionMultiplier` |
| Treatment | `treatments[]` record with `startedTick`/`withdrawalTicks`; optional per-animal `withdrawalUntilDay` | `withdrawalTicksRemaining`; `saleGateForHerd`; `WITHDRAWAL_BLOCKED` |
| Fire/spill incident | `incident.severityPoints` persisted; each Night health/condition/feed debited | `clean_incident` paid recovery; `predationIntroductionMultiplier` |

## Invariant evidence

- `head` stays a non-negative safe integer: `settleMortality` only returns an integer `mortalityHeadLost` bounded by head, and `updateLivestock` re-checks the group shape before writing (`livestock.ts#updateLivestock` RangeError on invalid state).
- `healthPct` is clamped 0..100 in `adjustedHealthPct` and `updateLivestock`.
- `conditionScore` is clamped 1..5 in `herdSufficiency` and `conditionDrift`.
- `valueCents` is written only through `removeHeadAndValue`, which throws unless `valueRemoved + remaining == startingValue` (`livestock-value.ts`).
