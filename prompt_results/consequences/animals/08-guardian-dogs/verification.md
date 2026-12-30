# Verification — guardian dogs

**Runtime re-probe: none.** No fixed-seed public-dispatcher call was authorised or executed. No tests, lint, typecheck, `lat check`, full check chain or live provider were run. All findings are **source-verified** against the 2026-12-29 tree; prior reports are historical leads only.

## Source anchors re-verified

| Area | File / symbol | Checked claim | Class |
|---|---|---|---|
| Catalog identity | `src/farmbench/catalog/data/animals/animals.json` (`guardian_dog`: housing `yard`, feed `cattle-grain`, `products: []`, 0-4, 40,000 ¢, 0.5 kg feed, 4 L water, 0.5 kg manure) | present and unchanged | source-verified |
| Schemas | `catalog/schemas.ts#ANIMAL_IDS` includes `guardian_dog`; `farmbench/catalog/animals.ts#parseAnimalCatalog` | accepted | source-verified |
| Caps | `engine/livestock-constants.ts#WORKING_DOG_CAP = 4`, `#HERD_HOUSING_CAPS.guardian_dog = 4`; buy-side `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP` (`registry-livestock-sales.ts:1775`) | one cap shared | source-verified |
| Buy path | `registry-livestock-sales.ts#buyLivestock` overrun → `WORKING_DOG_LIMIT_EXCEEDED` (`:2021`); working-animal siting written at `:2354-2359` | cap and siting created | source-verified |
| Carry / walk | `engine/species-husbandry.ts#SPECIES_CHORES` (`walk_guardian_dogs` 800/7d/+1, `repair_yard` 12,000/30d, `water_yard` 400/1d); `#performSpeciesChore` (`:281`); `#guardianWalkReduction` (`:605-648`); `#withoutGuardianWalkStamp` (`:655`) | walk stamp, freshness, yard fail-closed | source-verified |
| Species alerts | `species-husbandry.ts#speciesChoreAlerts` (`:669`) | due/missed/yard alerts | source-verified |
| Assignment | `engine/predation.ts#assignGuardian` (`:301`), `#assignedGuardianReduction` (`:272`), `#MAX_GUARDIAN_HERDS` (`:125`) | live/healthy/walked link | source-verified |
| Predation risk | `predation.ts#predationRisk` (`:376`), `#predationRiskView` (`:664`), `#predationProtectionEffect` (`:480`), `#predationRecoveryPath` (`:563`) | bounds and readouts | source-verified |
| Predation Night | `predation.ts#advancePredationNight` (`:895`), called by `engine/labor-system.ts#runNightDomainPasses` (~571) | kill/injury/death movement/walk clear/disposal gate | source-verified |
| Predation hygiene | `predation.ts#predationIntroductionMultiplier` (`:1069`), used at `livestock-tick.ts:1160` | disease introduction coupling | source-verified |
| Disposal | `predation.ts#chooseDisposalMethod` (`:750`), `#uncollectedCarcassCount` (`:188`), `care.ts#pairedDisposalClear` (`:724`) | paired clear, fee, duplication | source-verified |
| Mortality | `engine/livestock-tick.ts#advanceHerdForTick` (`:1841-1846` clears walk stamp on head 0); `livestock-tick-helpers.ts#settleMortality` (`:383`) | death clears stamp; starvation path | source-verified |
| Welfare / care | `engine/care.ts#careStatus` (`:399`), `#daysSinceFed` (`:315`), `#daysSinceWater` (`:320`), `#daysSinceVet` (`:355`); `engine/livestock-welfare.ts#herdWelfare` (`:93`) | care staleness and siting penalty | source-verified |
| Incidents / liability | `species-husbandry.ts#seedHerdIncidentsFromEvents` (`:1270`), `#advanceHerdIncidentsNight` (`:1357`); `engine/wellbeing-system.ts#guardianDogDisposition` (`:204`), `#guardianDogBiteProbability` (`:222`), `#guardianDogLiabilityCents` (`:243`), `#postGuardianDogLiability` (`:259`), `#ownerStatusPayload` (`:381`) | fire/spill damage; unreachable handling liability | source-verified |
| Sale refusal | `engine/livestock-sale-gate.ts#workingAnimalNotSaleable` (`:481`), `#livestockSaleGate` (`:494`), `WORKING_ANIMAL_NOT_SALEABLE` branch (`:542`) | dog sale refused | source-verified |
| Sale bypasses | `tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup` (`:402`), `#depopulateFollowup` (`:556`); `engine/livestock-reportable.ts#depopulationPlan` (`:403`); `tools/registry/animal-care.ts#rehome_livestock` (`:1782`) | no species/sale gate | source-verified |
| Valuation | `engine/zone-observability.ts#livestockNavValueCents` (`:397`); `engine/scoring.ts#computeNav` (`:1141`), `#forcedLiquidationNav` (`:1358`), `#scoreFarmRun` (`:1408`) | book/health/condition valuation and 0.85 liquidation haircut | source-verified |
| Observation | `engine/observe-views.ts#buildObservationTail` (`:7459`, fans `speciesChoreAlerts` `:7617`, `predationAlerts` `:7629`; herd `predationRiskBand` `:6550`); `tools/registry/foundation.ts#herdStatus` (`:723`) | engine vs event-count band | source-verified |
| Run config | `engine/run-config.ts#resolveRunConfig` (`:248-330`) pins `rulesetId: 'realism_v1'` and `livestock.detail: 'individual'`; `runner/run-provenance.ts` defaults observability `full`, difficulty `standard`, perturbation `baseline`; `runner/stance.ts#DEFAULT_STANCE = 'none'` | identity table | source-verified |

## Instrumented-but-not-executed observations

- No fixed-seed dispatcher call was made; no seed 1/2/3 or 365/730-day run exists in this audit.
- The committed test `tests/unit/entity-readiness/animals-guardian-dog.test.ts` (read as a lead, **not run**) expects a freshly bought confined dog to have `guardianWalkReduction > 0`. Current source requires a water-care stamp (`care.lastWaterCheck*` ≤ 2 days) that `buyLivestock` does not write, so the expectation and the source disagree (captured as H2). Treat the test file as a lead, not as current proof.

## Replay / year-boundary assertions (source-derived)

- `clock.ts#advancePhase` resets `day` to 1 and increments `yearIndex` only; there is no livestock reset writer at the year boundary.
- All freshness comparisons (`guardianWalkReduction`, water-care age) and all death/dispose pairing (`pairedDisposalClear`, `deadStockDisposalGate`) use absolute ordinals `yearIndex*365+day`, so they do not wrap.
- `HerdState` persisted fields (health, care stamps, `yardSiting`, `predation.events`, `guardianHerdIds`, `movements`, `valueCents`) and `state.ledger` are plain serialised state; a snapshot/replay round-trip preserves them.
- Replacement is not free: `withoutGuardianWalkStamp` clears the walk stamp when `head` reaches 0 on both the predation kill path and the daily mortality path; a restock writes no walk stamp.
- `guardian_dog` has no catalog product; no product lot can be minted or rehydrated for it.

## Non-re-probed statement

Runtime behaviour (predation draw distribution, NAV figures, exact multi-year trajectories) was **not** re-probed and is not claimed. The report's verdicts and findings are evidence-class **source-verified**; the only runtime-adjacent statement is the source/test expectation disagreement above, which is also derived statically.
