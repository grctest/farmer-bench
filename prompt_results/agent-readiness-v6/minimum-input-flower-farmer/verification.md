# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe, no `bun test`, no full check chain, no live model provider.

## Method

1. Read the non-test `lat.md/` documents, root `README.md` and `CHANGELOG.md`; treated
   `lat.md/flowers.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and
   `lat.md/lat.md` as the implementation map. Did not read `plans/` or `deferred/`.
2. Resolved every prompt anchor to a file, symbol, export status and caller count with `rg`.
3. Read the owner of each symbol end to end (flagship cases: `flowerCoolingGate`,
   `applyFlowerHarvestCompletion`, `crop-zone-commit` harvest branch, `sell_direct`,
   `processHarvestLot`, `holdFlowers`, `advanceFlowerQuality`, `flowerEnterpriseBudget`,
   `scoreFarmRun`).
4. Cross-checked registration, availability, schemas, dispatcher, engine mutation, scheduler/Night,
   persisted state, invariants, observation, ledger and NAV for each of the eight stages.
5. Recorded the seed (`1`), ruleset (`realism_v1`), opening scenario (`createOpeningState`) and
   horizon (`365 days`, `1,460 ticks`) in each stage's evidence matrix.

## Source symbol anchors

Counts are `rg -c` summed over `src/` (occurrences, not callers). All present, exported where
claimed, and non-zero except the one dead helper (MF-10).

| Anchor | Present | Exported | Occurrences |
|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | 5 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | 13 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | 8 |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | 5 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | 40 |
| `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | yes | yes | 3 |
| `src/farmbench/engine/input-market.ts#placeInputOrder` | yes | yes | 5 |
| `src/farmbench/engine/input-market.ts#seedOrderDepositCents` | yes | yes | 2 |
| `src/farmbench/engine/input-market.ts#supplierOrderFill` | yes | yes | **1 (tests only — MF-10)** |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | 22 |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | 9 |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | 5 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | 12 |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | 8 |
| `src/farmbench/engine/phenology.ts#dailyQualityProduct` | yes | yes | 8 |
| `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` | yes | yes | 8 |
| `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | yes | yes | 3 |
| `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | yes | yes | 7 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | 6 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | 6 |
| `src/farmbench/engine/labor-system.ts#dailyLaborCycle` | yes | yes | 2 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | 7 |
| `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | yes | yes | 3 |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | 9 |
| `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | yes | yes | 4 |
| `src/farmbench/engine/postharvest.ts#advancePostharvestNight` | yes | yes | 3 |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | yes | yes | 6 |
| `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` | yes | yes | 14 |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | 19 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | 3 |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | 3 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | 32 |
| `src/farmbench/engine/direct-channels.ts#directPremiumPct` | yes | yes | 9 |
| `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 43 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | 27 |
| `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | 5 |
| `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | 17 |

Additional flower anchors checked (all present and exported):

- `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT`, `#FLOWER_GRADES`,
  `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_NET_WEIGHT_LB_PER_BUNCH`, `#flowerHarvestReady`,
  `#createFlowerCuttingState`, `#isFlowerCropId`, `#isFlowerLot`
- `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`, `#flowerHarvestGrade`,
  `#advanceFlowerQuality`, `#flowerDecayProfile`, `#persistedFlowerSaleGrade`,
  `#NO_COOLER_TEMPERATURE_C`, `#NO_COOLER_RH_PCT`
- `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerLotCoolingGate`,
  `#flowerCoolerCapacityGate`, `#buildFlowerCoolerStructure`, `#flowerCoolerStructureTemplate`,
  `#flowerCoolerOperatingCostCents`, `#postFlowerCoolerOperatingCost`
- `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
- `src/farmbench/engine/crop-zones.ts#harvestZone`
- `src/farmbench/tools/registry/storage.ts#holdFlowers`
- `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`, `#advanceFlowerEnterpriseNight`
- `src/farmbench/engine/crop-quality.ts` flower decay branch
- `src/farmbench/tools/harvest-gates.ts#handHarvestCrewCovers`
- `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `#flowerCutHoursForAcres`

## Negative / invented-symbol guard

The prompt's forbidden invented symbols
(`lowInputFlowerMix`, `noSprayFlowerStand`, `handCutStemLot`, `leanCooler`) were **not** cited.
All flower symbols in this report resolve to the nearest owner listed above.

## Files read

