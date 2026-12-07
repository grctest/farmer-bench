# Stage 1: Catalog identity

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Catalog row | `diesel`, fuel, 120c/L, index `diesel` | `catalog/data/products/fuel.json:5-21` | source-verified |
| Quote adjustments | yard delivery 15c/L, elevator pump 20c/L | `fuel.json:12-15` | source-verified |
| Shared quote | catalog base → shock multiplier → macro coupling | `engine/machinery.ts:1329-1360` | source-verified |
| Fallback base | 120c/L when catalog absent | `engine/fuel-pricing.ts:21,52`; `machinery.ts:1330-1336` | source-verified |
| Caller price | no refuel/delivery tool accepts a per-litre price | `tools/registry/machinery-logistics.ts:785-804,1186-1188` | source-verified |

The diesel row loads with its published price and tier bands come from `FUEL_BULK_DISCOUNT_TIERS` (`fuel-pricing.ts:14-18`). Every refuel and delivery path derives the per-litre price from the catalog quote; the tool schema has no price argument.

**Stage 1 verdict: Fully functional.**
