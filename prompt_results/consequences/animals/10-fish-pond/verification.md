# Verification

Source-first re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. **Runtime behaviour was not re-probed.** No fixed-seed dispatcher probe was authorised or executed; no tests, lint, typecheck, `lat check`, full check chain or live provider run was performed. Evidence class for every row below is `source-verified` (or `committed-artifact` where a registry/JSON file is named).

## Source symbol anchors

Identifier presence verified with `rg` over `src/` (non-test files). Counts are not claimed as exact runtime evidence; they confirm the symbol is defined, exported and referenced by live code paths.

| Anchor | File present | Symbol present | Exported | Live caller present | Evidence |
|---|---|---|---|---|---|
| `catalog/schemas.ts#ANIMAL_IDS` | yes | yes | yes | schema union | source-verified |
| `catalog/schemas.ts#ClosedAnimalIdSchema` | yes | yes | yes | catalog parse | source-verified |
| `catalog/animals.ts#parseAnimalCatalog` | yes | yes | yes | loader | source-verified |
| `engine/animal-enterprises.ts#FishPondState` | yes | yes | yes | `AquacultureState` | source-verified |
| `engine/animal-enterprises.ts#AquacultureState` | yes | yes | yes | `ExtendedSystemsState` | source-verified |
| `engine/animal-enterprises.ts#POND_CAPITAL_CENTS_PER_ACRE` | yes | yes | yes | `buildFishPond`, status | source-verified |
| `engine/animal-enterprises.ts#FINGERLING_COST_CENTS` | yes | yes | yes | `stockFishPond` | source-verified |
| `engine/animal-enterprises.ts#FISH_FEED_CENTS_PER_FINGERLING` | yes | yes | yes | `stockFishPond` | source-verified |
| `engine/animal-enterprises.ts#FISH_GROWTH_DAYS` | yes | yes | yes | status, harvest, night | source-verified |
| `engine/animal-enterprises.ts#FISH_LB_PER_FINGERLING` | yes | yes | yes | status, harvest | source-verified |
| `engine/animal-enterprises.ts#FISH_CENTS_PER_LB` | yes | yes | yes | `catalogFishCentsPerLb` | source-verified |
| `engine/animal-enterprises.ts#FISH_PROVISIONAL_PRICE` | yes | yes | yes | `fishProvisionalPrice` | source-verified |
| `engine/animal-enterprises.ts#fishProvisionalPrice` | yes | yes | yes | harvest, sale, status | source-verified |
| `engine/animal-enterprises.ts#MAX_FISH_PONDS` | yes | yes | yes | build, invariants | source-verified |
| `engine/animal-enterprises.ts#MAX_FINGERLINGS_PER_ACRE` | yes | yes | yes | stock, oxygen, invariants | source-verified |
| `engine/animal-enterprises.ts#FISH_DAILY_MORTALITY_RATE` | yes | yes | yes | night, status | source-verified |
| `engine/animal-enterprises.ts#POND_WATER_L_PER_ACRE_DAY` | yes | yes | yes | status, night, water supply | source-verified |
| `engine/animal-enterprises.ts#POND_CARE_COST_CENTS` | yes | yes | yes | `careForFishPond` | source-verified |
| `engine/animal-enterprises.ts#POND_AERATE_COST_CENTS` | yes | yes | yes | `aerateFishPond` | source-verified |
| `engine/animal-enterprises.ts#POND_TREAT_COST_CENTS` | yes | yes | yes | `treatFishPond` | source-verified |
| `engine/animal-enterprises.ts#POND_REPAIR_CENTS_PER_POINT` | yes | yes | yes | `pondRepairCentsPerPoint`, status | source-verified |
| `engine/animal-enterprises.ts#pondRepairCentsPerPoint` | yes | yes | yes | `repairFishPond` | source-verified |
| `engine/animal-enterprises.ts#POND_OXYGEN_ALERT_PCT` | yes | yes | yes | oxygen, disease, night, alerts | source-verified |
| `engine/animal-enterprises.ts#POND_DISEASE_ALERT_PCT` | yes | yes | yes | disease, night, alerts | source-verified |
| `engine/animal-enterprises.ts#POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` | yes | yes | yes | night | source-verified |
| `engine/animal-enterprises.ts#POND_RESIDUE_LB_PER_FISH` | yes | yes | yes | harvest | source-verified |
| `engine/animal-enterprises.ts#FISH_GRADE_MULTIPLIER` | yes | yes | yes | harvest, sale, alerts, status | source-verified |
| `engine/animal-enterprises.ts#FISH_GRADE_HEALTH_THRESHOLDS` | yes | yes | yes | `fishGrade` | source-verified |
| `engine/animal-enterprises.ts#fishGrade` | yes | yes | yes | harvest, alerts, observe | source-verified |
| `engine/animal-enterprises.ts#fishPondStatus` | yes | yes | yes | status tool, observe, alerts | source-verified |
| `engine/animal-enterprises.ts#pondActionInSeason` | yes | yes | module-internal | stock, harvest | source-verified |
| `engine/animal-enterprises.ts#pondWaterSupplyL` | yes | yes | module-internal | night | source-verified |
| `engine/animal-enterprises.ts#pondDroughtSeverity` | yes | yes | module-internal | night | source-verified |
| `engine/animal-enterprises.ts#pondOxygenPct` | yes | yes | yes | night | source-verified |
| `engine/animal-enterprises.ts#pondDiseasePressure` | yes | yes | yes | night | source-verified |
| `engine/animal-enterprises.ts#buildFishPond` | yes | yes | yes | tool `build_fish_pond` | source-verified |
| `engine/animal-enterprises.ts#stockFishPond` | yes | yes | yes | tool `stock_fish_pond` | source-verified |
| `engine/animal-enterprises.ts#careForFishPond` | yes | yes | yes | tool `manage_fish_pond` | source-verified |
| `engine/animal-enterprises.ts#aerateFishPond` | yes | yes | yes | tool `manage_fish_pond` | source-verified |
| `engine/animal-enterprises.ts#treatFishPond` | yes | yes | yes | tool `manage_fish_pond` | source-verified |
| `engine/animal-enterprises.ts#repairFishPond` | yes | yes | yes | tool `manage_fish_pond` | source-verified |
| `engine/animal-enterprises.ts#createFishHarvestWorkOrder` | yes | yes | yes | tools `create_fish_harvest_work_order`, `harvest_fish_pond` | source-verified |
| `engine/animal-enterprises.ts#harvestFishPond` | yes | yes | yes | tool `harvest_fish_pond` | source-verified |
| `engine/animal-enterprises.ts#advanceAquacultureNight` | yes | yes | yes | `systems.ts#createAquacultureSystem` | source-verified |
| `engine/animal-enterprises.ts#sellFish` | yes | yes | yes | tool `sell_fish` | source-verified |
| `engine/animal-enterprises.ts#fishLotConsumptionBlock` | yes | yes | yes | `sellFish`, `observe-alerts.ts` | source-verified |
| `tools/registry/crop-animal-expansion.ts` fish tools (8) | yes | yes | — | `TOOL_REGISTRY` | source-verified |
| `engine/lender.ts#fishLienSaleGuard` | yes | yes | yes | `sellFish`, `sell_fish` | source-verified |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | `sellFish` | source-verified |
| `engine/species-husbandry.ts#fishSpillContainmentQuote` | yes | yes | yes | **none** (F-11) | source-verified |
| `engine/lifecycle-chains.ts#AQUACULTURE_SEASON_CHAIN` | yes | yes | yes | night `POND_SEASON` message | source-verified |
| `catalog/provisional.ts` `fish-cents-per-lb` (500) | yes | yes | — | `fishProvisionalPrice` | committed-artifact |
| `validity/calibration.ts` `fish-cents-per-lb` band | yes | yes | — | calibration coverage | committed-artifact |
| `engine/scoring.ts#pondStructureConditionCents` | yes | yes | yes | `environmentalQualityBreakdown` | source-verified |

