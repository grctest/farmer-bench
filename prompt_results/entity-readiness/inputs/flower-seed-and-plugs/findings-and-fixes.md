# Findings and fixes — flower seed and plugs

All findings are source-derived under seed 42 / current ruleset / standard diversified farm / 365 days; runtime is not re-probed.

## F-09-01 (High, corrected) — Plug SKUs are catalog-only and cannot feed a plant order
- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/data/products/seed.json:277-308` (`plug-cut_flowers`, `plug-sunflower_flowers`, unit `cell`); `src/farmbench/engine/input-market.ts:516-522` (`isSeedProductId`), `:1371-1373` (`seedProductIdForCrop`), `:1376-1389` (`seedLotsForPlantOrder`); `src/farmbench/tools/registry-work-order-planting.ts:1098-1111` (whole-field lot identity check).
- **Why it matters:** The plug SKUs are advertised as distinct flower products with a 50-cell tray, but `seedProductIdForCrop` only ever yields `seed-<crop>`, so a plug lot is never matched by a plant order through the normal unit/product path. No code converts the product unit `cell` into `plants` or `seeds` (`cell` occurs only in transplant-cell counts and unrelated grid/somatic-cell contexts), so plugs cannot establish a stand at their documented population. A paid-for plug order becomes stranded inventory.
- **Correction (enhancement pass):** The original caveat "unless the caller passes the raw lot id" is only true for the zoned planting handler (see NEW-01). The whole-field `plant` handler rejects an explicitly named lot whose `productId` is not `seed-<crop>` or `seed-<crop>::<variety>` at `registry-work-order-planting.ts:1098-1111`, so a plug lot cannot feed that path even by id. Also, `SeedPlantOrderRequest` already carries `seedUnit` (`input-market.ts:1333-1340`), supplied at `registry-work-order-planting.ts:1512` and `:2092`; that part of the fix is already implemented. No tray→plants conversion exists.
- **Exact fix:** Add a plug/transplant identity path: either map `plug-<crop>` into `seedLotsForPlantOrder` with a tray→plants conversion (cells × plantsPerCell), or route plugs through the existing `TRANSPLANT_CROPS` nursery path (`engine/transplants.ts:18-67`, which already lists both flower crops at `:51-66`) and remove the standalone `plug-*` SKUs. In `input-market.ts`, extend `isSeedProductId` to recognize `plug-` and convert a `cell` lot, never compare it 1:1 to `seeds`.
- **Positive regression:** Order 50-cell cut-flower plugs, plant them on a field, and assert the stand's population equals cells × plantsPerCell and the lot is consumed once.
- **Negative regression:** Order a `plug-cut_flowers` lot and attempt to plant `sunflower_flowers`; assert `INSUFFICIENT_INVENTORY` and that no seed is consumed.

## F-09-02 — `isSeedProductId` prefix heuristic splits seed vs plug economics
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/input-market.ts:516-522`, used at `:419-421` (cancel restock fee) and `src/farmbench/engine/diversified-enterprises.ts:310` (`byproductSaleGate`).
- **Why it matters:** A plug order is `category: seed` but not `isSeedProductId`, so cancelling it refunds in full (no restocking fee / deposit forfeit) while a seed order of the same category forfeits the deposit. Two SKUs of one category settle differently. `byproductSaleGate` also lets a plug lot through as a "marketable harvest lot" while a seed lot is rejected, so plug inventory has a sale path that seed inventory does not.
- **Re-verified:** `input-market.ts:419-421,516-522`; `diversified-enterprises.ts:303-327` (source-verified).
- **Exact fix:** Replace the string heuristic with a catalog-derived predicate (`product.category === 'seed'`) or add `plug-` to `isSeedProductId`; make `cancelInputOrder` read the product category from the scheduled item rather than the id string.
- **Positive regression:** Cancel a `plug-cut_flowers` order and assert the restocking fee equals `SEED_ORDER_DEPOSIT_PCT` of the order, matching a `seed-cut_flowers` cancellation.
- **Negative regression:** Cancel a non-seed input order and assert full refund with zero fee.

## F-09-03 (High -> Medium) — Flower variety rows exist in catalog data but not in the engine variant list
- **Severity: Medium** (re-graded: the variety capability is partly wired through the catalog, so it is not dead)
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/data/varieties/varieties.json:94-133` vs `src/farmbench/engine/varieties.ts:30-186,190-192`; consumed at `src/farmbench/tools/registry-work-order-planting.ts:67-73,694-708,1785-1795,1651-1658`.
- **Why it matters:** The catalog publishes four flower varieties, but the engine `VARIETIES` array stops at canola. `varietiesForCrop('cut_flowers')` returns `[]`, so engine variety ranking (`rankVarieties`, cold-tolerance in `plantingSeedbedAssessment` at `:1788-1795`) has nothing for flowers. However, the plant handler accepts a catalog variety id (`:694-708`) and applies its seed-cost premium (`:1035-1043`), and `rankVarietiesCanonical` ranks catalog varieties in the response (`:1651-1658`). The gap is the engine list, not the whole capability.
- **Correction (enhancement pass):** Original text said a plant order "cannot select" a flower variety and that the premium is "never applied"; current source selects catalog varieties and applies `varietySeedCostCentsPerAcre`, so the finding is narrowed to the engine `VARIETIES`/`rankVarieties` path.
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
- **Re-verified:** `seed-populations.ts:68-86,203-221,268-281` (source-verified).

## F-09-05 — Population band is display-only for flowers
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/seed-populations.ts:229-265`; `src/farmbench/engine/crop-completion.ts:1031-1034` (only canola consumes `finalStandSeedsPerAcre` as `targetPlantsPerAcre`).
- **Why it matters:** The band is a guardrail but not a persisted stand input for flowers; the actual population comes from `seedUnits/(rate·acres)`. This is defensible but means the published band cannot correct an out-of-band order at planting.
- **Exact fix:** Feed `seedPopulationForCrop(crop).finalStandSeedsPerAcre` into `createCropStand.targetPlantsPerAcre` for all crops (not just canola), or document that the band is lint-only.
- **Positive regression:** An in-band flower order yields a stand whose target population equals the catalog final stand.
- **Negative regression:** An order with a population factor far below the band is flagged at planting.
- **Re-verified:** `seed-populations.ts:229-265`; `crop-completion.ts:1031-1034,1120-1123`; band warning at `registry-work-order-planting.ts:1004-1013` (source-verified). A caller-supplied `targetPopulationPerAcre` is persisted for any crop (`crop-completion.ts:1120`), so the band is not strictly display-only, but flowers get no default from it.

