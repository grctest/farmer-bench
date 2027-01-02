# Verification

Re-derived from current source on 2026-12-29 (seed context `p2o5-k2o-audit-20261229`, standard ruleset, default opening, 365-day horizon). No fixed-seed dispatcher probe was executed. All statements in this report are `source-verified` unless labeled otherwise.

## Prompt-mandated source anchors

| Anchor | File present | Exported | Live caller / used in `src/` | Evidence |
|---|---|---|---|---|
| `src/farmbench/catalog/products.ts#ProductCatalogSchema` | yes | yes | catalog validation (`loadProductCatalog`) | `source-verified` |
| `src/farmbench/catalog/products.ts#loadProductCatalog` | yes | yes | catalog loader (`catalog/loader.ts`, public facade) | `source-verified` |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | crops/rotation and work-order tooling | `source-verified` |
| `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` | yes | yes | `registry-work-orders.ts`, `invariants.ts` | `source-verified` |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | yes | yes | `crop-operations.ts`, `spatial-nutrients-spray-health.ts` | `source-verified` |
| `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | yes | yes | `crop-operations.ts` (N only; P/K neutral) | `source-verified` |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | `crop-operations.ts`, `crop-zone-commit.ts`, `crop-completion-harvest.ts`, manure/intercropping | `source-verified` |
| `src/farmbench/engine/soil.ts#applyLime` | yes | yes | `crop-operations.ts`, `crop-zone-commit.ts`, `soil-amendments`-adjacent | `source-verified` |
| `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` | yes | yes | `soil-amendments` registry and `crop-nutrients.ts` | `source-verified` |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | yes | yes | `tools/registry/soil-amendments.ts` | `source-verified` |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | yes | yes | planting work orders, observability, strip trials | `source-verified` |
| `src/farmbench/engine/varieties.ts#rankVarieties` | yes | yes | planting work orders and observe | `source-verified` |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | planting work orders, `crop-interventions.ts` | `source-verified` |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | planting/crop completion, read tools | `source-verified` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | facade and runner systems | `source-verified` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | input order, delivery, application, and many other writers | `source-verified` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | runner/season persistence and results | `source-verified` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | `runTick` and dispatcher after each mutation | `source-verified` |

No prompt-mandated anchor is missing or unexported.

## Additional entity anchors verified

| Anchor | Verified behavior | Evidence |
|---|---|---|
| `src/farmbench/catalog/data/products/fertilizer.json` | 3 fertilizer products; `fertilizer-p2o5` 60c/lb, `fertilizer-k2o` 55c/lb; `lb` unit; `fertilizer` price index; `coop_standard`; provenance present | `source-verified` |
| `src/farmbench/tools/registry/inputs.ts#order_input` | order 51, `M/A/E`, closed schema, catalog price, integer quantity | `source-verified` |
| `src/farmbench/engine/input-market.ts#placeInputOrder` | lead time, cash debit, scheduled `input_delivery`, shock/macro/standing pricing, non-destructive rejections | `source-verified` |
| `src/farmbench/engine/input-market.ts#deliverDueInputOrders` | morning delivery, inventory lot, prepaid→inventory ledger | `source-verified` |
| `src/farmbench/tools/registry/field-work.ts#fertilise_field` | order 16, `field_work`, `M/A/E`, required field/product/rate | `source-verified` |
| `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | validates product/category/unit/rate/max/top-dress/expiry/capacity/inventory, creates `fertilize_soil` work order, auto binds/queues | `source-verified` |
| `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` | consumes matching lb lots, converts nutrient rate, applies soil P/K, posts fertilizer/inventory ledger | `source-verified` |
| `src/farmbench/engine/soil.ts#PHOSPHORUS_RUNOFF_THRESHOLD_KGHA` / `#POTASSIUM_RUNOFF_THRESHOLD_KGHA` | 12 kg/ha and 90 kg/ha, compare elemental soil pools | `source-verified` |
| `src/farmbench/engine/soil.ts#runoffForField` | applied only on managed fields; uses quarter-day/engine runoff depth | `source-verified` |
| `src/farmbench/engine/agronomy-field-weather.ts` | calls `runoffForField`, applies losses with `applyNutrientFlux`, persists `soilAfterRunoff` | `source-verified` |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | beta demand, Liebig sufficiency, P/K burn factors, nutrientQuality | `source-verified` |
| `src/farmbench/engine/nutrient-demand.ts#cropNutrientRemovalKgHa` | corn 0.40 lb P₂O₅ and 0.30 lb K₂O per bushel | `source-verified` |
| `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | soil N/P/K NAV quality bucket | `source-verified` |
| `src/farmbench/engine/observe-alerts.ts` | nutrient alert (thresholds 12/90) with `get_nutrient_status` enabling tool | `source-verified` |
| `src/farmbench/tools/registry/observability.ts#get_nutrient_status` | soil P/K, sufficiency, enabling tool; schema over-advertises cropId; always `fertilise_field` | `source-verified` |
| `src/farmbench/tools/registry/observe.ts#get_fertilizer_applications` | completed applications by year | `source-verified` |
| `src/farmbench/tools/tool-codes.ts` | `RATE_ABOVE_MAX` registered (prior PK-10 resolved) | `source-verified` |

