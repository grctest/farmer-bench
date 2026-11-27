# Verification — fish pond / aquaculture

## Method

Direct source reads plus targeted absence checks. No `bun test`, `lat check`, full check chain, live model provider, or fixed-seed dispatcher probe (not authorized). **No claim is labelled `runtime-probed`.**

## Coverage

12 section-3 stages with evidence matrices and complete traces; see README index.

## Symbol presence

| Prompt symbol | Present | Location / note |
|---|---|---|
| `buildFishPond`, `stockFishPond`, `advanceAquacultureNight`, `careForFishPond` | yes | `engine/animal-enterprises.ts:606/:692/:450/:910` |
| `createFishHarvestWorkOrder`, `harvestFishPond`, `sellFish` | yes | `animal-enterprises.ts:406/:770/:973` |
| `POND_CAPITAL` / `FISH_GRADE_MULTIPLIERS` | renamed | `POND_CAPITAL_CENTS_PER_ACRE` `:45`, `FISH_GRADE_MULTIPLIER(S)` `:101-107` |
| `FISH_FEED_CENTS_PER_FINGERLING`, `FISH_GROWTH_DAYS`, `FINGERLING_COST_CENTS` | yes | `:47`, `:48`, `:46` |
| `AQUACULTURE_SEASON_CHAIN`, `POND_SEASON_START_DAY/END_DAY` | yes | `engine/lifecycle-chains.ts:318/:356/:357` |
| `fishGrade`, `FISH_GRADE_MULTIPLIERS`, `FISH_CENTS_PER_LB` | yes | `animal-enterprises.ts:286/:101-107/:57` |
| catalog `fish-cents-per-lb` | yes (500) | `catalog/provisional.ts:838-839` |
| `parseAnimalCatalog` / `ANIMAL_IDS` (fish absent) | yes / absent | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `CARE_TASK_SPECS`, `livestockSaleGate`, `herdWelfare`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | yes | stage 12 matrix |

## Source-derived arithmetic

- 270-day season (60–330) fits 120-day growth; no horizon impossibility.
- `1.5 lb × 500¢ × 1.1 = 825¢` per A-grade survivor vs 300¢ fingerling+feed; margin plausible but not runtime-proved.
- Work order starts `proposed` (`work-orders.ts:542`); harvest requires `active` (`animal-enterprises.ts:803`), so activation is mandatory.

## Not established

- Dispatcher reachability/idempotency, fixed-seed profitability, runtime NAV durability.
- Water shortfall on a farm without wells/rights (suppressed by design — FP-01).

## Scope compliance

Only `prompt_results/entity-readiness/animals/fish-pond/` was written; no source/test/config/`lat.md/` changes.
