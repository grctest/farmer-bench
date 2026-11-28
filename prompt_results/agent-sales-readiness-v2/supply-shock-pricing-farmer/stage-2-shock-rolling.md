# Stage 2 — Shock rolling — supply-shock-pricing farmer

**Status: WORKS on a live caller; the sample space is input-side only.**

## What works
- `rollSupplyShocks` (`engine/supply-shocks.ts:216-234`) draws per-definition on the `supply.shocks` stream keyed by absolute day; `advanceSupplyShocks` (`:257-327`) rolls once per year, creates records, expires old ones and revalidates exposure.
- `createSupplyShockSystem` (`supply-shocks.ts:330-...`) is the live TickSystem, wired at `engine/systems.ts:110` with definitions from the catalog. (**source-verified**)
- The catalog `catalog/data/supply-shocks/shocks.json` is loaded and consumed: its definitions are passed from the catalog into the live system. (**source-verified**)

## Broken / missing
- The catalog contains only `fuel`, `fertilizer`, `parts`, `grid`, `bridge`, `broadband` shocks with `affected_product_categories` drawn from input product categories. There is no output-commodity shock definition, so no sale price can ever be re-quoted by a supply shock. This is the named suspect seam and it is confirmed. (**source-verified** + **runtime-probed**: `supplyShockPriceMultiplier([fertRecord], 'output_commodity') → 1`.)
- Seed 1 day 1 rolls nothing (see stage 1). (**runtime-probed**)

## Fix
- Add an output-commodity shock category plus a product/crop mapping and feed its multiplier into `spotQuoteForLot`; keep the input-only lanes intact.
- Add catalog validation that a shock category maps to at least one product or crop.

## Evidence
- Caller chain: `engine/systems.ts#createSupplyShockSystem` → `engine/supply-shocks.ts#advanceSupplyShocks` → `#rollSupplyShocks` → `#createSupplyShockRecord`.
- Design anchor: `lat.md/events-markets.md#Markets and risks#Supply shocks and competitors`.
