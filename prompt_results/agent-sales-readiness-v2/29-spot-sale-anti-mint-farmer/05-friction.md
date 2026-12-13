# Stage 5 - Friction

Question: trace `spotSaleFrictionCents`; are fees deducted from proceeds rather than merely displayed?

## Evidence chain

- `src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents` (`transaction-friction.ts:312-332`) = bid/ask spread × quantity + `transactionFeeCents(revenue, SPOT_SALE_FEE_BPS)` + `slippageCents(quantity, mid, SPOT_SALE_SLIPPAGE_BPS)`. Constants: `SPOT_SALE_FEE_BPS = 20` (0.2%), `SPOT_SALE_SLIPPAGE_BPS = 5` (`:290-296`).
- `sell_spot` posts the friction as a real ledger entry: `marketing` debit / `cash` credit (`markets-tool-sell-spot.ts:786-826`), then reports `friction.totalCents`.
- The forage/product path does the same (`src/farmbench/tools/registry/markets.ts:1067-1114`), reporting `frictionCents` and `netRevenueCents`.
- The engine settlement itself is unchanged by friction (`markets.ts#sellSpotLot`): the charge is posted by the tool layer after the sale.

## What works

Friction is a real cash deduction, balanced through the ledger, not a display-only field. The fee and slippage scale with revenue and quantity, so tiny round trips are not free.

## What is broken or missing

- **Spread is always zero at the tool call sites**: both `bidUnitCents` and `askUnitCents` are set to the same `effectivePrice`/`unitCents` (`markets-tool-sell-spot.ts:790-793`; `markets.ts:1070-1073`), so the `bidAskSpreadCents` term contributes nothing even though the helper prices it. The real buyer/seller spread is never passed.
- The friction is applied after settlement, so the sale's `revenueCents` (used for buyer-standing gains, `recordBuyerSale`) is gross, not net.
- Friction is not included in the NAV/cash reconciliation reported to the agent except as a separate response field.

## Agent impact

The agent pays the fee and slippage but not a spread; it can still reconcile cash exactly from the posted entries.

## Fix

Pass the actual bid/ask (market quote vs standing-adjusted ask) into `spotSaleFrictionCents`, or delete the spread term; and record standing from net proceeds.
