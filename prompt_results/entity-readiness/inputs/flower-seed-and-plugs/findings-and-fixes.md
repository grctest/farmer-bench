# Findings and fixes — flower seed and plugs

All findings are source-derived under seed 42 / current ruleset / standard diversified farm / 365 days; runtime is not re-probed.

## F-09-01 — Plug SKUs are catalog-only and cannot feed a plant order
- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/data/products/seed.json:277-308` (`plug-cut_flowers`, `plug-sunflower_flowers`, unit `cell`); `src/farmbench/engine/input-market.ts:516-522` (`isSeedProductId`), `:1371-1373` (`seedProductIdForCrop`), `:1376-1389` (`seedLotsForPlantOrder`).
- **Why it matters:** The plug SKUs are advertised as distinct flower products with a 50-cell tray, but `seedProductIdForCrop` only ever yields `seed-<crop>`, so a plug lot is never matched by a plant order unless the caller passes the raw lot id. There is no `cell`→`plants`/`seeds` conversion anywhere (no TS reference to `cell`), so plugs cannot establish a stand at their documented population. A paid-for plug order becomes stranded inventory.
- **Exact fix:** Add a plug/transplant identity path: either map `plug-<crop>` into `seedLotsForPlantOrder` with a tray→plants conversion (cells × plantsPerCell), or route plugs through the existing `TRANSPLANT_CROPS` nursery path (`engine/transplants.ts:18-67`) and remove the standalone `plug-*` SKUs. In `input-market.ts`, extend `isSeedProductId` to recognize `plug-` and make `SeedPlantOrderRequest` carry `seedUnit` so a `cell` lot is converted, never compared 1:1 to `seeds`.
- **Positive regression:** Order 50-cell cut-flower plugs, plant them on a field, and assert the stand's population equals cells × plantsPerCell and the lot is consumed once.
- **Negative regression:** Order a `plug-cut_flowers` lot and attempt to plant `sunflower_flowers`; assert `INSUFFICIENT_INVENTORY` and that no seed is consumed.

## F-09-02 — `isSeedProductId` prefix heuristic splits seed vs plug economics
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/input-market.ts:516-522`, used at `:419-421` (cancel restock fee) and `src/farmbench/engine/diversified-enterprises.ts:310`.
- **Why it matters:** A plug order is `category: seed` but not `isSeedProductId`, so cancelling it refunds in full (no restocking fee / deposit forfeit) while a seed order of the same category forfeits the deposit. Two SKUs of one category settle differently, and the diversified-enterprise seed branch ignores plugs.
- **Exact fix:** Replace the string heuristic with a catalog-derived predicate (`product.category === 'seed'`) or add `plug-` to `isSeedProductId`; make `cancelInputOrder` read the product category from the scheduled item rather than the id string.
- **Positive regression:** Cancel a `plug-cut_flowers` order and assert the restocking fee equals `SEED_ORDER_DEPOSIT_PCT` of the order, matching a `seed-cut_flowers` cancellation.
- **Negative regression:** Cancel a non-seed input order and assert full refund with zero fee.

## F-09-03 — Flower variety rows exist in catalog data but not in the engine variant list
- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/data/varieties/varieties.json:95-131` vs `src/farmbench/engine/varieties.ts:30-186,190-192`; consumed at `src/farmbench/tools/registry-work-order-planting.ts:67-73,694,1788`.
- **Why it matters:** The catalog publishes four flower varieties, but the engine `VARIETIES` array stops at canola. `varietiesForCrop('cut_flowers')` returns `[]`, so a plant order cannot select an early/full-season flower variety, `rankVarieties` has nothing to rank, and the variety seed-cost premium (`registry-work-order-planting.ts:1037`) is never applied. The advertised variety capability is dead for flowers.
- **Exact fix:** Add the four flower variety rows (ids matching `varieties.json`) to engine `VARIETIES`, or change `varietiesForCrop`/`rankVarieties` to read the loaded catalog via `catalog/varieties.ts#varietiesForCropFromCatalog`.
- **Positive regression:** `varietiesForCrop('cut_flowers')` returns the two catalog flower varieties and `rankVarieties` orders them by remaining-GDD expected yield.
- **Negative regression:** A variety id belonging to `sunflower` (oilseed) is rejected for a `sunflower_flowers` plant order.

## F-09-04 — No seed-count/population representation for flower or plug rates
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/seed-populations.ts:68-86` (`SEED_COUNT_ROWS`), `:203-221` (`seedRateSeedsPerAcre`), `:268-281` (`assertSeedPopulations`).
- **Why it matters:** Flower population works only because the seed rates happen to be `seeds/ac`. There is no seeds-per-tray row for plugs and no lb/ac count for flower seed, so any future flower rate in another unit makes `seedRateSeedsPerAce` return `null` and the loader throws. The "50-cell tray establishes 50 plants" claim exists only in a product note, not as population data.
- **Exact fix:** Add `SEED_COUNT_ROWS` entries for `cut_flowers`/`sunflower_flowers` and a plug-tray row (`cellsPerTray`, `plantsPerCell`) consumed by `seedPopulationForCrop`.
- **Positive regression:** A flower seed rate expressed in `lb/ac` still resolves to an accepted population inside the band.
- **Negative regression:** A plug tray whose cells × plantsPerCell falls outside the band fails `assertSeedPopulations` with a clear error.

## F-09-05 — Population band is display-only for flowers
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/seed-populations.ts:229-265`; `src/farmbench/engine/crop-completion.ts:1031-1034` (only canola consumes `finalStandSeedsPerAcre` as `targetPlantsPerAcre`).
- **Why it matters:** The band is a guardrail but not a persisted stand input for flowers; the actual population comes from `seedUnits/(rate·acres)`. This is defensible but means the published band cannot correct an out-of-band order at planting.
- **Exact fix:** Feed `seedPopulationForCrop(crop).finalStandSeedsPerAcre` into `createCropStand.targetPlantsPerAcre` for all crops (not just canola), or document that the band is lint-only.
- **Positive regression:** An in-band flower order yields a stand whose target population equals the catalog final stand.
- **Negative regression:** An order with a population factor far below the band is flagged at planting.

## F-09-06 — Saved-seed discount and relicensing have no hybrid/no-save guard
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/input-market.ts:303` (`SAVED_SEED_PRICE_SHARE`), `:573` (`traitLicensed` default), `:824-831` (applies to any seed order); `:528-530` (`relicenseSeedLot`); `src/farmbench/tools/registry/inputs.ts:540-599`.
- **Why it matters:** F1 flower hybrids can be saved at 30% of list and relicensed with a generic stewardship fine, bypassing most seed expense and the plug/seed identity. There is no flower-specific no-save rule.
- **Exact fix:** Add a per-crop/per-variety `savable` flag (false for hybrid flower varieties) enforced in `placeInputOrder` and `relicenseSeedLot`, with a specific `SAVED_SEED_NOT_PERMITTED` code.
- **Positive regression:** Saving an open-pollinated crop still applies the 30% share and relicensing clears the flag.
- **Negative regression:** Requesting saved seed for a protected flower hybrid is refused non-destructively.

## F-09-07 — Prompt premise stale: flower crops/SKUs are present
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/schemas.ts:59-60`; `catalog/data/products/seed.json:245-308`.
- **Why it matters:** The prompt body says no flower crops or SKUs exist; current source has both. Recorded so the finding is not re-reported as open.
- **Exact fix:** Update the prompt text; no source change.
- **Positive regression:** n/a.
- **Negative regression:** n/a.
