# Verification - sheep

Prompt `06-sheep` | Seed `1` (repeats `2`/`3` specified, not executed) | Ruleset
`standard` per prompt default; source note `resolveRunConfig` resolves `realism_v1` |
Observability `full` | Detail `herd` per prompt default; source note
`resolveLivestockDetail` defaults to `individual` | Perturbation `baseline` |
Difficulty `standard` | Stance `pragmatist` | Horizon 365; 730 for multi-year flock
memory.

## Evidence classes used

- **source-verified**: `src/farmbench/**` read in this session.
- **committed-artifact**: `lat.md/**`, root `README.md`, `CHANGELOG.md` and catalog JSON.
- **runtime-probed**: **none** - no probe was authorized or executed.
- **historical**: the prior `prompt_results/consequences/animals/06-sheep/` audit, used
  only as leads and re-checked against source.

## Design library read

Fully read in this session: `lat.md/lat.md`, `livestock.md`, `livestock-systems.md`,
`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `simulation.md`, `architecture.md`,
`persistence.md`, `nutrient-herd-detail.md`, `invariants.md`, `error-model.md`,
`agent-memory.md`, `catalog.md`; root `README.md` and `CHANGELOG.md`.

Batched reads (harness-truncated on the long files, with the sheep-relevant sections
reviewed): `community-welfare.md`, `finance-night.md`, `scoring.md`, `scheduler.md`,
`compliance-trade.md`, `marketing-channels.md`, `enterprise-economics.md`,
`environmental-systems.md`, `design-decisions.md`, `tool-domains.md`, `state-seams.md`.
The remaining top-level docs are index-level context for this audit; no sheep consequence
in this report rests on a claim taken only from them.

## Source-derived checks (exact anchors)

Catalog and identity:

- `src/farmbench/catalog/data/animals/animals.json` - `sheep` row: units 8-80, housing
  `pasture`, feeds include `sheep-mineral`, products `lamb`/`wool`/`manure`, purchase
  25,000 c/head (**committed-artifact**).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` (sheep
  80) and `#HERD_MIN_CAPACITY_CAPS` (sheep 8); `#buyLivestock` capacity gate;
  `#allocateHerdId` from the persisted `herdIdHighWater`.

Grazing and parasites:

- `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` 21, `#RESIDUAL_MIN_CM` 8,
  `#OVERGRAZE_CEILING_FACTOR` 0.9, `#PARASITE_GAIN_PER_GRAZE_DAY` 0.05,
  `#PARASITE_DECAY_PER_REST_DAY` 0.95, `#PARASITE_LOAD_FLOOR` 0.01,
  `#RUMINANT_COLD_UPLIFT` 0.12, `#DROUGHT_FORAGE_FACTOR` 0.1.
- `#grazePaddock` (forage/residual/restDays/parasite mutation), `#restPaddockGrowth`,
  `#advancePaddocksNight`, `#rotationGate`/`#checkRotation`.
- `src/farmbench/engine/livestock.ts#updateLivestock` calls `advancePaddocksNight` on Night
  (line 451).
- `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd` (line 989) consumed
  by `src/farmbench/engine/livestock-tick.ts` (line 874) for intake, health (line 947),
  `HERD_ATTRITION` (line 950), `PADDOCK_PARASITE_LOAD` (line 965) and mortality (line 978).

Copper:

- `src/farmbench/engine/livestock-nutrition.ts#COPPER_DISEASE_ID`, `#COPPER_OUTCOME_TAG`,
  `#COPPER_MG_PER_KG_CATTLE_MINERAL`, `#COPPER_TOXIC_MG_PER_HEAD` 50,
  `#COPPER_POISONING_MORTALITY_SHARE` 0.2, `#COPPER_TOXICITY_WITHDRAWAL_DAYS` 28,
  `#COPPER_DOSING_PER_HEAD_CAP` 100, `#MAX_COPPER_DOSE_STAMPS` 16,
  `#assessCopperPoisoning` (line 558), `#applyCopperPoisoning` (line 781),
  `#applyNightlyCopperDose` (line 926, called from `livestock-tick.ts` line 1949),
  `#applyMineralTick` (line 163), `#supplementMinerals` (line 238).
- `src/farmbench/tools/registry/w3-read-tools.ts` `assess_copper_risk` (order 2.02) and
  `assess_mineral_status` (order 2.01) are read-only and mutatesState false.

Foot/lameness and chores:

- `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (hoof 1,600 c/60 d/+2,
  parasite 1,800 c/45 d/+3), `#performSpeciesChore` (line 275; claim guard 296-303),
  `#speciesChoreAlerts` (line 666), `#advanceSpeciesChoresNight` (line 937).
- `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd` (line 2106),
  `#herdDiscipline` lameness call (line 542), `#FOOTBATH_INTERVAL_DAYS` 21.
