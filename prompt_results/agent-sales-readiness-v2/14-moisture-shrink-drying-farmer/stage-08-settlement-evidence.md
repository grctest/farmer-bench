# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Trace

Source-derived:

- Cash/receivables: `sellSpotLot` credits the proceeds account and debits
  `storage` for the drying fee (`src/farmbench/engine/markets.ts:950-997`).
- NAV: cash balance is read from the same ledger
  (`accountBalanceCents(ledger,'cash')`, `markets.ts:781`).
- Buyer standing: delivery-window misses adjust standing
  (`markets-tool-sell-spot.ts:840-860`).
- Inventory: `consumeInventoryQuantity(farm.inventory, lotId, quantity)`
  (`markets.ts:963`) removes the delivered bushels; shrink means fewer paid
  bushels for the same delivered quantity.

No 365-day run was executed in this audit, so the one-year realized delta is
**not re-probed**. The mechanic is not cosmetic because it moves the same ledger
and inventory the score reads.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Cash posted | markets.ts:958-979 | source-verified |
| Fee booked | markets.ts:983-997 | source-verified |
| Inventory decremented | markets.ts:963 | source-verified |
| Standing effect | markets-tool-sell-spot.ts:840-860 | source-verified |
| Year-long magnitude | - | not re-probed |

## Assessment

Economically real and durable through the ledger. Exact seeded-year P&L not
verified.
