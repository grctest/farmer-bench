# Stage 5 - Shelf life and spoilage: does the gate block an expired bouquet before cash?

## Probe

Command (not run in this source-only batch): seed 1, process a bouquet, advance past its 10-day shelf life, then `sell_product { product: 'processed_bouquet' }`; expect `EXPIRED_PRODUCT`. Seed 1. No observed result is claimed.

## Source inspected

- Night aging: `advanceProcessingNight` (`value-added-processing.ts:1029-1130`) finds batches past `produced + shelfLifeDays`, marks them `spoiled`, writes inventory down by `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:295`), and posts `losses` debit / `inventory` credit so NAV and the ledger reconcile. Live caller: `labor-system.ts:546` in the Night pass.
- Sale gate: `finishedGoodSaleGate` (`:533-570`) returns `EXPIRED_PRODUCT` for a spoiled batch or `now >= expires`, `TRACEABILITY_INCOMPLETE` without a source lot or traceable output, and `WITHDRAWAL_ACTIVE` for an inherited/active withdrawal.
- Enforcement: `sellFinishedGoodLot` (`markets.ts:222-245`) maps the gate to `EXPIRED_PRODUCT`/`RESIDUE_REJECTED`/`WITHDRAWAL_ACTIVE` before `sellSpotLot`; `sell_direct` calls the same gate (`market-channels.ts:876-890`).
- Labour: `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:404`) is charged as `inventory` debit / `cash` credit in the batch ledger (`:905-935`), so finishing labour is a real cash effect.

## Assessment

Works: spoilage is a real NAV write-down and the sale is refused before cash. Note only: the write-down is deliberately cash-neutral (inventory/loss), which is correct accounting, not a missing cash effect.

Runtime: not re-probed.
