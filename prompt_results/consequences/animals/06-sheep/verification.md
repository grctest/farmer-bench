# Verification

Static re-verification 2026-12-29 against current `src/` and `lat.md/`. **No
runtime probe, test, lint, typecheck, `lat check`, full check chain, or live
provider was executed.** Every check below is a source-derived reading.

## Evidence classes

- `source-verified` — read directly in the cited current symbol.
- `committed-artifact` — published constant / catalog row / schema in the tree.
- `runtime-probed` — **none** (no dispatcher runs were authorized).
- `historical` — prior `prompt_results/` text, re-checked against source.

## Required source anchors (re-resolved)

| Anchor | Present | Live caller / consumer | Class |
|---|---|---|---|
| `catalog/data/animals/animals.json` (`sheep`, `sheep-mineral`, `lamb`/`wool`/`manure`, `8-80`) | yes | `catalog/animals.ts#loadAnimalCatalog` | committed-artifact |
| `catalog/schemas.ts#ANIMAL_IDS` | yes | buy_livestock enum | source-verified |
| `state/herd-state.ts#HerdState`, `#SpeciesDetailState` | yes | engine | source-verified |
| `livestock-constants.ts#HERD_HOUSING_CAPS` (sheep 80), `#WORKING_DOG_CAP` | yes | buy / overstock / welfare | source-verified |
| `livestock-tick.ts#advanceHerdForTick` | yes | livestock tick | source-verified |
| `livestock-tick-helpers.ts#settleMortality` | yes | `advanceHerdForTick` | source-verified |
| `calibrated-livestock.ts#survivorsAfterDays` | yes | advisory only (not mortality) | source-verified |
| `care.ts#careStatus`, `#herdIsNeglected`, `#daysSinceShear`, `#recordCareTask` | yes | observation + chores | source-verified |
| `grazing.ts#grazePaddock`, `#restPaddockGrowth`, `#checkRotation`, `#PARASITE_GAIN_PER_GRAZE_DAY`, `#PARASITE_DECAY_PER_REST_DAY`, `#OVERGRAZE_CEILING_FACTOR`, `#RESIDUAL_MIN_CM`, `#RUMINANT_COLD_UPLIFT`, `#DROUGHT_FORAGE_FACTOR` | yes | housing tool + Night | source-verified |
| `species-husbandry.ts#SPECIES_CHORES` (`hoof_check`, `parasite_check`), `#performSpeciesChore`, `#speciesChoreAlerts`, `#advanceSpeciesChoresNight` | yes | tool + observation + Night | source-verified |
| `livestock-husbandry.ts#lamenessScoreForHerd`, `#ammoniaPpmForHerd`, `#applyPenRemediation`, `#fleeceConditionGrade`, `#applyWoolClip` | yes | tick/observe/shear (lameness **not** in cull class — F-01) | source-verified |
| `livestock-nutrition.ts#COPPER_DISEASE_ID`, `#COPPER_OUTCOME_TAG`, `#COPPER_MG_PER_KG_CATTLE_MINERAL`, `#COPPER_TOXIC_MG_PER_HEAD`, `#COPPER_POISONING_MORTALITY_SHARE`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS`, `#COPPER_DOSING_PER_HEAD_CAP`, `#applyMineralTick`, `#supplementMinerals`, `#deriveMineralDeficiencies`, `#MAX_COPPER_DOSE_STAMPS` | yes | minerals followup + tick | source-verified |
| `tools/registry/w3-read-tools.ts#assess_copper_risk` | yes | pre-dose dry-run read | source-verified |
| `livestock-disease.ts#pathogensForHerd`, `#advanceHerdDisease`, `#herdQuarantined`, `#vaccinateHerd`, `#VACCINATION_MIN_INTERVAL_DAYS` | yes | tick + tools | source-verified |
| `tools/livestock/registry-livestock-followups.ts` | yes | `manage_livestock` followups | source-verified |
| `predation.ts#predationRisk`, `#predationRiskView`, `#assignGuardian`, `#assignedGuardianReduction`, `#advancePredationNight`, `#uncollectedCarcassCount`, `#PREDATOR_CONTROLS`, `#MAX_GUARDIAN_HERDS` | yes | tick + tool + observation | source-verified |
| `tools/registry/predation.ts#manage_predation` | yes | public tool | source-verified |
| `animal-enterprises.ts#shearWool`, `#woolGradeForHerd`, `#WOOL_KG_PER_HEAD`, `#WOOL_CENTS_PER_LB` | yes (note `WOOL_KG_PER_HEAD` zero callers — F-07) | `shear_wool` | source-verified |
| `market-sale-paths.ts#gradeMultiplier`, `#GRADE_MULTIPLIERS`, `#settledLotPriceCents` | yes | sale paths | source-verified |
| `livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` | yes | all sale outlets | source-verified |
| `livestock-processing.ts#processorDeliveryAcceptance`, `#cullSettlementCents`, `#sheepCarcassGrade`, `#sheepCarcassGradeForHerd`, `#auctionSale` | yes | processing / auction | source-verified |
| `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` | yes | settlement | source-verified |

## Constant audit (committed-artifact)

