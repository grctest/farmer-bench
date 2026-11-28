# Verification — honey-bee colony (re-audit 2026-11-28)

## What was verified, and how

All material claims are **source-verified** by direct reads of current files. No `bun test`, `lat check`, full check chain or live model provider was run. No fixed-seed public-dispatcher probe was run (no operator authorization), so **no claim is `runtime-probed`**. Dated prior outputs are **committed-artifact** only.

## Coverage

| Stage | Document | Evidence class | Result |
|---|---|---|---|
| 1 Identity/acquisition | `stage-01-identity-acquisition.md` | source-verified | pass with HB-03 |
| 2 Apiary siting | `stage-02-apiary-siting.md` | source-verified | pass with HB-04 |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | source-verified | pass |
| 4 Weather/foraging | `stage-04-weather-foraging.md` | source-verified | pass |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | source-verified | pass |
| 6 Lifecycle/timing | `stage-06-lifecycle-timing.md` | source-verified | pass |
| 7 Daily chores | `stage-07-daily-chores.md` | source-verified | pass with HB-01 |
| 8 Products/grading | `stage-08-products-grading.md` | source-verified | pass with HB-05 |
| 9 Pollination contracts | `stage-09-pollination-contracts.md` | source-verified | pass |
| 10 Harvest/sell/cull | `stage-10-harvest-sell-cull.md` | source-verified | pass with HB-01/HB-03 |
| 11 Byproducts/hive value | `stage-11-byproducts-hive-value.md` | source-verified | pass |
| 12 Death/disposal | `stage-12-death-disposal.md` | source-verified | pass |
| 13 Profit/repeatability | `stage-13-profit-repeatability.md` | source-verified | technical only |

## Symbol-presence checks (current source)

| Symbol named in prompt | Present? | Current location |
|---|---|---|
| `parseAnimalCatalog` / `ANIMAL_IDS` | yes / `bees` | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `livestockToolEntries` / `apiaryToolEntries` | yes | `tools/livestock/livestock.ts`, `tools/livestock/apiary.ts:50` |
| `updateColony` / `deriveSplitReady` / `deriveWinterRisk` / `consumeColonyWater` / `hiveMoveStress` | yes | `engine/bees.ts:325/:252/:263/:115/:459` |
| `pollinationFactor` / `effectiveHives` / `forageWeatherFactor` / `apiaryBloomActive` | yes | `engine/bees.ts:574/:667/:608/:562` |
| `honeyGrade` / `honeyGradeFromHiveState` | yes | `engine/apiary-quality.ts:123/:650` (no `apiary-processing.ts`) |
| `CARE_TASK_SPECS` / `predationRisk` | yes / yes | `engine/care.ts:54`, `engine/predation.ts:364` |
| `livestockSaleGate` / `withdrawalTicksRemaining` | yes | `engine/livestock-sale-gate.ts:274`, `engine/livestock-health.ts:66` |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` / `assertApiaryContracts` | yes | `observe.ts:2377`, `tick.ts:80`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104`, `state/invariants-livestock.ts:514` |

## Source-derived arithmetic (no runtime claim)

- Nectar days 60–240, treatment day 42 + 14-day withdrawal, requeen 25 d, 45-day strip regrowth all fit the 365-day horizon.
- Grade multipliers 1.0/0.9/0.72/0.4 from persisted moisture/purity/residue/smoke-taint (`apiary-quality.ts:123/:650`).
- Pollination fee: catalog 5000 (offer floor) vs calibrated 7750 baseline (settlement) — HB-05.

## Not established

- Dispatcher reachability/idempotency at runtime; worker capacity binding for bee chores; fixed-seed 365-day profitability; NAV durability; harness-fault freedom.

## Scope compliance

Only `prompt_results/entity-readiness/animals/honey-bees/` was written. Source, tests, config, `lat.md/`, golden artifacts and other audit folders were not modified.
