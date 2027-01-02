# Verification

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29. Source-only pass: no `bun test`, no full check chain, no live model provider, no dispatcher probe.

## Fixed persona

| Parameter | Value |
|---|---|
| Seed | `1` (fixed) |
| Ruleset | `realism_v1` |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` (lease `F-001`, 40 ac, 2 zones, 1 m grid) |
| Horizon | 365 days (1,460 ticks) |
| Entity | `seed-*` SKUs / `variety ids` |

## Evidence classes used

- `source-verified` — every row below.
- `committed-artifact` — prior report / prompt notes only; not used to establish current status.
- `runtime-probed` — none.
- `historical` — prior IDs S-1..S-4 and FLW-02 (cross-checked).

## Prompt-cited source symbol anchors

All checks performed by file read and `grep` over `src/farmbench`.

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/farmbench` | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/catalog/products.ts#ProductCatalogSchema` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/catalog/products.ts#loadProductCatalog` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 21 | source-verified |
| `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | yes | 19 | source-verified |
| `src/farmbench/engine/soil.ts#applyLime` | yes | yes | yes | 9 | source-verified |
| `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` | yes | yes | yes | 13 | source-verified |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | yes | yes | yes | 13 | source-verified |
| `src/farmbench/engine/varieties.ts#rankVarieties` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | yes | 9 | source-verified |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | 9 | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 | source-verified |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 | source-verified |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 | source-verified |

## Additional anchors traced for this entity

| Anchor | File present | Symbol present | Exported | Occurrences | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/catalog/varieties.ts#varietyOrderAvailability` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/catalog/varieties.ts#varietiesForCropFromCatalog` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/engine/varieties.ts#rankVarietiesCanonical` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/input-market.ts#placeInputOrder` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/input-market.ts#deliverDueInputOrders` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | yes | yes | no (module-local) | 2 | source-verified |
| `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationBandFor` | yes | yes | yes | 9 | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 | source-verified |

## Source files cited

- `src/farmbench/catalog/products.ts` — present
- `src/farmbench/catalog/schemas.ts` — present
- `src/farmbench/catalog/varieties.ts` — present
- `src/farmbench/catalog/seed-populations.ts` — present
- `src/farmbench/catalog/economics.ts` — present
- `src/farmbench/catalog/realism.ts` — present
- `src/farmbench/catalog/data/products/seed.json` — present (17 `seed-*` + 2 `plug-*`)
- `src/farmbench/catalog/data/varieties/varieties.json` — present (13 variety rows)
- `src/farmbench/catalog/data/realism/seed_skus.json` — present (19 stub rows)
- `src/farmbench/engine/varieties.ts` — present
- `src/farmbench/engine/input-market.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/yield.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/tools/registry/inputs.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/w3-read-tools.ts` — present
- `src/farmbench/tools/registry-work-order-planting.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present (no `order_input`/`relicense_seed`/`get_seed_population_guide` seed-specific entry)
- `src/farmbench/tools/work-order-planning.ts` — present
- `src/farmbench/engine/fertilizer.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/soil-amendments.ts` — present

## `lat.md` references

Every referenced document was read (non-test files directly under `lat.md/`); the prompt's focus set resolves:

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/spatial-realism.md` | yes |
| `lat.md/crop-operations.md` | yes |

## Key source facts verified in this pass

- `seed.json`: 19 products — 17 `seed-*` SKUs, 2 `plug-*` trays.
- `varieties.json`: 13 variety rows over 9 crop ids.
- `CROP_IDS`: 17 crops; each has a matching `seed-<crop>` SKU.
- Union of engine `VARIETIES` and catalog varieties covers all 17 crops; engine alone misses 4 (`alfalfa`, `cut_flowers`, `potato`, `sunflower_flowers`); catalog alone misses 8.
- `rankVarietiesCanonical` de-duplicates by id (S-3 resolved).
- `seed_skus.json` rows are unit-only placeholders (S-2 remains).
- `applyPlantCompletion` / `applyZoneDECommit` re-read open lots from `state.inventory` after seed consumption (F-S1).
- Zoned plant effect/commit never sets `targetPopulationPerAcre` (F-S3).
- `get_crop_guide.varieties` uses engine-only `varietiesForCrop` (F-S4).
- `relicense_seed` provider schema has no `seedLotId`/`seed_lot_id` (F-S5).
- Live seed price = `base_price × quantity`; economics indicator uses 10%-of-gross for 1c/seed SKUs (F-S2).
- `plant_field` posts a stewardship fine before returning `LICENSE_REQUIRED` (F-S12).

