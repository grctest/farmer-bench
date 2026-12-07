# Stage 5 - Friction

Trace `spotSaleFrictionCents`; are fees deducted from proceeds rather than merely displayed?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Friction formula | `spotSaleFrictionCents` [[src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents]] (transaction-friction.ts:312-337): spread + fee (20 bps) + slippage (5 bps) | source-verified | Computed |
| Applied to cash | markets-tool-sell-spot.ts:752-784 posts `marketing` debit / `cash` credit for `friction.totalCents`, then rewrites `finance.cashCents` from the ledger balance | source-verified | Deducted |
| Reported net | markets-tool-sell-spot.ts:907-908 `netRevenueCents = revenueCents - queueCostCents - friction.totalCents` | source-verified | Consistent |

## Trace

Friction is not cosmetic: it is a real ledger posting that reduces cash after the sale. The engine settlement itself is untouched (comment at 750-751), so the gross sale is balanced and the friction is a separate marketing expense.

## What is broken/missing

The friction uses `bidUnitCents: effectivePrice` and `askUnitCents: unitPrice` (markets-tool-sell-spot.ts:752-757). If `effectivePrice` was capped inside `sellSpotLot`, the spread component is computed from a price that was not paid. Same root cause as S29-2.
