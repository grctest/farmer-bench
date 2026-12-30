# Stage 3 — Ordering, quote, lead time and deposit

## Scope

Verify the quote chain (`supplierQuotedUnitPriceCents`, `macroAdjustedUnitPriceCents`,
`supplierRequiresCashOnDelivery`, `bulkDiscountCents`), the seed deposit
(`SEED_ORDER_DEPOSIT_PCT`, `seedOrderDepositCents`), the lead-time path
(`inputDeliveryEtaTick`, `deliverDueInputOrders`), and constraints (`INPUT_STOCK_CAPS`,
`supplierConstrainedQuantity`, `inputAvailability`) for flower seed and plug SKUs.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`), action `order_input`, phase `M/A/E`, domain `inputs`; schema via `inputActionSchema` |
| Reachable | PASS | no `available` predicate; `order_input` is admitted for any agent |
| Catalog quote source | PASS | quote starts from `product.base_price.amount_cents` (`placeInputOrder` line 648); `macroAdjustedUnitPriceCents` passes through when `price_index: null`; shock/standing/bulk applied in order |
| Deposit | PASS (seed) / inconsistent (plug) | `seedOrderDepositCents` (line 313) uses `category === 'seed'`, so plugs report a deposit; `cancelInputOrder` (line 420) uses `isSeedProductId`, which excludes plugs → full refund (FLW-04) |
| Deposit debited once | PASS | `placeInputOrder` posts one `prepaid_expenses` debit / `cash` credit for the full order total at line 920; deposit is a reported share of that total, not a second debit |
| Lead time | PASS | `coop_standard` delivery `next_morning` → `leadDays = 1`; `dueDay = day + 1`; `inputDeliveryEtaTick` = `yearIndex*TICKS + (dueDay-1)*PHASES`; `deliverDueInputOrders` (line 1049) runs from `market-system.ts:1008` on the morning phase |
| Stock / availability | PASS | `INPUT_STOCK_CAPS.seed = 20_000_000`; `inputAvailability` applies `0.8 + 0.2×(score/100)` (neutral 0.9) and `supplierConstrainedQuantity` / shock rationing reduce the fill; partial fill is reported `PARTIAL_FILL` plus an ETA notice |
| COD | PASS | `supplierRequiresCashOnDelivery` is called in `inputs.ts:391`; `INSUFFICIENT_FUNDS` becomes `COD_REQUIRED` when the C/D rating rule applies |
| Duplicate callers | PASS | one registration for `order_input`; no shadow alias |
| Idempotency | PARTIAL | no explicit idempotency key on `order_input`; a retry creates a second order (two deposits, two prepaids) |

## Trace

1. `inputs.ts` `order_input.invoke`: read `productId`, resolve product → supplier
   (`coop_standard` for all four flower SKUs) → apply variety id if supplied.
2. `src/farmbench/engine/input-market.ts#placeInputOrder`:
   - rejects non-integer/non-positive quantity; checks supplier category;
   - `refugeOrderGate` for `category: 'seed'` (no program requirement for the four
     flower SKUs → `OK`, `required: false`);
   - `provisionalGross`, tier lookup (`bulk_discounts`: 10/25/50 units at 4/7/10%);
   - stock cap + persisted stock + `inputAvailability` → `stocked`; seeded strike
     (supplier `strike_exposure: false` for `coop_standard`);
   - `macroAdjustedUnitPriceCents` (null index → unchanged);
   - `supplierQuotedUnitPriceCents` on seeded shock; standing price multiplier;
   - `bulkDiscountCents`; `savedSeedOrder` → `SAVED_SEED_PRICE_SHARE` (3) applies to flower
     seed (FLW-03);
   - `state.finance.cashCents < costCents` → `INSUFFICIENT_FUNDS` (non-destructive);
   - order id, `mintOrderedSeedLot` (category `seed`), scheduled `input_delivery` with
     `seedLot`, ledger `prepaid_expenses` debit / `cash` credit.
3. Return: `depositCents = seedOrderDepositCents(costCents, product.category)`,
   `fulfilledQuantity`, `requestedQuantity`, `etaTick`.
4. `src/farmbench/engine/market-system.ts:1008` → `deliverDueInputOrders` posts
   `inventory` debit / `prepaid_expenses` credit and moves the lot to `state.inventory`.
5. Cash reconciliation: `inputOrdersInTransitCents` sums scheduled `input_delivery`
   `amountCents` and equals the prepaid balance for those orders.

## Arithmetic (source-verified, no runtime)

- `seed-cut_flowers` 1 ac: 45,000 seeds × 8 c = 360,000 c; bulk tier ≥50 = 10% →
  **324,000 c** ($3,240); neutral availability short-fills to 90% unless quantity is
  adjusted; deposit report = 10% = 32,400 c.
- `seed-sunflower_flowers` 1 ac: 18,000 × 12 c = 216,000 c; 10% bulk → **194,400 c**.
- `plug-cut_flowers`: 45 c/cell (50-cell tray = 2,250 c); 10% bulk applies at ≥50 cells.
- `plug-sunflower_flowers`: 60 c/cell.

## Findings

- **FLW-04** — plug orders report a deposit from category but cannot forfeit it on cancel
  (`isSeedProductId` false).
- **FLW-03** — `savedSeed: true` applies to flower hybrid seed at 30% of list (FLW-03).
- **FLW-10 (Low)** — `order_input` has no idempotency key; a repeated call creates a new
  order and another prepaid debit.
- **FLW-11 (Info)** — the neutral supplier standing factor caps an order at 90% of the
  requested quantity (`inputAvailability`), which is intentional per the source comment but
  means an agent must re-order the shortfall to reach the full rate.

## Fixes

- Reuse one `isSeedOrPlugProductId` predicate for deposit and restarting-fee decisions.
- Add an optional `idempotencyKey` to `order_input` and persist `PO` ids by key.
- Add a `saved_seed_allowed` catalog flag and reject saved seed for flower/hybrid SKUs.

## Regression scenarios

- Positive: ordering 45,000 `seed-cut_flowers` debits one prepaid entry, returns an ETA,
  and lands an inventory lot the next morning; cancelling before delivery forfeits the
  deposit share.
- Negative: ordering with insufficient cash returns `INSUFFICIENT_FUNDS` (or `COD_REQUIRED`)
  with no ledger post and no scheduled order; ordering an unknown SKU returns `UNKNOWN_ID`.

## Status

- Evidence class: **source-verified**
- Runtime probe: not performed
- Outcome: **Fully functional for seed SKUs; plug deposit/cancel inconsistent**
