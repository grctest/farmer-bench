# Verification — dairy cow (re-audit 2026-11-28)

## What was verified, and how

All material claims are **source-verified** by direct reads of current files. No `bun test`, `lat check`, full check chain or live model provider was run. No fixed-seed public-dispatcher probe was run (no operator authorization), so **no claim is `runtime-probed`**. Dated prior outputs are **committed-artifact** only.

## Coverage

| Stage | Document | Evidence class | Result |
|---|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | source-verified | pass with DC-04 |
| 2 Housing/siting | `stage-02-housing-siting.md` | source-verified | pass with DC-05 |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | source-verified | pass |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | source-verified | pass |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | source-verified | pass with DC-02 |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | source-verified | pass with DC-01 |
| 7 Daily chores | `stage-07-daily-chores.md` | source-verified | pass |
| 8 Products/grading | `stage-08-products-grading.md` | source-verified | pass with DC-02/DC-06 |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | source-verified | pass with DC-03 |
| 10 Manure/calf | `stage-10-manure.md` | source-verified | pass |
| 11 Death/disposal | `stage-11-death-disposal.md` | source-verified | pass |
| 12 Profit/repeatability | `stage-12-profit-invariants-repeatability.md` | source-verified | technical only |

## Symbol-presence checks (current source)

| Symbol named in prompt | Present? | Current location |
|---|---|---|
| `parseAnimalCatalog` / `ANIMAL_IDS` | yes / `dairy_cow` | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `createLivestockSystem` / `HERD_HOUSING_CAPS` / `HERD_CAPACITY_CAPS` | yes | `engine/livestock.ts`, `livestock-constants.ts:57`, `registry-livestock-sales.ts:1315` |
| `SPECIES_RATIONS.dairy_cow` / `evaluateRation` / `heatIntakeFactor` / `COLOSTRUM_WINDOW_DAYS` | yes | `livestock-ration.ts:89-93`/`:194`/`:800`, `livestock-nutrition.ts` |
| `SPECIES_GROWTH_CURVES.dairy_cow` / `selectionIndex` / `BREEDING_WINDOWS` | yes | `livestock-growth.ts:111/:121`, `livestock-genetics.ts:237`, `livestock-breeding.ts:37` |
| `woodLactationYieldLbPerDay` / `milkSccDiscountFactor` / `dairyDryOffDue` / `milkAndBlock` | yes | `calibrated-livestock.ts`, `dairy-operations.ts:568/:461`, `calibrated-livestock.ts:241` |
| `advanceHerdForTick` / `advanceHerdDetail` / `advanceHerdDisease` / `recordTreatment` / `withdrawalTicksRemaining` | yes | `livestock-tick.ts`, `livestock-detail-tick.ts`, `livestock-disease.ts:151`, `livestock-health.ts:35/:66` |
| `cullClassForHerd` / `processorDeliveryAcceptance` / `livestockSaleGate` / `herdWelfare` / `transportWelfare` | yes | `livestock-cohorts.ts:1383`, `livestock-processing.ts:738`, `livestock-sale-gate.ts:274`, `livestock-welfare.ts:88` |
| `CARE_TASK_SPECS` / `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | yes | `care.ts:54`, `observe.ts:2377`, `tick.ts:80`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104` |

## Source-derived arithmetic (no runtime claim)

- 283-d gestation + 305-d lactation + 60-d dry period; day-245 dry-off derived by `dairyDryOffDue`. `advanceHerdGestation` instead uses day 305 (DC-01).
- `milkSccDiscountFactor` bands 200/400/1000 vs settlement 100/350–500/750 (DC-02).
- Two authorities cannot both hold a 60-day dry period within a single 365-day year.

## Not established

- Dispatcher reachability/idempotency at runtime; fixed-seed 365-day profitability; NAV durability; harness-fault freedom.

## Scope compliance

Only `prompt_results/entity-readiness/animals/dairy-cow/` was written. Source, tests, config, `lat.md/`, golden artifacts and other audit folders were not modified.
