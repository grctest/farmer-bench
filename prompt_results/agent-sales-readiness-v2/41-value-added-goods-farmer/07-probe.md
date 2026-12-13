# Stage 7 - Probe

Sell an in-date and an expired lot under `--seed 1`; compare cash and inventory.

Runtime status: **not re-probed.** Batch rules forbid running the app, dispatcher
probes and the test suite in this audit. The expectations below are traced from
source; the probe is recorded for a later run.

## Source-traced expectations

### In-date lot
Setup: a `VAL-LOT-*` finished lot with a batch whose
`producedYearIndex*365 + producedDay + shelfLifeDays > now`, `spoiled: false`,
traceability complete, no withdrawal.

- `finishedGoodSaleGate` returns null (`value-added-processing.ts:533-575`).
- `sellFinishedGoodLot` settles at `PROCESSING_LINES[kind].salePriceCentsPerKg`
  (`markets.ts:171`) through `sellSpotLot` to cash (`markets.ts:247-260`).
- Expected: `code OK`, `revenueCents = price * quantity`, lot quantity reduced,
  cash up, `elevator` reputation recorded.

### Expired lot
Same lot with `now >= expiry` (or `batch.spoiled = true`):

- `finishedGoodSaleGate` returns `EXPIRED_PRODUCT`
  (`value-added-processing.ts:542-548`).
- `sellFinishedGoodLot` returns `{ok:false, code:'EXPIRED_PRODUCT'}`
  (`markets.ts:234-240`); `sell_product` returns `{product, quantity}` with no
  state change (`markets.ts:935`).
- Expected: no cash change, no inventory change, no lot id or enabling tool in
  the response.

### Expired first lot blocks a fresh second lot
Two lots of the same `processed_<kind>`, the first expired:

- `markets.ts:186-191` picks the first; the sale is refused even though the
  second is in date.
- Expected (current): `EXPIRED_PRODUCT`. Expected (desired): sale of the fresh
  lot or a refusal naming the blocking lot.

## Probe not executed

No `--seed 1` session was run; a later probe should assert the three outcomes
and the cash/inventory deltas.
