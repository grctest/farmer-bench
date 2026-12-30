# Byproduct path

## Scope

`sellLivestockProduct` byproducts: is there a live byproduct sale, or does it
no-op?

## Answer: not through `sellLivestockProduct`; there is a live `sell_bulk_lot` path

- `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:481`)
  is the handler behind the `sell_product` tool for category `livestock`.
  There is **no byproduct branch** in it: the only byproduct code is the
  `lotSettlementGuard` → `byproductSaleGate` **blocker** (it refuses seed and
  digestate, it never enables a sale).
- Probe seed 1: `sell_product {product: 'manure', qty: 10}` →
  `INVALID_SALE` "catalogued livestock product has no source species mapping".
  `manure` is a catalog `livestock` product but `isMappedLivestockProduct`
  (`registry-livestock-sales.ts:203`) has no species for it, so the outlet
  refuses. `sell_product {product: 'straw'}` → `NOT_FOUND` (there is no `straw`
  product; the lot is `straw-bedding`).
- The live byproduct sale path is **`sell_bulk_lot`**
  (`src/farmbench/tools/registry/manure.ts:48`, tool at line 957):
  - `sell_bulk_lot {inventoryLotId: L-MANURE, qty: 10}` → `OK`,
    `revenueCents: 20` (catalog 2¢/kg).
  - `sell_bulk_lot {inventoryLotId: L-003 (straw-bedding), qty: 10}` → `OK`,
    `revenueCents: 120` (12¢/kg).
  It requires `product.category === 'feed' || base_price.unit === 'kg'`,
  debits the inventory lot pro-rata, posts `cash` debit / `other_income` credit,
  ignores caller price, and checks the lien guard.

## Defects

1. **The prompt's `sellLivestockProduct` byproduct branch is a dead end.**
   `sell_product` can never sell `manure` (or any catalog livestock byproduct
   with no source species). Fix: either map `manure` as an explicit
   non-animal livestock product in `NON_ANIMAL_LIVESTOCK_PRODUCTS`
   (`registry-livestock-sales.ts:195`) and add a kg quantity path, or remove
   the "byproduct" wording from the `sell_product` description.
2. **`sell_bulk_lot` is not surfaced as the byproduct outlet.** `byproductSaleGate`
   returns `sellable: true` for `manure`/`straw-bedding`, but the observation
   has no `byproduct` opportunity and `sell_bulk_lot` is not named in any
   enablingTool field.
3. `BYPRODUCT-` product ids are recognised by the `sell_forage_byproduct`
   availability check (`profit-opportunities.ts`) but no engine path mints a
   `BYPRODUCT-*` product, so that branch is dead.

