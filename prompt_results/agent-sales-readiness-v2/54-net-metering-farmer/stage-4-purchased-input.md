# Stage 4 — Purchased input and tariff

## Question

Inspect `POWER_BUY_CENTS_PER_KWH` and `catalogPowerPrices`; the `utility`
product category and its electricity row are gone, so confirm the buy tariff is
engine-published and bought power has no sale/credit counterpart.

## Source trace

- `POWER_BUY_CENTS_PER_KWH = 8` and `POWER_EXPORT_CENTS_PER_KWH = 8`
  (`src/farmbench/engine/power-system.ts:72,75`).
- `catalogPowerPrices` (`power-system.ts:84`) accepts only a
  `PowerPriceCatalog` (buy/export cents per kWh) and falls back to the
  published constants; no sale caller can pass a price — the only callers are
  `src/farmbench/engine/diversified-enterprises.ts:440,1164,1227`.
- `POWER_BUY_CENTS_PER_KWH` is used to value the **on-farm contracted share**
  of generated energy (`settleEnergyContracts`, `diversified-enterprises.ts:1186`),
  not to charge a purchase. The farm's actual "buy electricity" cost is the
  water-right pumping tariff:
  `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12`
  (`src/farmbench/engine/water-rights.ts:104`), overridden per right by the
  catalog source's `energy_cost_cents_per_kwh`
  (`src/farmbench/tools/registry/water.ts:107,461,502`), and generator fuel via
  `fuelDeliveryCostCents`.
- Catalog check: `ProductCategorySchema` still allows `'utility'`
  (`src/farmbench/catalog/products.ts:13`), but there is **no**
  `src/farmbench/catalog/data/products/utility.json`, and
  `manifest.json.product_categories` omits it. The directory README still
  lists `utility.json` (`products/README.md:15`).
- `get_input_market` enumerates products from the loaded catalog; `order_input`
  resolves against those products.

## Probe (`--seed 1`)

- `get_input_market`: 73 products, categories
  `[bedding, bee_supply, crop_protection, feed, fertilizer, fuel, housing,
  livestock, seed, soil_amendment]`; `utility` products: `[]`.
- `order_input {productId: 'electricity', quantity: 10}` → `code: NOT_FOUND`,
  `data: { productId: '', rawCode: 'UNKNOWN_ID' }`.
- `get_power_status` always publishes the tariff even with no power seam:
  `exportQuote.tariffCentsPerKwh: 8`, `buyCentsPerKwh: 8`.

## What works

- The buy tariff is engine-published and cannot be supplied by a tool call.
- Bought electricity is cost-only: there is no tool that sells a purchased kWh
  (only metered exported generation), and no code path credits the export meter
  from a purchase.

## What is broken or missing for an agent

- **Stale catalog claim.** `products/README.md:15` documents `utility.json`
  that no longer exists, and `ProductCategorySchema` still admits `'utility'`
  that no loader data can satisfy. An agent that searches the market for an
  electricity input finds a dead category. Low/medium severity (documentation
  + schema drift).
- **Naming confusion.** `POWER_BUY_CENTS_PER_KWH` is documented as a retail
  buy price but is only used as the contracted on-farm energy value; the real
  farm purchase rate is `DEFAULT_ELECTRICITY_CENTS_PER_KWH` (water) or the
  right's catalog tariff. An agent quoting the power-status `buyCentsPerKwh`
  will get the wrong cost estimate for irrigation energy. Low severity.

## Fix

1. Delete `Type.Literal('utility')` from `ProductCategorySchema` (or add a real
   `utility.json` with an `electricity` row if a purchasable input is desired),
   and remove the `utility.json` row from `products/README.md`.
2. Rename or re-document `POWER_BUY_CENTS_PER_KWH` / `PowerPriceCatalog.buyCentsPerKwh`
   as the on-farm contracted-energy value, or publish the irrigation tariff
   alongside it in `get_power_status`.

## Evidence class

`runtime-probed` (`inputMarket`, `electricityOrder`, `openingPowerStatus`) plus
`source-verified` (exact files above).
