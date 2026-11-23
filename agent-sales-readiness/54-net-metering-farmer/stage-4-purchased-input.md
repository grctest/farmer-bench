# Stage 4 — Purchased input

The prompt asks us to inspect `utility.json` electricity and confirm it is buy-only. It is worse than that: the row is **buy-only in intent, unorderable in practice, and unused at runtime**. It has `supplier_id: null`, no supplier policy covers the `utility` category, and no source reads its `base_price` when pumping is billed. The real energy price is a hardcoded constant in `water-rights.ts`. [[lat.md/catalog-domains#Products, markets, and finance]]

## What works

- `src/farmbench/catalog/data/products/utility.json:5-16` declares one product `electricity` (id at `:6`), `category: utility` (`:8`), `base_price 12 cents per kWh` (`:9`), `price_index: null`, `supplier_id: null` (`:11`), with a low-confidence provenance tag. It is the only electricity product in the catalog and has **no sale/credit counterpart** product.
- The catalog row's 12 c/kWh matches the engine's `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`src/farmbench/engine/water-rights.ts:57`), so it is a consistent *anchor* for the documented cost side.

## What is broken or missing for an AI agent

- **Unorderable as a catalog input (F-02).** `order_input` (`inputs.ts:36-57`) resolves `supplierId` from the product's `supplier_id` or an explicit supplier arg; with `null` and no matching supplier it returns `UNKNOWN_ID` (`:55-57`). Even if an agent names a supplier, `placeInputOrder` rejects any product whose category is not in `supplier.product_categories` (`input-market.ts:507-517`), and no policy lists `utility` (`manifest.json:46-...`, categories are seed/fertilizer/crop_protection/feed/fuel/etc.). So "buy electricity as an input" is not actually executable through the public tool surface.
- **Runtime price does not come from the catalog.** `irrigationEnergyCostCents` (`water-rights.ts:416-432`) uses `DEFAULT_ELECTRICITY_CENTS_PER_KWH` (12) or a source-type literal 11/10/12 passed at `:956-961`; Grep across `src/**/*.ts` finds no catalog lookup of `electricity`. The row is decorative reference data, so catalog-driven pricing/provenance claims do not apply to power.
- No buyback/credit product exists, so there is nothing to pair with the purchase even in principle.

## How to fix

- Decide the intent: either (a) add a `utility` supplier policy and a real `order_input` path for electricity (stock, delivery, cash posting) and have `applyIrrigateCompletion` consume that inventory, or (b) document the row as a non-transactable price anchor and point `water-rights.ts` at the catalog value via the calibration registry instead of a duplicated literal.
- If net metering is added, introduce a counterpart `power_export` product/meter with an engine-derived buyback price (F-01), and reject any caller-supplied rate.
- Add a catalog test that asserts the documented price anchor is the value actually used at settlement.

## Evidence

Source-verified: `utility.json:5-16`; `manifest.json:46-...` (no `utility` category); `inputs.ts:36-57`; `input-market.ts:507-517,525`; `water-rights.ts:57,416-432,952-962`. Grep for `electricity` across `src/**/*.ts` finds only `water-rights.ts` constants/uses and `diversified-enterprises.ts` solar-kWh conversion — no catalog read. See [[lat.md/catalog-domains#Products, markets, and finance]] and [[lat.md/tool-catalog#Markets and logistics]]. Probe: no live model provider used.
