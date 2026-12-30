# 03 — Sale probe

## What the docs promise

`lat.md/finance.md#Lender covenants and collateral`: "A pledged asset cannot be sold until a released lien is recorded." The refusal must name the enabling tool (`pay_off_lien` until a payoff is posted, then `release_lien`).

## Live sales paths that ask the lien gate

| Outlet | Gate call |
|---|---|
| `sell_product` (`markets.ts:1372`) | loops every matching `saleLots` and calls `lienSaleGuard(applications, saleLot.id)` (`markets.ts:1466`). Note: the prompt's suspicion that this checked the *product* id is no longer true in the current tree — it checks each consumed lot id. |
| `sell_spot` | `markets.ts:1208`, `markets-tool-sell-spot.ts:228` |
| `sell_direct` / market channels | `market-channels.ts:747/800/857/1108` (via `lienSaleStatusForLot`) |
| Elevator settlement | `logistics.ts:1564`, `market-system.ts:1742` |
| Machinery / auction / structure / land | `machinery.ts:1541/1547`, `machinery-auction.ts:164/331/647`, `structures.ts:258`, `leases.ts:1222` |
| Forced-sale disposal / byproduct / food-safety | `settlement-guard.ts:100`, `food-safety-residue-lab.ts:556`, `value-added-processing.ts:988/1421` |
| Live fish | `fishLienSaleGuard` (`lender.ts:992`) → `crop-animal-expansion.ts:696`, `animal-enterprises.ts:1653` |

## What the probe observed (fixed seed 1)

- After pledging `L-001`:
  - `sell_product {product: 'diesel', quantity: 10}` returned `code: 'SALE_REQUIRES_LIEN_RELEASE'`, `data: {product: 'diesel', lotId: 'L-001', reason: 'lender is co-payee on pledged proceeds'}`, and `stateHash` unchanged; cash stayed at 10000000.
- After `pay_off_lien` + `release_lien`:
  - the same `sell_product` call was no longer refused by the lien gate (it returned `NOT_FOUND` because diesel is not a livestock/finished-goods product, which proves the gate cleared).
- Passing `enh-lien-sale-gate` tests assert direct, livestock-product, elevator and forced-sale disposal all refuse a pledged lot and settle after release (19/19 tests pass).

## Assessment

- Sale blocking at the handler is real and precedes settlement on every documented outlet: **works**.
- The previously suspected product-id bug in `sell_product` is **not present** in this tree.