| Constant | Value | Read by |
|---|---:|---|
| `HERD_HOUSING_CAPS.sheep` | 80 | buy / overstock |
| `PADDOCK_REST_DAYS_REQUIRED` | 21 | `checkRotation`/`rotationGate` |
| `RESIDUAL_MIN_CM` | 8 | `grazePaddock` overgraze |
| `PARASITE_GAIN_PER_GRAZE_DAY` | 0.05 | `grazePaddock` |
| `PARASITE_DECAY_PER_REST_DAY` | 0.95 | `restPaddockGrowth` |
| `OVERGRAZE_CEILING_FACTOR` | 0.9 | `grazePaddock` |
| `RUMINANT_COLD_UPLIFT` | 0.12 | winter ration |
| `DROUGHT_FORAGE_FACTOR` | 0.1 | drought |
| `WOOL_CENTS_PER_LB` | 113 | `woolGradeForHerd` / sale |
| `WOOL_LB_PER_SHEEP_SHEARING` | 8 | `shearingYield` |
| `WOOL_KG_PER_HEAD` | 3.5 | **no consumer** (F-07) |
| `SHEAR_RELIEF_DAYS` | 120 | `fleeceConditionGrade` |
| `COPPER_TOXICITY_WITHDRAWAL_DAYS` | 28 | `applyCopperPoisoning` → treatments |
| `COPPER_DOSING_PER_HEAD_CAP` | 100 | `ATTRIBUTION_CAP_HEAD` |
| `MAX_COPPER_DOSE_STAMPS` | 16 | dose stamps slice |
| `COPPER_MG_PER_KG_CATTLE_MINERAL` | 160 | copper assessment |
| `COPPER_TOXIC_MG_PER_HEAD` | 50 | copper assessment |
| `COPPER_POISONING_MORTALITY_SHARE` | 0.2 | copper poison kill |
| `PARASITE_CONSEQUENCE_MORTALITY_SHARE` | 0.0001 | tick mortality |
| `LAMENESS_CULL_SCORE` / `LAMENESS_HEALTH_PENALTY` | 2 / 0.25 | `lamenessScoreForHerd` / `herdDiscipline` |
| `FOOTBATH_INTERVAL_DAYS` | 21 | `programmePenalties` |
| `HERD_INCIDENT_CLEANUP_CENTS_PER_POINT` | 450 | `clean_incident` |
| `DISPOSAL_METHODS` | render 1,800 / compost 400 / bury 600 | `chooseDisposalMethod` |
| `PREDATOR_CONTROLS` | electric_fence 35,000 (0.65); night_penning 8,000 (0.45); lighting 18,000 (0.25); trap 10,000 (0.7, permit) | `installPredatorControl` |
| `MAX_PREDATION_EVENTS` / `MAX_GUARDIAN_HERDS` | 24 / 4 | predation |
| `SPECIES_CHORES.hoof_check` / `.parasite_check` | 1,600 c / 60 d / +2; 1,800 c / 45 d / +3 | `performSpeciesChore` |
| `CARE_TASK_SPECS.shear.costCents` | 2,000 | `husbandry_task` (not `shear_wool` — F-05) |

## Replay and idempotency assertions (source-derived)

- `performSpeciesChore`: same chore, same `yearIndex/day/phase` →
  `PRECONDITION_FAILED`, no second health/cost.
- `recordCareTask`: same tick → no mutation; same day → stamp only, no health.
- `applyWoolClip`: same-year or existing `WOOL-<year>-<herdId>` → `ALREADY_SHEARED`.
- `applyCopperPoisoning` / feed copper: `copperDoseStampKey` dedupes a repeat
  stamp on the same `(lot, year, day)` via the feed path
  (`mineralsFollowup` currently has no stamp — F-03).
- `chooseDisposalMethod`: free when no pending carcasses; pays once per pending
  death + records one `dispose` task.
- `livestockSaleGate`: returns before any head/cash move on any block code.
- Residue fine: `postOnceKeyedLedgerEntry` + `residueFinePosted[fineKey]`.
- Processor pickup miss: write-off once under `PROCESSING-MISSED-PICKUP:${item.id}`.

## Year-boundary assertions (source-derived)

`advancePhase` rolls `yearIndex + 1, day 1`; no code resets sheep flock state.
The only year-scoped clear found on the livestock tick is
`resetColostrumForYear` (`colostrum`). Persisted across day 365: `healthPct`,
`care.*`, `minerals`, `copperDoseStamps`, `treatments` (absolute ticks),
`quarantineUntilDay` (absolute ordinal), `disease`, `parasiteProgramme`,
`woolLastShearYearIndex`, `predation`, `incidents`, `mortalityDebt`, paddock
`parasiteLoad`/`restDays`/`residualCm`, inventory `WOOL-*` lots.

Laundering via restock: `migrateHerdHealthStamps` carries disease/quarantine/
withdrawal/evasion/vector only — **not** copper stamps/shear/parasite/care/
mortality/predation (F-04).

## Explicit non-re-probed statement

No dispatcher calls, JSON snapshots, fixed-seed runs, or empirical NAV values
were produced in this pass. All "expected" statements in the gate documents and
`findings-and-fixes.md` are **source-derived** assertions to be confirmed by a
future authorized probe.

## Prior audit re-check

- Prior `consequences/animals/06-sheep` (2026-12-28): F-01 … F-09 all still
  open; re-verified above.
- Prior `entity-readiness/animals/sheep` F-01 (`callVetLivestock` unexported):
  **resolved** — exported in `engine/livestock/call-vet.ts`, wired to
  `manage_livestock action=call_vet`.
- Prior `agent-readiness-v6/small-ruminant-sheep-lamb-farmer`: no findings.
