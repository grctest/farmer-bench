# Surface 2 - caller floor and grade

Design: `lat.md/design-decisions.md#Gameability resistance` - caller-supplied economics
never mint cash; `lat.md/crops.md#Engine-authoritative settlement` - caller values are
rejected and echoed in `ignoredArgs`.

## Authorities

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (line 221) is the closed list
  of price-like keys that are never read: `priceCents`, `price`, `price_cents`,
  `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`, `valueCents`, `value_cents`,
  `lotValueCents`, `premiumCents`, `premiumCentsPerUnit`, `underlyingPriceCents`,
  `markCents`, `markValueCents`.
- `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` (line 84) is the
  single identity-checked table; `market-sale-paths.ts#GRADE_DISCOUNTS` (line 367) is the
  same object. Runtime probe: `CANONICAL_GRADE_DISCOUNTS === GRADE_DISCOUNTS` is true.
- The grade a sale prices is the persisted lot grade. Flower outlets use
  `persistedFlowerSaleGrade` (`flowers.md#Markets and settlement`); specialty uses the
  lot grade (`markets-specialty.ts:1255-1262`); spot uses `effectiveGradeForLot`.

## Runtime probe (real play session, seed 1)

`play` -> `sell_bulk_lot {inventoryLotId:'L-002', qty:100, priceCentsPerUnit:999999}`:

```json
{"ok":true,"code":"OK","data":{"inventoryLotId":"L-002","productId":"layer-ration",
 "quantityKg":100,"revenueCents":3800,"ignoredArgs":["priceCentsPerUnit"]}}
```

The caller price was echoed, not applied: 100 kg x 38 c/kg catalog price = 3,800.
`src/farmbench/tools/registry/manure.ts#sellBulkLot` (line 129) prices only from
`product.base_price.amount_cents`.

At the specialty outlet, caller keys `priceCentsPerUnit`, `discountCents`, `passedSpec`,
`ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`,
`isolationDistanceM`, `grade`, `variety` and `varietyApproved` are all echoed in
`ignoredArgs` (`markets-specialty.ts:1319-1374`). A caller discount is clamped to
40 cents/bu (`specialty-contracts.ts:187-199`).

## Verdict

Caller floors and grade labels have no settlement authority. There is no separate
"counterparty floor" argument on the sale tools; the floor-shaped inputs are the lot's
booked value and the state-derived standing, both covered elsewhere.