## Non-re-probed statement

- No `bun test`, lint, `tsc --noEmit`, `lat check`, reference/check chain, golden regeneration or provider run was executed.
- No fixed-seed dispatcher probe was authorised, so there are no `runtime-probed` rows and no observed seed-1/2/3 day-by-day outcomes.
- All numbers in this report are arithmetic over published constants and the integer formulas in the source, and are labelled as such.

## Source-derived checks performed

1. **Identity check.** `ANIMAL_IDS` (`catalog/schemas.ts:333-345`) contains nine ids and excludes `fish`. `ClosedAnimalIdSchema` validates the union; `parseAnimalCatalog` validates through it. `fish` appears as an inventory `productId`, a work-order `effectData.cropId`, and in `PROVISIONAL_REGISTER`/`CALIBRATION_BANDS` only.
2. **Registration/availability.** All eight fish tools are in `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, are non-placeholder, carry no `available`/`prerequisite`, and are not in `LIVESTOCK_ONLY_TOOLS`; therefore `availableToolsForState` admits them by phase (`M/A/E` or `*`).
3. **Night wiring.** `systems.ts#createAquacultureSystem` is registered in the standard system list (`tick.ts` includes `'aquaculture'`). `advanceAquacultureNight` self-gates on `phase === 'night'` and early-returns when no pond is stocked.
4. **Harvest order.** `createFishHarvestWorkOrder` books `operation:'harvest'`, `effectData:{kind:'harvest_crop',cropId:'fish'}`; `machine-capability.ts` maps `fish` through `SPECIALTY_HAND_HARVEST_CROPS`; `scheduler/index.ts:2688-2700` skips crop settlement for `isFishHarvest` but still lets the order reach `complete` (F-08).
5. **Grade/sale price.** `harvestFishPond` stamps `grade = fishGrade(healthPct)`, downgraded for immature growth, and `valueCents = round(quantityLb × 500 × FISH_GRADE_MULTIPLIER[grade])`. `sellFish` applies `min(harvest book per-lb, 500 × fish multiplier)` via `settledLotPriceCents` with grade `'US No. 1'` (neutral 0 haircut). Fish grade multipliers are distinct from `GRADE_MULTIPLIERS`.
6. **Lien gate.** `fishLienSaleGuard(applications, lots)` checks every `productId === 'fish'` lot; `sell_fish` passes the whole inventory and `sellFish` passes fish lb lots; refusal is `SALE_REQUIRES_LIEN_RELEASE` before any ledger posting.
7. **Disposal/NAV.** Every death posts `deaths × 5c` to `losses`/`cash`. `computeNav` prices inventory at `lot.valueCents` and pond structures through `fullResaleValueCents` + `pondStructureConditionCents` (−400,000c at condition 0 for a 1-acre pond).
8. **Invariants.** `invariants-extra.ts:253-289` asserts ≤ 20 ponds, unique pond ids, `acres > 0`, `fingerlings` integer in `[0, floor(acres×500)]`, health/survival in `[0,100]`, `growthDays` in `[0,120]`, and `residueLb ≥ 0`.

