# Verification — swine herd (re-audit 2026-11-28)

## What was verified, and how

All material claims are **source-verified** by direct reads of the current files. No `bun test`, `lat check`, full check chain or live model provider was run. No fixed-seed public-dispatcher probe was run (no operator authorization), so **no claim is `runtime-probed`**. Dated prior outputs are **committed-artifact** only.

## Coverage

| Stage | Document | Evidence class | Result |
|---|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | source-verified | pass with SW-02 |
| 2 Housing/siting | `stage-02-housing-siting.md` | source-verified | pass with SW-04 |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | source-verified | pass with SW-05 |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | source-verified | pass |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | source-verified | fail SW-01; SW-06 |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | source-verified | pass with SW-03/SW-05 |
| 7 Daily chores | `stage-07-daily-chores.md` | source-verified | pass with SW-07 |
| 8 Products/grading | `stage-08-products-grading.md` | source-verified | pass with SW-07 |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | source-verified | pass |
| 10 Manure | `stage-10-manure.md` | source-verified | pass |
| 11 Death/disposal | `stage-11-death-disposal.md` | source-verified | pass |
| 12 Profit/repeatability | `stage-12-profit-invariants-repeatability.md` | source-verified | technical only |

## Symbol-presence checks (current source)

| Symbol named in prompt | Present? | Current location / note |
|---|---|---|
| `parseAnimalCatalog` / `ANIMAL_IDS` | yes / `swine` present | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `createLivestockSystem` / `HERD_HOUSING_CAPS` / `HERD_CAPACITY_CAPS` | yes | `engine/livestock.ts`, `livestock-constants.ts:56`, `registry-livestock-sales.ts:1318` |
| `SPECIES_RATIONS.swine` / `evaluateRation` / `heatIntakeFactor` | yes | `livestock-ration.ts:84-87`/`:194`/`:800` |
| `SPECIES_GROWTH_CURVES.swine` / `COLOSTRUM_WINDOW_DAYS` / `BREEDING_WINDOWS` | yes | `livestock-growth.ts:75`, `livestock-nutrition.ts`, `livestock-breeding.ts:40` |
| `advanceReproduction` (growth) / `advanceReproductionNight` | yes / yes | `livestock-growth.ts:402` (**no live callers**), `advanced-reproduction.ts:214` (live) |
| `advanceHerdForTick` / `advanceHerdDetail` / `advanceHerdDisease` / `recordTreatment` / `withdrawalTicksRemaining` / `feedHazardHealthFactor` | yes | `livestock-tick.ts`, `livestock-detail-tick.ts`, `livestock-disease.ts:151`, `livestock-health.ts:35/:66/:…` |
| `cullClassForHerd` / `processorDeliveryAcceptance` / `livestockSaleGate` / `herdWelfare` / `transportWelfare` | yes | `livestock-cohorts.ts:1383`, `livestock-processing.ts:738`, `livestock-sale-gate.ts:274`, `livestock-welfare.ts:88` |
| `CARE_TASK_SPECS` / `predationRisk` | yes | `care.ts:54`, `predation.ts:364` |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | yes | `observe.ts:2377`, `tick.ts:80`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104` |

## Source-derived arithmetic (no runtime claim)

- 114-day gestation + 160-day farrowing interval both fit inside a 365-day horizon.
- 1.5 → 7 → 140 kg over 120 d at FCR 3.0; wean gate 0.35 × 7 = 2.45 kg.
- No ASF/PRRS pathogen id exists anywhere in `livestock-disease.ts` (SW-01).

## Not established

- Any dispatcher reachability/idempotency at runtime; fixed-seed 365-day profitability; NAV durability; harness-fault freedom.

## Scope compliance

Only `prompt_results/entity-readiness/animals/swine/` was written. Source, tests, config, `lat.md/`, golden artifacts and other audit folders were not modified.
