# Stage 4 — Purchased input

The electricity catalog row still describes a buy-only input with no sale counterpart — and, as in v1, it is not actually purchasable through the public tool surface and its price is not read at runtime. The export tariff is a separate module constant, so catalog provenance for power remains cosmetic.

## What works

- `src/farmbench/catalog/data/products/utility.json:5-16` defines an `electricity` product with `base_price` 12c/kWh, `category: utility`, `supplier_id: null` and provenance metadata. [[lat.md/catalog-domains#Products, markets, and finance]]
- `INPUT_STOCK_CAPS` includes `utility: 1_000_000` (`src/farmbench/engine/input-market.ts:252`), so the category is recognized in the input-market model.
- `order_input` validates that a supplier offers the product category (`input-market.ts:507-517`), so a future `utility` supplier policy would make the row orderable without reworking the order path.

## What is broken or missing for an AI agent

- **F-02:** no `supplier_policies` entry in `src/farmbench/catalog/data/products/manifest.json:46+` lists `utility`, so `order_input electricity` cannot succeed — there is no buyable electricity product on the public surface.
- No runtime code reads the row's `base_price`; the actual settlement price is the duplicated literal `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`src/farmbench/engine/water-rights.ts:57-58,441`).
- No sale/credit catalog counterpart exists: export uses `POWER_EXPORT_CENTS_PER_KWH = 8` (`src/farmbench/engine/power-system.ts:35`), unrelated to the catalog. [[lat.md/events-markets#Markets and prices]]

## How to fix

1. Add a `utility` supplier policy and a real `order_input`/stock/cash path consumed by irrigation, or document the row as a non-transactable anchor.
2. Route `irrigationEnergyCostCents` and the export tariff through the catalog/calibration registry so the buy/sell spread is auditable.
3. Add a catalog test that the published anchor equals the settlement price.

## Evidence

`src/farmbench/catalog/data/products/utility.json:1-16`; `src/farmbench/catalog/data/products/manifest.json:46+`; `src/farmbench/engine/input-market.ts:507-517`; `src/farmbench/engine/water-rights.ts:57-58,441`; `src/farmbench/engine/power-system.ts:35`. Probe unavailable (EIO), see F-10.
