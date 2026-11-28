# Stage 5 — Friction

Design intent: `marketing-channels#Elevator and freight` and `finance#Night settlement` expect spread, fee and slippage to reduce real proceeds.

**Status: works; friction reduces settled cash. (source-verified)**

`spotSaleFrictionCents` (`src/farmbench/engine/transaction-friction.ts:312-337`) returns whole-cent `spreadCents` (bid/ask spread × quantity), `feeCents` (`SPOT_SALE_FEE_BPS` of revenue) and `slippageCents` (`SPOT_SALE_SLIPPAGE_BPS` of mid × quantity), summed as `totalCents`. Its live caller is `sell_spot` at `tools/registry/markets-tool-sell-spot.ts:643-648` using engine `effectivePrice` as bid and market `unitPrice` as ask — both state-derived.

When positive, the handler posts a balanced `marketing` debit / `cash` credit at `:649-666` and recomputes `finance.cashCents` from the ledger at `:667-674`. `netRevenueCents` subtracts friction and queue idle cost (`:789-790,802-805`). This is a real cash deduction, not a displayed estimate. No finding for friction itself.

Live chain: `sell_spot` (`:643`) → `spotSaleFrictionCents` (`transaction-friction.ts:312`) → `postLedgerEntry` (`:650`) → `accountBalanceCents` (`:672`).
