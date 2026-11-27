# Verification — swine herd

## Method

Direct source reads only. No `bun test`, no `lat check`, no full check chain, no live model provider, and no fixed-seed dispatcher probe (not authorized). **No claim is labelled `runtime-probed`.**

## Coverage

All 12 section-3 stages have a document with an evidence matrix and the complete tool→handler→engine→Night→observation→ledger→invariants trace. See stage files and README index.

## Symbol presence (current source)

| Prompt symbol | Present | Location |
|---|---|---|
| `parseAnimalCatalog` / `ANIMAL_IDS` | yes | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `createLivestockSystem` / `HERD_HOUSING_CAPS` / `HERD_CAPACITY_CAPS` | yes | `engine/livestock.ts`, `engine/livestock-constants.ts:50`, `tools/.../registry-livestock-sales.ts:1315` |
| `SPECIES_RATIONS` / `evaluateRation` / `heatIntakeFactor` | yes | `engine/livestock-ration.ts:57/:194/:800` |
| `SPECIES_GROWTH_CURVES` / `COLOSTRUM_WINDOW_DAYS` / `BREEDING_WINDOWS` | yes | `engine/livestock-growth.ts:48`, `engine/livestock-nutrition.ts:28`, `engine/livestock-breeding.ts:36` |
| `advanceReproduction` (dead) / `advanceReproductionNight` (live) | yes / yes | `engine/livestock-growth.ts:402`, `engine/advanced-reproduction.ts:214` |
| `advanceHerdForTick` / `advanceHerdDetail` / `advanceHerdDisease` | yes | `engine/livestock-tick.ts`, `engine/livestock-detail-tick.ts`, `engine/livestock-disease.ts:151` |
| `recordTreatment` / `withdrawalTicksRemaining` / `feedHazardHealthFactor` | yes | `engine/livestock-health.ts:35/:66/:149` |
| `cullClassForHerd` / `processorDeliveryAcceptance` / `livestockSaleGate` / `herdWelfare` / `transportWelfare` | yes | `engine/livestock-cohorts.ts:1383`, `engine/livestock-processing.ts:738`, `engine/livestock-sale-gate.ts:274`, `engine/livestock-welfare.ts:88/:320` |
| `CARE_TASK_SPECS` / `predationRisk` | yes | `engine/care.ts:54`, `engine/predation.ts:364` |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | yes | stage 12 evidence matrix |
| `ASFs`/`PRRS`/30-day trace-back | **absent** | SW-01 |

## Source-derived arithmetic

- 114-day gestation and 160-day farrowing interval both fit a 365-day year.
- 120-day grow-out to 140 kg at 0.85 kg/day ceiling is consistent with `SPECIES_GROWTH_CURVES.swine`.
- 100-head cap and 8-sow cap are enforced before state mutation.

## Not established

- Dispatcher reachability/idempotency, fixed-seed profitability, runtime NAV durability, ASF capability (absent).

## Scope compliance

Only `prompt_results/entity-readiness/animals/swine/` was written; source, tests, config, `lat.md/`, and other audit folders were untouched.