- `README.md`, `CHANGELOG.md`
- `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/machinery-labor.md`,
  `lat.md/information-programs.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
  `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/scheduler.md`, `lat.md/invariants.md`,
  `lat.md/scoring.md`, `lat.md/catalog-domains.md`, `lat.md/validity.md`, `lat.md/tools.md`,
  `lat.md/lat.md`
- `src/farmbench/**` files cited in the anchor table plus the flower-owner modules above
- `src/farmbench/catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`,
  `products/seed.json`, `products/fertilizer.json`, `products/crop_protection.json`,
  `grain-handling.json`, `markets/markets.json`, `equipment.json`, `varieties/varieties.json`,
  `realism/seed_skus.json`

## Structural parity checks (source-verified)

- **Duplicate registration:** `TOOL_BY_NAME` throws on a duplicate name at construction
  (`src/farmbench/tools/registry.ts`, `TOOL_BY_NAME`); no duplicate is present for the cited tools.
- **Provider visibility:** `providerVisibleTools` filters on `isAgentAdmitted`; all tools cited are
  admitted (none is `placeholder` or `agentSafe: false`).
- **Schema parity:** `sell_direct`, `plant_field`, `harvest_field`, `order_input`, `manage_storage`,
  `process_harvest_lot`, `get_input_market`, `get_profit_levers` all resolve a closed input schema
  (declared or generated) admitting every argument the handler reads (aliases normalised by
  `normalizeToolArgKeys`).
- **Availability predicates:** `availableToolsForState` admits the flower loop's tools in `M/A/E`
  for `sell_direct`/`order_input`, all phases for the read tools; `manage_storage` needs the `storage`
  domain (present at open through the barn/machine shed/grain bin).
- **Ledger idempotency:** cooler operating cost is once-keyed per structure/day; graded spoilage is
  guarded by `gradedSpoiled`; cut labour is once-keyed per `crop:year:cut[:field|zone]`.
- **Invariants:** `assertHistoryAndGradedLots`, `flowerCutLabour` posting-key uniqueness, flower-stand
  `flowerCutting` presence and `validFlowerQuality` all resolve to live invariant registrations.

## What remains unverified

- No fixed-seed dispatcher run was executed; no `runtime-probed` claim is made anywhere in this
  report.
- No economic result (profit/loss, break-even, seed-1 terminal NAV) is claimed; the numbers in the
  stage reports are `source-verified` arithmetic on published constants only.
- `bun test` was not run (per prompt), so the positive/negative regression scenarios are proposals.

## Summary

- Anchors checked: 42 (all present; 41 with production callers, 1 tests-only: MF-10)
- Missing anchors: 0
- Unexported anchors: 0
- Duplicate registrations found: 0
- `lat.md` references resolved: all cited paths exist

---

## Post-remediation verification (current tree)

All commands below were run with `timeout 180`.

### Targeted regression suites

| Command | Result |
|---|---|
| `bun test tests/unit/v6-minimum-input-flower-farmer.test.ts` | **16 pass, 0 fail** — covers MF-01/02/03/04/05/06/07/08/09/11/12 including negative guard paths |
| `bun test tests/flower-cooler.test.ts` | **11 pass, 0 fail** — updated no-cooler and ambient-holding contract |
| `bun test tests/unit/backlog-agent1-land-production.test.ts` | **11 pass, 0 fail** — zoned ambient harvest and adjacent regressions |
| `bun test tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` | **15 pass, 0 fail** — zoned harvest/storage parity |
| `bun test tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts` | **22 pass, 0 fail** |
| `bun test tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` | **15 pass, 0 fail** |
| `bun test tests/unit/engine/input-macro-stockout.test.ts` | **11 pass, 0 fail** — confirms MF-10 `supplierOrderFill` production and test paths |

### Static checks

- `bunx biome check` on all touched source and test files exits **0**; diagnostics are warning-only
  pre-existing lint findings in the touched modules.
- `bunx lat check` was run after updating `lat.md/flowers.md` and
  `lat.md/crop-operations.md`. It exits 1 with **283 pre-existing repository errors**
  (broken links in unrelated lat sections and test annotations); no diagnostic points at the new
  `flowerHoldingTier`, `flowerHarvestStorageQuality`, `flowerLotCoolingGate`,
  `handWeedHoursForAcres`, or `flowerGradingMarginPerBunch` links.

### Auxiliary checks that surfaced unrelated pre-existing failures

- `bun test tests/unit/engine/graded-lot-expiry.test.ts` — 10 pass, 1 fail:
  `settle_elevator` returns `UNIT_MISMATCH` instead of `EXPIRED_PRODUCT` for a sugar-beet graded
  lot. The failing path is outside the minimum-input flower scope and was not modified.
- `bun test tests/unit/tool-schema-parity.test.ts` — 6 pass, 1 fail:
  generated schema advertises `sell_spot.basis_cents_per_bu` while `PRICE_ARGS_USED_BY_TOOL` does
  not list it. Unrelated to this report's changes.

### No full-suite / golden regeneration

Per the implementation instructions, no full suite, repository-wide type check, build, benchmark,
or golden regeneration was run.