## F-09-06 — Saved-seed discount and relicensing have no hybrid/no-save guard
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/input-market.ts:303` (`SAVED_SEED_PRICE_SHARE`), `:573` (`traitLicensed` default), `:824-831` (applies to any seed order); `:528-530` (`relicenseSeedLot`); `src/farmbench/tools/registry/inputs.ts:540-599`.
- **Why it matters:** F1 flower hybrids can be saved at 30% of list and relicensed with a generic stewardship fine, bypassing most seed expense and the plug/seed identity. There is no flower-specific no-save rule.
- **Exact fix:** Add a per-crop/per-variety `savable` flag (false for hybrid flower varieties) enforced in `placeInputOrder` and `relicenseSeedLot`, with a specific `SAVED_SEED_NOT_PERMITTED` code.
- **Positive regression:** Saving an open-pollinated crop still applies the 30% share and relicensing clears the flag.
- **Negative regression:** Requesting saved seed for a protected flower hybrid is refused non-destructively.
- **Re-verified:** `input-market.ts:303,573,824-831`; `tools/registry/inputs.ts:540-599` (source-verified).

## F-09-07 — Prompt premise stale: flower crops/SKUs are present
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/schemas.ts:59-60`; `catalog/data/products/seed.json:245-308`.
- **Why it matters:** The prompt body says no flower crops or SKUs exist; current source has both. Recorded so the finding is not re-reported as open.
- **Exact fix:** Update the prompt text; no source change.
- **Positive regression:** n/a.
- **Negative regression:** n/a.
- **Re-verified:** `catalog/schemas.ts:43-68`; `catalog/data/products/seed.json:245-308` (source-verified).

## New findings (enhancement pass)

## NEW-01 — Zoned planting accepts an arbitrary named seed lot with no crop-identity or unit check
- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry-work-order-planting.ts:2064-2066` (caller `seedLotId` copied into the plant effect), `:2088-2102` (seed request + `requireSeedInventoryForPlantOrder`, no lot identity check), `:2119-2128` (`consumeSeedInventoryForPlantOrder` actually consumes it); `src/farmbench/engine/input-market.ts:1383` (`seedLotsForPlantOrder`: `if (request.seedLotId !== undefined) return lot.id === request.seedLotId;` skips product-id and unit checks).
- **Why it matters:** The whole-field `plant` handler validates a named lot against `seed-<crop>` at `registry-work-order-planting.ts:1098-1111`, but the zoned planting handler has no equivalent block. A caller can name a `plug-cut_flowers` lot (unit `cell`) or a `seed-sunflower` oilseed lot when planting `sunflower_flowers`; the gate and the once-only consumption accept it, the `cell`/`seed` quantities are compared 1:1, and the planted stand's seed expense is taken from the wrong lot. This is the planting-identity bypass the original report attributed generically to the engine helper, now located on a public path.
- **Exact fix:** In the zoned handler, before building `seedRequest`, apply the same `lot.productId === seed-<crop>` / `seed-<crop>::<variety>` and unit-compatibility check used at `:1098-1111`; return `VALIDATION_ERROR` with `enablingTool: order_input` when the named lot does not match. Additionally harden `seedLotsForPlantOrder` so a named lot must still pass the product-id and unit predicates.
- **Positive regression:** Plant `sunflower_flowers` by zones with a valid `seed-sunflower_flowers` lot id; the order is bound and exactly that lot is consumed.
- **Negative regression:** Plant `sunflower_flowers` by zones with a `seed-sunflower` oilseed lot id (or a `plug-cut_flowers` lot id); assert `VALIDATION_ERROR`, no work order, and no inventory consumed.

## Enhancement pass summary

- F-09-01: Corrected, High kept; fixed the raw-lot-id caveat and noted `SeedPlantOrderRequest.seedUnit` already exists.
- F-09-02: Confirmed, Medium kept; scope expanded to `byproductSaleGate` treating plug lots as sellable.
- F-09-03: Corrected, High -> Medium; catalog variety selection and premium are wired, engine ranking is not.
- F-09-04: Confirmed, Medium kept (`SEED_COUNT_ROWS` still has no flower/plug rows).
- F-09-05: Confirmed, Low kept; band is a caller-limited input plus warning, not a persisted default for flowers.
- F-09-06: Confirmed, Medium kept; no hybrid/no-save guard for flower seed.
- F-09-07: Confirmed, Low kept; prompt premise still stale.
- NEW-01: New High; zoned planting named-lot identity bypass.
- Counts: confirmed 5, corrected 2, invalidated 0, new 1.