## Replay / year-boundary assertions (source-derived, not executed)

| Assertion | Basis | Result |
|---|---|---|
| Pond state survives day 365 → year 1 | No reset code path touches `extendedSystems.aquaculture`; only `advanceAquacultureNight` writes ponds | Carries over |
| Stocked prior-year pond harvests at day <60 | `pondActionInSeason` returns true when `stockedYearIndex < clock.yearIndex && day < POND_SEASON_START_DAY` | Allowed by design |
| Fresh cycle respects the season gate | **Broken when the pond was harvested:** harvest does not clear `stockedYearIndex` (F-04), so `pondActionInSeason` also allows an empty prior-year pond to restock before day 60 | Gap |
| Pond condition/resale survives rollover | `structures[]` is not rebuilt at year end; `fullResaleValueCents` / `resaleValueCents` persist | Carries over (and keeps wearing) |
| Mortality debt is posted exactly once per Night | `advanceAquacultureNight` posts once when `mortalityDisposalCents > 0`; a re-run of the same clock would post again (no once-key) | No idempotency key; replay is not guarded |
| Fish lot grade cannot be re-graded | `sellFish` reads `lot.grade`; no engine path rewrites a harvested lot's grade | Preserved |
| `harvestFishPond` duplicate completion | Second call finds no stocked pond (`POND_NOT_STOCKED`) and cannot mint a second lot | Safe |
| Replayed `sell_fish` call | `sellFish` would sell from remaining inventory again if quantity remains; the dispatcher idempotency key (callId + arg content hash + phase + round) is the guard | Depends on dispatcher key; engine has no once-key |

## Explicit gaps not verifiable from source alone

- Seed-specific drought days, well capacities and right curtailment outcomes require a seeded run (not authorised).
- Whether the FP-01 positive `computeNav` assertion actually passes with current wear (F-02 predicts it would not) requires a test run (not authorised).
