# Settlement ticket

## Scope

Trace cash / receivable posting for hay and confirm no phantom seed/byproduct
revenue.

## Hay settlement (runtime-probed, seed 1)

`sell_forage` → `sellSpotLot(..., settlementAccount: 'cash', priceIsStateDerived: true)`:

```
memo: "Forage sale: hay"
  cash        debit  1200   (untested, 12¢/kg × 100 kg)
  crop_sales  credit 1200
memo: "Forage sale: hay"
  cash        debit  1100   (tested RFV 92, 11¢/kg × 100 kg)
  crop_sales  credit 1100
```

- Immediate `cash`, not `receivables` (no receivable leg is created).
- The posting is balanced and reflects the engine price; no caller price leaks.
- `sell_spot` for hay posts the same `cash`/`crop_sales` path with a 3¢ friction
  deduction (cash delta 1197 on a 1200¢ revenue) — that is the spot path, not
  `sell_forage`.

## Seed / byproduct revenue

- **No seed revenue**: no sale tool accepts seed; `byproductSaleGate` returns
  `NOT_SELLABLE` for seed; `seedOrderDepositCents` is a cost only. No phantom
  posting observed.
- **Byproduct revenue exists via `sell_bulk_lot`**: it posts `cash` debit /
  `other_income` credit (probe: 200¢ / 2500¢ lots). This is a legitimate posting,
  but it names the income account `other_income` rather than `crop_sales`, and it
  does not touch the forage provenance lot (see [02-storage.md](02-storage.md)).

## Defect

- `sell_bulk_lot` for hay posts to `other_income` and pays 18¢/kg without any
  RFV/quality adjustment, creating a second hay settlement ledger that disagrees
  with `sell_forage`'s `crop_sales` posting.

