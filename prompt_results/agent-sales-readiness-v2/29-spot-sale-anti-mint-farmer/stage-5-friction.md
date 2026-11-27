# Stage 5 — Friction

**Status: works; friction reduces settled cash.**

`spotSaleFrictionCents` (`src/farmbench/engine/transaction-friction.ts:312-337`) returns whole-cent `spreadCents` (bid/ask spread × quantity), `feeCents` (`SPOT_SALE_FEE_BPS` of revenue) and `slippageCents` (`SPOT_SALE_SLIPPAGE_BPS` of the mid price × quantity), summed as `totalCents`. Its live caller is `sell_spot` at `tools/registry/markets-tool-sell-spot.ts:643-648`, using the engine `effectivePrice` as bid and the market `unitPrice` as ask — neither caller-supplied.

When `totalCents > 0`, the handler posts a balanced ledger entry (`marketing` debit, `cash` credit) at `:649-666` and recomputes `finance.cashCents` from the ledger at `:667-674`. The reported `netRevenueCents` subtracts both friction and any delivery-queue idle cost (`:789-790,802-805`). This is a real cash deduction, not a displayed estimate.

No finding for friction itself. Cross-check: `transactionRoundTripLossCents` also exists in `engine/operational-rule-helpers.ts`, but its own doc (`transaction-friction.ts:306-311`) states tool call sites use this module's copy; no duplicate posting was found on the spot path.

Live-caller chain: `sell_spot` (`:643`) → `spotSaleFrictionCents` (`transaction-friction.ts:312`) → `postLedgerEntry` (`:650`) → `accountBalanceCents` (`:672`). Source-verified, not runtime-probed.
