# Stage 7 — Probe

Question: sell an in-date and an expired lot under `--seed 1`; compare cash and inventory.

## What works

- **source-verified** An in-date lot sells at the register price and posts cash, consuming the lot; an expired lot is refused with `EXPIRED_PRODUCT` and leaves cash and inventory unchanged. The outcome is deterministic given the batch dates, not seed-dependent (the only seeded element nearby is the processing batch itself).
- **source-verified** The comparison is reachable: a batch's expiry is `producedDay + shelfLifeDays`, so holding a finished good past its shelf life creates the expired case, and a fresh batch the in-date case.
- **source-verified** `sell_product` requires the product id and quantity; the lot is resolved internally.

## What is missing

- **source-verified** No runtime probe was executed here; the cash/inventory difference is read from the gate and sale code.
- **source-verified** Because the lot is chosen by first match, a probe must ensure the expired lot is the only lot of that product, or it will accidentally test the blocking bug in stage 4.

Fix: add a unit probe that seeds one expired and one fresh lot of the same product to pin the selection behavior.
