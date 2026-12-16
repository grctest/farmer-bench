# Stage 4 - Purchased input

- Status: **dead/missing** as a live purchase path.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/catalog/data/products/utility.json` (electricity row), `src/farmbench/engine/input-market.ts#placeInputOrder`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`.

## What works

The catalog does contain one `utility` product: `id: electricity`, `base_price 12 cents/kWh`, `price_index: null`, `supplier_id: null`, provenance `13 §3 additional operational anchors`, confidence `low`. It is deliberately buy-only: there is no electricity sale or credit counterpart in the products catalog.

## What is broken

- `supplier_id` is null, so the product has no supplier policy and cannot be ordered through the input market; no tool exposes an electricity purchase.
- Electricity is nonetheless a real cost in the engine: `utilities` debits are posted by generator fuel, greenhouse climate, pivot pumping and automation maintenance. The catalog row is descriptive, not the authority.
- The 12 c/kWh catalog price is also the implicit tariff the energy settlement reads (`catalogPowerPrices`), so the "input" is really a price constant.

## Fix

Either remove the unreachable product row or give it a supplier and an order path, and document that power costs settle through `utilities`.
