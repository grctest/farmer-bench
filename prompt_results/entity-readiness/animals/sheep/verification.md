# Verification — sheep flock (source-first re-audit, 2026-11-28)

## What was verified, and how

Every material claim is **source-verified** by direct reads of the cited current files. No `bun test`, `lat check` or check chain was run. No fixed-seed public-dispatcher probe was authorized → **no claim is `runtime-probed`**. Dated prior outputs are **committed-artifact** only.

## Coverage

| Stage | Document | Evidence class | Result |
|---|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | source-verified | pass |
| 2 Housing/siting | `stage-02-housing-siting.md` | source-verified | pass with SH-04 |
| 3 Ration/copper | `stage-03-ration-nutrition.md` | source-verified | pass with SH-01; SH-02 resolved |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | source-verified | pass with SH-05 |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | source-verified | pass |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | source-verified | pass with SH-03 |
| 7 Daily chores | `stage-07-daily-chores.md` | source-verified | pass with SH-06 |
| 8 Products/grading | `stage-08-products-grading.md` | source-verified | pass with SH-05/SH-07 |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | source-verified | pass with SH-07/SH-08 |
| 10 Manure | `stage-10-manure.md` | source-verified | pass |
| 11 Death/disposal | `stage-11-death-disposal.md` | source-verified | pass |
| 12 Profit/repeat | `stage-12-profit-invariants-repeatability.md` | source-verified | technical only |

## Symbol-presence checks (current source)

| Symbol named in prompt | Present? | Current location |
|---|---|---|
| `parseAnimalCatalog` | yes | `catalog/animals.ts:17` |
| `createLivestockSystem` | yes | `engine/livestock.ts` |
| `HERD_CAPACITY_CAPS` / `HERD_MIN_CAPACITY_CAPS` | yes | `registry-livestock-sales.ts:1316`/`:1332` |
| `HERD_HOUSING_CAPS` | yes | `livestock-constants.ts:50` (sheep 80 `:55`) |
| `SPECIES_RATIONS`/`evaluateRation`/`rationSwitchPenalty`/`heatIntakeFactor` | yes | `livestock-ration.ts:57`/`:194`/`:380`/`:783` |
| `advanceHerdForTick`/`advanceHerdDetail` | yes | `livestock-tick.ts`, `livestock-detail-tick.ts` |
| `BREEDING_WINDOWS`/`advanceHerdGestation` | yes | `livestock-breeding.ts:36`/`:233` |
| `selectionIndex`/`inbreedingCoefficient` | yes | `livestock-genetics.ts:237`/`:258` |
| `SPECIES_GROWTH_CURVES`/`weightAtAgeKg` | yes | `livestock-growth.ts:48`/`:153` |
| `cullClassForHerd` | yes | `livestock-cohorts.ts:1383` (sheep `:1468`) |
| `livestockSaleGate` | yes | `livestock-sale-gate.ts:274` |
| `processorDeliveryAcceptance` | yes | `livestock-processing.ts:738` |
| `recordTreatment`/`withdrawalTicksRemaining` | yes | `livestock-health.ts:35`/`:66` |
| `advanceHerdDisease`/`herdWelfare`/`callVetLivestock` | yes | `livestock-disease.ts`, `livestock-welfare.ts:88`, `registry-livestock-husbandry.ts` |
| `CARE_TASK_SPECS`/`ROUTINE_PROCEDURES`/`predationRisk` | yes | `care.ts:54`, `routine-husbandry.ts`, `predation.ts` |
| `buildObservation`/`runTick`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` | yes | `observe.ts:2377`, `tick.ts:80`, `ledger.ts`, `scoring.ts`, `invariants.ts:104` |
| `WOOL_KG_PER_HEAD`/`woolLastShearYearIndex` | yes | `animal-enterprises.ts:23`, `state/herd-state.ts:127` |
| `shearReliefActive` | yes | `livestock-husbandry.ts:1616` |
| `COPPER_*` constants (160/50/0.2/28/5000/750) | yes | `livestock-nutrition.ts:63-79` |
| Copper pre-feed observation alert (NEW) | yes | `observe-alerts.ts:1875-1895` |

## Source-derived arithmetic (no runtime claim)

- 147-day gestation < 365-day horizon → lambing lands in a later tick; accumulator persists across `yearIndex`.
- 28-day copper withdrawal = 112 ticks (`livestock-nutrition.ts:75`).
- Annual shear gate uses `yearIndex`, so a second same-year shear returns `ALREADY_SHEARED`.

## Not established

Dispatcher reachability/idempotency, fixed-seed 365-day profitability, or runtime NAV durability.

## Scope compliance

Only `prompt_results/entity-readiness/animals/sheep/` was written. Source, tests, config, `lat.md/`, goldens and other folders were not modified.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `parseAnimalCatalog`, `buyLivestock`, `SPECIES_RATIONS`, `evaluateRation`, `observe-alerts.ts` copper domain alert, `BREEDING_WINDOWS`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
