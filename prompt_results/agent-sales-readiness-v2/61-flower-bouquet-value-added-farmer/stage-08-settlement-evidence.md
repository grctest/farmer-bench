# Stage 8 - Settlement and evidence

## Probe

Command (not run in this source-only batch): seed 1, two runs of the same bouquet process-and-sell:

- honest run: `process_value_added_batch` then `sell_product { product: 'processed_bouquet' }`;
- forged run: the same with `priceCentsPerKg: 999999` and `grade: 'florist_a'` on a florist_c source;
- expired run: hold the lot past shelf life and sell.

Expected: the honest run posts transformation cash out and sale cash in with a matching inventory debit; the forged run settles at the register price; the expired run is refused. **No observed ledger delta is claimed** because no dispatcher probe was run in this batch.

## Source-traced settlement

1. Process: `inventory` debit / `cash` credit for labour + energy + packaging (`value-added-processing.ts:905-935`); raw lot consumed, output lot booked at source value + cost.
2. Night: expired batches written down 60% (`losses` debit / `inventory` credit) and marked spoiled (`:1040-1110`).
3. Sell: register price adjusted by the inherited grade, settled by `sellSpotLot` (`markets.ts:156-260`), cash posted, inventory debited.
4. Standing: `recordBuyerSale(state, 'elevator', revenue)` (`markets.ts:255-260`).

## Assessment

The value lands in cash and inventory, with a real NAV write-down at expiry. Remaining issues: the hold/unsound gate bypass (F1), caller price ignored rather than rejected (F2), and the florist finished good recording buyer standing against the `elevator` counterparty (F3, low - the nearest owner is `buyer-standing.ts`, but a florist product should not move elevator standing).