- `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (line 1511, sheep branch
  1679) and all callers listed in finding F6.

Wool:

- `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD` 3.5 (no caller),
  `#WOOL_CENTS_PER_LB` 113, `#KG_PER_LB`, `#woolGradeForHerd` (line 43),
  `#shearWool` (line 268).
- `src/farmbench/engine/livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING` 8,
  `#daysSinceShearFor` (line 1932), `#fleeceConditionGrade` (line 1947; moisture leg
  1965-1970; never-shorn B at 1957-1959), `#applyWoolClip` (line 2007).
- `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS` (line 729),
  `#gradeMultiplier` (line 744), `#settledLotPriceCents` (line 476).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (worst lot grade at line 653; withdrawal block at 783).

Sale and processing:

- `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` (line 74),
  `#livestockSaleEnablingTool` (line 124), `#livestockSaleGate` (line 471).
- `src/farmbench/engine/livestock-processing.ts#sheepCarcassGrade` (line 402),
  `#sheepCarcassGradeForHerd` (line 427), `#processorDeliveryAcceptance` (line 966),
  `#cullSettlementCents` (line 590), `#auctionSale` (line 678).
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (line 1730; individual
  withdrawal block 1881).

Predation, disposal and welfare:

- `src/farmbench/engine/predation.ts#PREDATOR_PROFILES`, `#PREDATOR_CONTROLS`,
  `#MAX_GUARDIAN_HERDS` = `WORKING_DOG_CAP` 4, `#assignGuardian` (line 301),
  `#assignedGuardianReduction` (line 272), `#predationRisk` (line 373),
  `#advancePredationNight` (line 880), `#predationRiskView` (line 661),
  `#predationRecoveryPath` (line 560), `#uncollectedCarcassCount` (line 188).
- `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid` (line 33; poultry-only
  raid at line 46, ranging at 64).
- `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (line 1658;
  no `enableDisposalCompounding` read), `#disposalCompoundCharge` (line 1631),
  `#DISPOSAL_COMPOUND_CAP_CENTS` 30,000, `#staleDisposalClock` (line 1548).
- `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` and
  `src/farmbench/engine/finance-system.ts` line 176 (unconditional call).
- `src/farmbench/engine/livestock-husbandry.ts#ammoniaPpmForHerd` (line 1904),
  `#fleeceConditionGrade`, `#applyPenRemediation` (line 2140, 3,500 c fee constant).
- `src/farmbench/engine/care.ts#careStatus` (line 399), `#penCleaningDueDays` (line 345,
  no species guard), `#daysSinceShear` (line 386).

Settlement and NAV:

- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`,
  `#accountBalanceCents`.
- `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries` (line 369).
- `src/farmbench/engine/scoring.ts#computeNav` (line 1032), `#collectRawSums` (line 766:
  inventory = lot values + feed reserve; livestock = herd values), `#forcedLiquidationNav`.
- `src/farmbench/engine/food-safety.ts#RESIDUE_TESTED_PRODUCTS` (line 17, wool absent),
  `#herdWithdrawalActive` (line 59), `#matchingWithdrawalActive` (line 97),
  `#lotWithdrawalProbe` (line 188), `#lotConsumptionBlock` (line 892),
  `#sharedOutletLotBlock` (line 980).

## Authorized probe evidence

None. No operator authorization was given, so no fixed-seed dispatcher probe was run and
there are no probe calls or hashes to record. The optional probe clause of the prompt is
therefore unused.

## Replay and year-boundary assertions (source-derived)

1. No livestock pass clears health, care ages, `copperDoseStamps`, `copperAttributionCapped`,
   treatments/withdrawal, `quarantineUntilDay`, paddock `parasiteLoad`, `woolLastShearYearIndex`,
   lot grade or `mortalityDebt` at day 365; the clock rollover only advances the date
   (`src/farmbench/engine/clock.ts#advancePhase`).
2. Wool lot ids are year-scoped, so a year-2 clip cannot overwrite a year-1 lot; but the
   year-scoped guard is exactly why a second clip one day later is allowed (F1).
3. Disposal compounding is keyed `DISP-<herd>-<movement>@<clockOrdinal>`, so a Night
   re-run is idempotent while the next Night compounds again.
4. Evasion fines are once-keyed by movement (`livestockEvasionFineOnceKey`) and residue
   fines by `residueFineOnceKey` plus a persisted marker; a replay cannot double-post.
5. Sheep purchase merges into the first same-species herd row, so the usual restock
   keeps copper history; a `replacesHerdId` swap does not carry it (F11).
6. `applyWoolClip` is guarded by shear year and lot id, so a same-year replay cannot mint
   a second lot; a cross-year replay can (F1).

## Explicit non-reprobed statement

No tests, lint, typecheck, `lat check`, full check chain, provider call or dispatcher probe
was run in this audit. Every consequence in the gate documents is derived from current
source and catalog truth. Seeded outcomes (death counts, parasite levels, predation
kills, grades, prices) are asserted as mechanisms with their clamps, not as observed run
values. Gate 10 (second season) is `NOT VERIFIED` for that reason.
