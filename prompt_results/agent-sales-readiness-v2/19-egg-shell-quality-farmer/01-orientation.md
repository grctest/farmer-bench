# 01 — Orientation: what the agent can see before marketing eggs

Docs: `lat.md/livestock.md#Poultry lifecycle and hatchery`, `lat.md/community-welfare.md#Housing and pasture`.
Source: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts` (eggLay block), `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, `src/farmbench/tools/registry/housing.ts#get_herd_guide`, `src/farmbench/engine/poultry.ts#poultryNextActions`.

## What works

- `buildObservation` publishes a layer herd's `eggLay` block (runtime, seed 1): `uncollectedEggs`, `unit: 'egg'`, `saleUnit: 'dozen'`, `layingHead`, `layMultiplier`, `eggsPerHenPerDay`, `eggPremiumMultiplier`, `housingKind`, `housingGradeLabel`, `enablingTool: 'perform_species_chore action=collect_eggs'`.
- The shell-quality percentage is exposed on the flock: `herds[].poultryBatches[].shellQualityPct` (and the `herds[].detail.poultryBatches` copy). Runtime after `manage_poultry action=register`: `shellQualityPct: 100`.
- `herds[].flock` shows `registered`, `photoperiodHours`, `stimulatoryHours: 14`, `daysToMolt`, `moltRecoveryRemaining`, `enablingTool: manage_poultry action=molt`.
- `get_herd_guide` returns every `HOUSING_GUIDE_MATRIX` row including `eggPremiumMultiplier` (freerange 1.12, pasture 1, confinement 1) and `gradeLabel` — the agent can read the guide terms.
- `poultryNextActions` (merged into observation) publishes a collect hint at `productUnits >= 12` with `enablingTool: manage_livestock action=collect`.

## What is broken or missing for an agent

- **No egg sale terms are observable.** `sales.saleableLots` is built from `[...state.inventory].sort(byId).slice(0, 4)` (`SALES_SLICE_LIMIT`). The opening inventory already occupies `L-001..L-004`, and a collected egg lot id `LIV-H-001-…` sorts after them, so an egg lot never appears in the sale slice. Runtime after a real collect: `hasEggLot: false`, `count: 1` (diesel only, `basePriceCentsPerUnit: 0`, `netQuoteCentsPerUnit: 1`, `enablingTool: 'sell_spot'`).
- **Even if the lot surfaced, its quote is wrong.** `buildSalesObservationSlices` reads `state.market.pricesCents[lot.productId]`; the market is seeded only from `catalog.crops` in `scenario.ts` (`marketBasePrices` loop), so `eggs` has no market quote → base 0 → the `Math.max(1, …)` clamp publishes 1 c/egg (a dozen would be 12 c instead of 320 c/dozen).
- **Wrong enabling tool.** Every lot row in `sales.saleableLots` advertises `enablingTool: 'sell_spot'`; eggs are sold through `sell_product`.
- **`eggLay` has no shell-quality or price fields.** The published `eggLay` block carries the housing premium but not `shellQualityPct`, not the grade outcome, and not the expected cents/dozen. To connect shell quality to price the agent must join `herds[].poultryBatches[].shellQualityPct` with the catalog's 320 c/dozen base itself.
- **The advertised collection tool disagrees with the tool text.** The eggLay `enablingTool` is `perform_species_chore action=collect_eggs`, whose description says "counting only, no saleable lot" — but the handler (`species-husbandry.ts#performSpeciesChore`) does mint a saleable `EGG-CHORE-…` lot (runtime: 48 eggs, grade A, then `sell_product` OK for 1,330 c). Conversely `manage_livestock action=collect` is also live and handled by `poultryNextActions`.
- **No `shellQualityPct` in the shipped observation type** (`observe.ts` `eggLay` interface omits it and `PoultryBatchView` only carries it from the herd batch projection), so an agent relying on the typed `eggLay` contract cannot discover it.
- **Schema reachability:** `src/farmbench/tools/input-schema-fallbacks.*` closes `sell_product`'s argument surface (`product`, `product_id`, `qty`, `quantity`, `channel`, …), so the sale command itself is callable; what is missing is the *terms* (price, grade outcome, premium, buyer) on the observation side, not the call schema.

## Fixes

1. In `observe-views.ts#buildSalesObservationSlices`, branch for livestock-product lots (`productId === 'eggs'` and other livestock products): compute base from the catalog `base_price`, use `eggShellQualityMultiplier × eggHousingPremiumMultiplier` in the quote, and set `enablingTool: 'sell_product'`. Do not let the opening inventory crowd livestock lots out of the slice.
2. Add `shellQualityPct`, `grade` and `expectedPriceCentsPerDozen` to the `eggLay` observation block, sourced from the herd's laying batch and the catalog base.
3. In the `perform_species_chore` description, remove "no saleable lot" (it does mint one), or make the chore counting-only if that was intended; either way align with the `eggLay` enabling tool.
4. Enforce monotonicity in `sales.saleableLots` selection (e.g. reserve slots for livestock products or sort by product priority) so egg lots are never hidden.
