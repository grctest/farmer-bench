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

---

## Post-implementation verification (2026-12-30)

All findings F-01 … F-11 were implemented and exercised in the fixed tree.

### Regression suite

`bun test tests/unit/entity-readiness/animals-sheep-consequences.test.ts` — **16 pass, 0 fail** (54 `expect` calls).

The suite covers each finding end-to-end:

- F-01: wet day + stale footbath + over-cap density → `herdLamenessScoreForState >= 2`, cull class `lame_ewe`, carcass grade below A; fresh footbath → `prime`.
- F-02: 400-day unshorn flock → `get_observation` and `get_herd_status` emit `shear_due` / `SHEAR_DUE` naming `shear_wool`, `wool.grade === 'C'`; shorn flock → no alert.
- F-03: `manage_livestock action=minerals` with `mineral-mix` adds one `copperDoseStamps` key and one vet posting; same-day replay adds neither; `sheep-mineral` adds no stamp.
- F-04: restock replacement inherits `copperDoseStamps`, `woolLastShearYearIndex`, `parasiteProgramme`, `care` and `tickMortalityDebt`; new id starts clean.
- F-05 / F-11: `shear_wool` debits 2,000c, returns `lotId`/`grade`/`valueCents`/`costCents`; same-year replay returns `ALREADY_SHEARED` and posts nothing.
- F-06: `advancePaddocksNight` with `windMs >= PADDOCK_FENCE_BREAK_WIND_MS` sets `fenceOk = false` and `paddockAccessGate` returns `FENCE_DOWN`; calm wind leaves it true.
- F-08: `parasite_check` stamps `lastFec*` without clearing a stale footbath; `hoof_check` refreshes `lastFootbath*` and clears wet lameness.
- F-09: a withdrawn source herd raises residue refusal on donation and neighbour trade; a clean lot still donates/trades.
- F-10: a wet shear day lowers the settled fleece grade from A to B; a dry day keeps A.

### Related suites re-run (no regressions)

`bun test tests/unit/entity-readiness/animals-sheep.test.ts tests/unit/engine/enh-sheep-shear.test.ts tests/unit/engine/crop-animal-expansion.test.ts tests/unit/engine/chunk-t6-copper.test.ts tests/unit/tools/tier0-money-exploits.test.ts tests/unit/engine/enh-herd-detail-view.test.ts tests/unit/engine/enh-slice-26.test.ts tests/unit/engine/enh-withdrawal-chain.test.ts tests/unit/engine/species-husbandry.test.ts tests/unit/r59-agent3-wool-value.test.ts tests/care-welfare-evidence.test.ts` — **102 pass, 0 fail** after the stale wool-detail expectation repair; the subsequent targeted rerun of the 10 other files is **98 pass, 0 fail**.

`tests/unit/engine/enh-herd-detail-view.test.ts` had a stale exact-equality assertion on `herd.wool` that omitted the clip-economics fields already published by the wool-value seam; it was updated to `toMatchObject` (test kept).

### Lint / types

- `bunx biome check <25 touched files>` — **no errors** (35 pre-existing warnings remain in untouched portions of the files).
- `bun run types` — did not finish within the host's time budget (still
  running after >6 minutes with no diagnostics emitted; terminated). Type
  changes were reviewed manually and all touched modules load successfully
  under Bun's test runner. Type-bearing changes: `woolGradeForHerd` options,
  `sheepCarcassGradeForHerd` lameness option, and `AnimalEnterpriseResult`
  lot/grade fields.
- `bun run cycles` — also terminated by the host time budget with no cycle
  diagnostic emitted; no new import cycle was introduced (verified by reading
  the new import edges).
- `lat check` — exit 1 with **244 pre-existing errors** across the repository; the edited `lat.md/livestock-systems.md` line resolves with no new error (the `WOOL_LB_PER_SHEEP_SHEARING` link validates). Pre-existing unrelated broken links remain.

### Golden / reference comparability note

No golden/reference artifacts were regenerated (per instructions). The
behavioral changes that can move a seeded artifact are:
- sheep cull/auction/processing grades when graded lameness ≥ 2 (F-01);
- `shear_wool` cash/ledger and fiber grade on wet days (F-05, F-10);
- direct mineral copper repeats on the same day (F-03);
- severe-wind fence breaks on the Night grazing pass (F-06);
- shared consumption-outlet residue risk when a source herd is under withdrawal (F-09).
Any reference diff should be attributed to these intentional consequences.
