# Verification — sheep flock

## What was verified, and how

All material claims in this folder are **source-verified** by direct reads of the cited files. No `bun test`, no `lat check`, no full check chain and no live model provider were run. No fixed-seed public-dispatcher probe was run (no explicit operator authorization), so **no claim is labelled `runtime-probed`**.

## Coverage

| Section-3 stage | Document | Evidence class | Result |
|---|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | source-verified | pass |
| 2 Housing/siting | `stage-02-housing-siting.md` | source-verified | pass with SH-04 |
| 3 Ration/copper | `stage-03-ration-nutrition.md` | source-verified | pass with SH-01/SH-02 |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | source-verified | pass with SH-05 |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | source-verified | pass with SH-06 |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | source-verified | pass with SH-03 |
| 7 Daily chores | `stage-07-daily-chores.md` | source-verified | pass with SH-06 |
| 8 Products/grading | `stage-08-products-grading.md` | source-verified | pass with SH-05/SH-07 |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | source-verified | pass with SH-07/SH-08 |
| 10 Manure | `stage-10-manure.md` | source-verified | pass |
| 11 Death/disposal | `stage-11-death-disposal.md` | source-verified | pass with SH-08 |
| 12 Profit/repeatability | `stage-12-profit-invariants-repeatability.md` | source-verified | technical only |

## Symbol-presence checks (current source)

| Symbol named in prompt | Present? | Current location |
|---|---|---|
| `parseAnimalCatalog` | yes | `catalog/animals.ts:17` |
| `createLivestockSystem` | yes | `engine/livestock.ts` |
| `HERD_CAPACITY_CAPS` | yes | `tools/livestock/registry-livestock-sales.ts:1315` |
| `HERD_HOUSING_CAPS` | yes | `engine/livestock-constants.ts:50` |
| `SPECIES_RATIONS`/`evaluateRation`/`rationSwitchPenalty`/`heatIntakeFactor` | yes | `engine/livestock-ration.ts:57/:194/:380/:800` |
| `advanceHerdForTick`/`advanceHerdDetail` | yes | `engine/livestock-tick.ts`, `engine/livestock-detail-tick.ts` |
| `BREEDING_WINDOWS`/`advanceHerdGestation` | yes | `engine/livestock-breeding.ts:36/:233` |
| `selectionIndex`/`inbreedingCoefficient` | yes | `engine/livestock-genetics.ts:237/:258` |
| `SPECIES_GROWTH_CURVES`/`weightAtAgeKg` | yes | `engine/livestock-growth.ts:48/:153` |
| `cullClassForHerd` | yes | `engine/livestock-cohorts.ts:1383` |
| `livestockSaleGate` | yes | `engine/livestock-sale-gate.ts:274` |
| `processorDeliveryAcceptance` | yes | `engine/livestock-processing.ts:738` |
| `recordTreatment`/`withdrawalTicksRemaining` | yes | `engine/livestock-health.ts:35/:66` |
| `advanceHerdDisease`/`herdWelfare`/`callVetLivestock` | yes | `engine/livestock-disease.ts:151`, `engine/livestock-welfare.ts:88`, `tools/.../registry-livestock-husbandry.ts:924` |
| `CARE_TASK_SPECS`/`ROUTINE_PROCEDURES`/`predationRisk` | yes | `engine/care.ts:54`, `engine/routine-husbandry.ts`, `engine/predation.ts:364` |
| `buildObservation`/`runTick`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` | yes | `engine/observe.ts`, `engine/tick.ts:80`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts:104` |
| `WOOL_KG_PER_HEAD`/`woolLastShearYearIndex` | yes | `engine/animal-enterprises.ts:23`, `engine/state/herd-state.ts:127` |
| `shearReliefActive` | yes | `engine/livestock-husbandry.ts:1616` |
| `COPPER_MG_PER_KG*`/`COPPER_TOXIC*`/28-day vet constants | yes | `engine/livestock-nutrition.ts:63-79` |

## Source-derived arithmetic (no runtime claim)

- 147-day gestation < 365-day horizon → lambing can land in a later tick of the same year; accumulator persists across yearIndex.
- 28-day copper withdrawal = 112 ticks (`COPPER_TOXICITY_WITHDRAWAL_DAYS * 4`, `livestock-nutrition.ts:566`).
- Annual shear gate uses `yearIndex`, so a second shear in the same year returns `ALREADY_SHEARED`.

## Not established

- Dispatcher reachability/idempotency at runtime for any stage.
- Fixed-seed 365-day profitability, NAV durability at runtime, and harness-fault freedom.

## Scope compliance

Only this output folder was written. Source, tests, config, `lat.md/`, golden artifacts and other audit folders were not modified.
