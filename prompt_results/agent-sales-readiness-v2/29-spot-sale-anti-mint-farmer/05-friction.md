# Stage 5 — Friction

Question: trace `spotSaleFrictionCents`; are fees deducted from proceeds rather than merely displayed?

## What works

- **source-verified** `spotSaleFrictionCents` (`src/farmbench/engine/transaction-friction.ts:307`) returns spread + fee (`SPOT_SALE_FEE_BPS`) + slippage, each bounded and rounded.
- **source-verified** On the live spot path the friction is posted as a balanced ledger entry that
  debits `marketing` and credits `cash`, and `finance.cashCents` is refreshed from the ledger
  (`markets-tool-sell-spot.ts:790-825`). It is a real deduction, not a display.
- **source-verified** The second live site (`src/farmbench/tools/registry/markets.ts:1066`) uses the same helper.

## What is broken

- **source-verified** The friction entry is posted *after* the sale entry and does not reduce the
  `crop_sales` credit, so gross revenue in the P&L is overstated relative to net cash; the cost lands
  in `marketing` expense. That is a presentation choice, but it means "proceeds" in the sale result
  are pre-friction.
- **source-verified** A sale whose revenue is small could in principle leave cash lower than before
  after friction; there is no floor/refusal on `friction.totalCents > revenueCents`.

Fix: include friction in the sale result (net proceeds) and refuse or floor a sale where friction
exceeds revenue.
