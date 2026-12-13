# Stage 4 - Purchased input: is the electricity catalog row buy-only, and can it ever be bought or sold?

## What the docs intend

`lat.md/catalog-domains.md` lists utility products in the catalog domain; `lat.md/enterprise-economics.md` treats power as a metered authority. The prompt lens asks whether electricity is a purchased input with no grid-export counterpart.

## What the source shows

`src/farmbench/catalog/data/products/utility.json` has one product: `electricity`, `base_price` 12 cents/kWh, `price_index: null`, `supplier_id: null`, provenance confidence `low`. It carries no sale/credit counterpart.

Purchase path: `order_input` (`tools/registry/inputs.ts:158`) looks the product up in the catalog, then resolves a supplier:

```
const supplierId = stringArgAny(input, 'supplier', 'supplier_id') || product.supplier_id;
const supplier = context?.catalog?.products.supplier_policies.find(c => c.id === supplierId);
if (supplier === undefined) return { state, code: 'UNKNOWN_ID', data: { supplierId } };
```

`manifest.json` `supplier_policies` covers seed, fertilizer, crop protection, feed, bee supply, bedding, housing, soil amendment (and chemical dealer etc.) - **no utility category and no utility supplier**. With `supplier_id: null`, `order_input` for electricity returns `UNKNOWN_ID`; the only way to buy it is to pass an unrelated supplier id (e.g. `coop_standard`), because the handler does not check that the supplier covers the product category.

Consumption path: none. Irrigation does not consume electricity inventory; `applyIrrigateCompletion` (`water-rights.ts:1866-1876`) prices pumping from the water right's `energyCostCentsPerKwh` (fixed at water-right purchase, `tools/registry/water.ts:452-493`) and posts the expense directly (`water-rights.ts:2023`).

Sale path: none for inventory. `sell_power_export` sells metered kWh from the power seam, not catalog lots; `sell_product`/`sell_direct` handle commodity lots, and no tool lists electricity as a sellable product.

## Assessment

The electricity row is effectively stranded: not orderable through a legitimate supplier, not consumed, not sellable. An agent that buys it (by naming a foreign supplier) only ties up cash in dead inventory. This is finding F1. The buy-only premise is true, but the row is also unusable as an input, which is worse than buy-only.

Runtime status: not re-probed.
