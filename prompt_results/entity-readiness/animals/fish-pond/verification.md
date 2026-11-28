# Verification — fish pond / aquaculture (re-audit 2026-11-28)

## What was verified, and how

All material claims are **source-verified** by direct reads of current files. No `bun test`, `lat check`, full check chain or live model provider was run. No fixed-seed public-dispatcher probe was run (no operator authorization), so **no claim is `runtime-probed`**. Dated prior outputs are **committed-artifact** only.

## Coverage

| Stage | Document | Evidence class | Result |
|---|---|---|---|
| 1 Identity/acquisition | `stage-01-identity-acquisition.md` | source-verified | pass |
| 2 Siting/water | `stage-02-siting-water.md` | source-verified | FP-01 fixed |
| 3 Feed/nutrition | `stage-03-feed-nutrition.md` | source-verified | pass |
| 4 Season/weather | `stage-04-season-weather.md` | source-verified | pass |
| 5 Health/mortality | `stage-05-health-mortality.md` | source-verified | pass with FP-04 |
| 6 Lifecycle timing | `stage-06-lifecycle-timing.md` | source-verified | pass |
| 7 Daily chores | `stage-07-daily-chores.md` | source-verified | pass with FP-02 |
| 8 Harvest/grading | `stage-08-harvest-grading.md` | source-verified | pass |
| 9 Sell/grade/unsellable | `stage-09-sell-grade.md` | source-verified | pass with FP-03 |
| 10 Byproducts | `stage-10-byproducts.md` | source-verified | pass with FP-03 |
| 11 Death/disposal | `stage-11-death-disposal.md` | source-verified | pass |
| 12 Profit/repeatability | `stage-12-profit-repeatability.md` | source-verified | technical only |

## Symbol-presence checks (current source)

| Symbol named in prompt | Present? | Current location |
|---|---|---|
| `buildFishPond` / `stockFishPond` / `POND_CAPITAL_CENTS_PER_ACRE` / `MAX_FISH_PONDS` / `MAX_FINGERLINGS_PER_ACRE` | yes | `animal-enterprises.ts:45/:115/:619/:718` |
| `advanceAquacultureNight` / `careForFishPond` / `FISH_FEED_CENTS_PER_FINGERLING` / `FISH_GROWTH_DAYS` / `FINGERLING_COST_CENTS` | yes | `animal-enterprises.ts:47/:48/:46/:453/:913` |
| `createFishHarvestWorkOrder` / `harvestFishPond` / `sellFish` | yes | `animal-enterprises.ts:409` / `:…` / `:…` |
| `AQUACULTURE_SEASON_CHAIN` / `POND_SEASON_START_DAY` / `POND_SEASON_END_DAY` | yes | `animal-enterprises.ts:13-15` |
| `fishGrade` / `FISH_GRADE_MULTIPLIER`(+plural alias) / `FISH_CENTS_PER_LB` / `fishProvisionalPrice()` | yes | `animal-enterprises.ts:57/:73/:101/:107` |
| `parseAnimalCatalog` / `ANIMAL_IDS` | fish absent | `catalog/animals.ts`, `catalog/schemas.ts:335` |
| `CARE_TASK_SPECS` / `livestockSaleGate` / `herdWelfare` | yes | `care.ts:54/:148`, `livestock-sale-gate.ts:274`, `livestock-welfare.ts:88` |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | yes | `observe.ts:2377`, `tick.ts:80`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104` |

## Source-derived arithmetic (no runtime claim)

- Season 60–330 comfortably contains the 120-day growth window within a 365-day horizon.
- `FISH_CENTS_PER_LB = 500`; no 180¢/lb path exists. Grade multipliers 1.1/1.0/0.85.
- `pondWaterDeliveredL` absent-system branch is drought-curtailed (`1 - droughtSeverity*0.75`); severity from `dailyWeather` heat × dryness (FP-01 fixed).

## Not established

- Dispatcher reachability/idempotency at runtime; worker binding; fixed-seed 365-day profitability; NAV durability; harness-fault freedom.

## Scope compliance

Only `prompt_results/entity-readiness/animals/fish-pond/` was written. Source, tests, config, `lat.md/`, golden artifacts and other audit folders were not modified.