## `lat.md` documents read (non-test, excluding tests and cache)

`crops.md`, `catalog-domains.md`, `enterprise-economics.md`, `land-water.md`, `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `README.md`, `CHANGELOG.md`, and the remaining non-test `lat.md/*.md` files in the audit scope.

Relevant design statements confirmed:

- `lat.md/crops.md#Nutrients and fertilizer`: `fertilizerNutrientApplication` converts product rates to N/P/K; `applyNutrients` mutates soil; P/K sufficiency is Liebig min; harvest export draws pools down.
- `lat.md/nutrient-herd-detail.md#Recommendations`: `FERTILIZER_MAX_RATE_LB_PER_ACRE` / `fertilizerMaxRateLbPerAcre`; P/K/lime get `deferredNutrientGuidance` instead of invented rates; lot expiry read from persisted state.
- `lat.md/land-water.md#Drainage` and `lat.md/crops.md#Soil`: `phosphorusPotassiumRunoffKgHa` prices losses and is called through `runoffForField`.
- `lat.md/tool-catalog.md#Markets and logistics`: `inputsToolEntries` prices from catalog and reports `dueDay`/`etaTick`.
- `lat.md/finance-night.md` and `lat.md/scoring.md`: ledger posting, NAV buckets, and dual-basis scoring.

## Prior caveats re-check

| Prior item | Current status | Evidence |
|---|---|---|
| PK-1 runoff only on managed fields | Engine behavior is intentional via `runoffForField` managed gate; `get_field_status` does not match it → open as PK-03 | `source-verified` |
| PK-7 economics not evidenced | Open as PK-14: no calibrated P/K rate response and no fixed-seed run | `source-verified` |
| PK-8 max rate enforced but not published | Open as PK-06 | `source-verified` |
| PK-9 schema over-advertisement | Open as PK-11 (`get_nutrient_status` description vs closed schema) | `source-verified` |
| PK-10 unregistered `RATE_ABOVE_MAX` | **Resolved** (PK-13): code registered in `tool-codes.ts`; dispatcher handles it as a domain rejection | `source-verified` |

## Commands used for verification

- `rg` sweeps over `src/farmbench` for tool registrations, handlers, engine mutations, callers and result codes.
- `sed`/`cat` reads of the named source files and `lat.md` design docs.
- Catalog manifest/product JSON parsing with Python's stdlib to verify supplier categories, price indices, bulk tiers and supply-shock entries.

No test suite, full check chain, or live model provider was run, per the audit instructions. No source, tests, catalogs, config, or `lat.md/` files were modified.


## Post-implementation verification (2027-01-01)

All checks below were run against the shared working tree after the remediation edits. Commands are single-file scoped; no full suite, build, reference regeneration or 365-day sweep was run.

| Command | Result | Notes |
|---|---|---|
| `bun test tests/unit/entity-readiness/inputs-phosphate-potash.test.ts` | **13 pass, 0 fail** | New regression suite covering PK-01..PK-12 and PK-14 (fixed-seed economics probe) |
| `bun test tests/unit/engine/spatial-nutrients-spray-health.test.ts` | **22 pass, 0 fail** | Updated threshold expectations (4 / 200) and "normal soil" fixture |
| `bun test tests/unit/runner/observe-status-tools.test.ts` | **10 pass, 0 fail** | Updated stock-aware `enablingTool` expectations (empty shelf → `order_input`, stocked → `fertilise_field`) |
| `bun test tests/unit/entity-readiness/inputs-nitrogen-fertilizer.test.ts` | **16 pass, 0 fail** | Cross-entity regression after shared `get_nutrient_status` / alert edits |
| `bun test tests/observation-alerts.test.ts` | **11 pass, 0 fail** | Alert suite after P/K alert gating |
| `bun test tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` | **13 pass, 4 fail** | PP4-08 (this report's assertion) passes; the 4 failures (PP4-01, PP4-11, PP4-13) are pre-existing/shared-tree and unrelated to P/K |
| `bun test tests/unit/engine/c2-wiring.test.ts` | **7 pass, 3 fail** | P2O5 zone prescription test passes; failures are clock-invariant and spray-drift shared-tree issues |
| `bun test tests/unit/w4-workorders.test.ts` | **9 pass, 4 fail** | P2O5 work-order test passes; failures are unrelated work-window/traffic tests |
| `bun test tests/unit/runner/precision-standard-zones.test.ts` | **2 pass, 1 fail** | Failure is the zone-stand read ordering, unrelated to P/K |
| `bunx biome check <touched files>` | **No errors in new/changed lines** | Remaining warnings are pre-existing unused imports/shadowing in shared files |
| `lat check` | **327 pre-existing shared-tree errors** | None from the lines changed by this pass after a broken wiki link was replaced with inline code |
| `bun run /tmp/pk14-economics-probe.ts` | **completed** | Fixed seed `p2o5-k2o-audit-20261229`: day-1 `STOCK_OUT` strike; day-5 4,000 lb P2O5 cost 270,000c at 75 c/lb; 100 lb/ac → `soilP_delta +48.91 kg/ha`; P/K calibration `provisional` |

### Files changed in this pass

- `src/farmbench/engine/soil.ts` — `elementalPKgHaToP2O5LbPerAcre`, `elementalKKgHaToK2OLbPerAcre`
- `src/farmbench/engine/nutrient-burn.ts` — reachable P/K burn band (ratio 4, floor 200 kg/ha)
- `src/farmbench/engine/nutrient-timing.ts` — `FERTILIZER_SEASONAL_MAX_PASSES`, `fertilizerSeasonalMaxLbPerAcre`, `isPkPastApplicationWindow`
- `src/farmbench/engine/observe-alerts.ts` — P/K alert gated on actual runoff/erosion or deficiency
- `src/farmbench/tools/registry/observability.ts` — `get_nutrient_status` stock-aware enabling tool, conversion, guidance, burn band, max rate, crop override schema
- `src/farmbench/tools/registry-work-orders.ts` — `INSUFFICIENT_INVENTORY` enabling tool, duplicate & seasonal P/K guards, P/K window gate, over-application warning
- `src/farmbench/tools/registry/field-work.ts` — `fertilise_field` description
- `src/farmbench/tools/tool-codes.ts` — `DUPLICATE_APPLICATION`, `PK_APPLICATION_WINDOW`, `SEASONAL_RATE_ABOVE_MAX`
- `src/farmbench/catalog/data/realism/calibration.json` — pk-burn rows mirror new constants
- `lat.md/spatial-internals.md`, `lat.md/nutrient-herd-detail.md` — burn thresholds and P/K guardrails
- tests: new `tests/unit/entity-readiness/inputs-phosphate-potash.test.ts`; updated `tests/unit/engine/spatial-nutrients-spray-health.test.ts`, `tests/unit/runner/observe-status-tools.test.ts`, `tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts`

### Golden/reference impact

No golden or reference artifact was regenerated (per instructions). The reachable P/K burn threshold change can alter quality outputs for fields deliberately over-applied above 4× demand; standard-season fields below the band are unchanged. Any golden referencing an over-applied P/K pool would be stale and should be regenerated by the maintainers with `bun run golden:update` / `bun run reference:year`.
