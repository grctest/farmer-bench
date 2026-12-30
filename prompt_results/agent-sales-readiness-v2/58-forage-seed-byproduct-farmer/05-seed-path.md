# Seed path

## Scope

`seedOrderDepositCents`: is seed buy-only, and is there any tool that sells seed?

## Answer: seed is buy-only; no sell path exists (runtime-probed + source-verified)

- `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts`) is called from
  exactly one live caller: the `order_input` order path at
  `input-market.ts:1010` (`depositCents: seedOrderDepositCents(costCents, product.category)`).
  It returns 10% of a `category === 'seed'` order (`SEED_ORDER_DEPOSIT_PCT`),
  i.e. a cost inside the prepaid order total — never a revenue leg.
- No tool sells seed. Registry scan for `*seed*` tools returned only
  `get_seed_population_guide` and `relicense_seed` (the latter charges a
  stewardship fine to clear a licence breach, not a sale).
- Probe seed 1 with a `seed-corn` lot in inventory:
  - `sell_forage {product: 'seed-corn'}` → `VALIDATION_ERROR`
    `"product must be hay or silage"`.
  - `sell_product {product: 'seed-corn'}` → `NOT_FOUND` (catalog category is
    `seed`, not `livestock`).
  - `sell_bulk_lot {inventoryLotId: L-SEED}` → `NOT_FOUND` (product not `feed`,
    unit `seeds` ≠ `kg`).
  - `byproductSaleGate('seed-corn')` → `NOT_SELLABLE`,
    reason "seed is an input lot, not a marketable harvest lot",
    `enablingTool: order_input`. This gate runs in `lotSettlementGuard`
    (`src/farmbench/tools/settlement-guard.ts`), which every secondary outlet
    calls (`sell_product`, `sell_forage`, `sell_spot`, `sell_direct`, …).
- So seed is correctly buy-only: there is no phantom seed revenue path.

## Defect

- The `sell_forage_byproduct` profit opportunity
  (`src/farmbench/engine/profit-opportunities.ts`, label
  "Sell forage, seed or a marketable byproduct", `tool: sell_forage`) is
  advertised when a seed lot is present (`lot.seedLotId !== undefined ||
  lot.productId.startsWith('SEED-')`), and points at `sell_forage`, which
  rejects seed with `VALIDATION_ERROR`. The label promises a sale the tool
  cannot settle. Fix: drop seed from the `sell_forage_byproduct` availability
  condition (or rename the lever) so the agent is not sent to a guaranteed
  rejection.

