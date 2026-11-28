# Verification — guardian dog (re-audit 2026-11-28)

## What was verified, and how

All material claims are **source-verified** by direct reads of current files. No `bun test`, `lat check`, full check chain or live model provider was run. No fixed-seed public-dispatcher probe was run (no operator authorization), so **no claim is `runtime-probed`**. Dated prior outputs are **committed-artifact** only.

## Coverage

| Stage | Document | Evidence class | Result |
|---|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | source-verified | pass with GD-03 |
| 2 Housing/siting | `stage-02-housing-siting.md` | source-verified | pass with GD-03 |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | source-verified | pass with GD-04 |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | source-verified | pass with GD-04 |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | source-verified | pass |
| 6 Lifecycle (none) | `stage-06-lifecycle-none.md` | source-verified | pass |
| 7 Daily chores | `stage-07-daily-chores.md` | source-verified | pass with GD-02 |
| 8 Products (none) | `stage-08-products-none.md` | source-verified | pass |
| 9 Sell/cull (N/A) | `stage-09-sell-cull.md` | source-verified | pass |
| 10 Manure | `stage-10-manure.md` | source-verified | pass |
| 11 Death/disposal | `stage-11-death-disposal.md` | source-verified | pass |
| 12 Profit/predation seam | `stage-12-profit-repeatability.md` | source-verified | pass with GD-01/GD-05 |

## Symbol-presence checks (current source)

| Symbol named in prompt | Present? | Current location / note |
|---|---|---|
| `parseAnimalCatalog` / `ANIMAL_IDS` | yes / `guardian_dog` | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `createLivestockSystem` / `HERD_HOUSING_CAPS` / `HERD_CAPACITY_CAPS` | yes | `engine/livestock.ts`, `livestock-constants.ts:10/:58`, `registry-livestock-sales.ts:1323` |
| `SPECIES_RATIONS` / `SPECIES_GROWTH_CURVES` / `BREEDING_WINDOWS` | no entry for `guardian_dog` | fails safe (`livestock-ration.ts:57`, `livestock-growth.ts:48`, `livestock-breeding.ts:36`) |
| `CARE_TASK_SPECS` | no `walk_guardian_dogs` | `care.ts:54`; chore is in `species-husbandry.ts:136` |
| `predationRisk` / `installPredatorControl` / `assignGuardian` / `assignedGuardianReduction` | yes / yes / yes / yes | `predation.ts:364/:468/:300/:268` |
| `livestockSaleGate` / `processorDeliveryAcceptance` / `transportWelfare` | yes | `livestock-sale-gate.ts:274`, `livestock-processing.ts:738`, `livestock-welfare.ts` |
| `recordTreatment` / `advanceHerdDisease` / `herdWelfare` | yes | `livestock-health.ts:35`, `livestock-disease.ts:151`, `livestock-welfare.ts:88` |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | yes | `observe.ts:2377`, `tick.ts:80`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104` |

## Source-derived arithmetic (no runtime claim)

- 4-dog working cap shared by housing and buy-side (`WORKING_DOG_CAP = 4`); a 5th purchase is refused before ledger.
- `PREDATOR_CONTROLS` has no `guardian_dog` key; the only live reduction is via `assignedGuardianReduction` from assigned, walked dogs (`predation.ts:406-413`).

## Not established

- Controlled fixed-seed 0-vs-1-to-4-dog loss comparison at runtime; dispatcher reachability; profitability; NAV durability; harness-fault freedom.

## Scope compliance

Only `prompt_results/entity-readiness/animals/guardian-dog/` was written. Source, tests, config, `lat.md/`, golden artifacts and other audit folders were not modified.