## Summary

- Prompt anchors checked: 19 (0 missing, 0 unexported, 0 zero-occurrence)
- Additional anchors traced: 13 (0 missing)
- Catalog rows verified: 19 products (17 `seed-*` + 2 `plug-*`), 13 varieties, 17 crops
- `lat.md` references unresolved: 0
- Runtime probes: none (not authorised)
- Evidence class for every claim in this report: `source-verified` unless explicitly marked `committed-artifact` / `historical`


---

## Implementation pass (2027-01-01)

Runtime checks executed against the fixed tree (single file at a time, no full suite, no golden
recomputation).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/seed-lot-quality-consumption.test.ts` | **10 pass / 0 fail** (8 new regression suites: consumed-lot factor, auto-selected lot, healthy/saved pure helper, settlement recovery, zoned factor, per-acre seed price, catalog variety traits, realism seed counts, market variety quote, legacy `populationFactor` echo) |
| `bun test tests/unit/agent-readiness-v6-seed-supply-refuge-farmer.test.ts` | **27 pass / 0 fail** after updating the stale SSR-11 exact-cost expectation (was 26/1 fail: it asserted `baseCost + 6000`, i.e. 6% of 100,000 one-cent seeds) |
| `bun test tests/unit/w4-inputs.test.ts` | 14 pass / 2 fail — both pre-existing shared-tree failures unrelated to this entity (a refuge attestation gate returning `REFUGE_REQUIRED`, and a potato `sell_direct` `NO_CONTRACT`) |
| `bunx biome check <12 touched files>` | no errors (warnings only, pre-existing) |
| `bunx lat check` | no errors reported for the two edited files (`lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`); the repo-wide run carries 327 pre-existing errors from other workers' edits |
| probe `/tmp/f2b.ts` | `seed-soybean` 140k seeds = 7,245c (indicator 8,050c, gross 80,500c); corn 33,500 seeds = 9,108c (indicator 10,120c, gross 101,200c) — the 28× winter-wheat impossibility is gone |
| probe `/tmp/f4c.ts` | `get_crop_guide.catalog.varieties`: potato 2, alfalfa 1, cut_flowers 2, sunflower_flowers 2, corn_early 2, corn 5 |
| probe `/tmp/f6.ts` | `seedCountMetadataFor('alfalfa')` → `{ seedsPerPound: 200000, source: 'realism:seed_skus' }`; `seedRateSeedsPerAcre('alfalfa', {17.5,'lb/ac'})` = 3,500,000 |
| inline `bun -e` probe | `get_input_market({ variety: 'corn_full_110rm' })` → `varietyQuote { seedCostPremiumPct: 6, availabilityDiscountPct: 4, effectivePremiumPct: 2, priceBasis: 'acre', priceBasisCentsPerAcre: 10322, priceBasisSeedsPerAcre: 33500 }`; unknown variety → `UNKNOWN_ID` |

### Behaviour changes verified

- A fully consumed seed lot keeps its establishment factor at completion (book snapshot →
  settlement → live lot, in that order).
- Floor-priced seed SKUs (`seed-corn`, `seed-corn_early`, `seed-soybean`, `seed-sorghum`,
  `seed-sunflower`, `seed-dry_bean`, `seed-sugar_beet`) are quoted per acre of seed rate; the
  ledger debit is never above the catalog indicator and never above gross revenue.
- Variety traits settle from the run's loaded variety catalog.
- The realism `seed_skus` rows are the seeds-per-pound authority for count-based crops.
- `get_input_market` publishes the variety-adjusted seed quote before ordering.

### Not run (deliberately)

Full test suite, `bun run types`, golden/reference regeneration, 365/730-day sweeps.
