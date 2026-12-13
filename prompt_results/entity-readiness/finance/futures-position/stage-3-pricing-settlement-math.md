# Stage 3 - Pricing and settlement math

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Pricing authority

- Entry and mark share one quote: `futuresQuoteCents` prices a deferred delivery day from the
  current spot close, the crop's seasonal factor at expiry versus today, and bounded carry
  `(0.6/10_000) * daysToExpiry` (`src/farmbench/engine/markets.ts#futuresQuoteCents`).
- `futuresMarkPriceCents` uses the position's stored expiry and year: `remaining <= 0`
  returns spot (convergence on expiry), otherwise the same term-structure quote. A same-instant
  round trip is therefore flat, and the mark equals the close on the expiry day.
- Caller-supplied prices are not accepted: `buy_futures` and `close_position` never read a
  price argument, and `IGNORED_SALE_PRICE_ARGS` documents the aliases that are never
  authoritative (`markets.ts`).

## Settlement posting

`futuresSettlementEntries(marginCents, pnlCents)` (`src/farmbench/engine/market-system.ts`):

- `cashBack = max(0, margin + pnl)`; debit `cash` for `cashBack`.
- Credit `margin` for `marginCents`.
- If `pnl < 0`: debit `marketing` for `-pnl`; if `-pnl > margin`, credit
  `accounts_payable` for the unpaid remainder.
- If `pnl > 0`: credit `other_income` for `pnl`.

The entries balance in every branch (debits equal credits):
- `pnl >= 0`: cashBack = margin+pnl, credits = margin + pnl.
- `pnl < 0`, `margin+pnl >= 0`: debits = (margin+pnl) + (-pnl) = margin; credit = margin.
- `pnl < 0`, `margin+pnl < 0`: debits = -pnl; credits = margin + (-pnl-margin) = -pnl.

Losses beyond posted margin become an accounts-payable obligation, so an adverse hedge cannot
throw an unbalanced-ledger error and cash never goes negative from a futures loss. This is the
prompt's `max(0, margin+P&L)` contract, verified present.

## Idempotency and double-count

- Realized P&L posts once, at close or expiry. Nightly marks persist `markCents`,
  `unrealizedCents` and mark dates but post no cash (`markFuturesToMarket`).
- `close_position` removes the position in the same tool call that posts settlement.
- `settleExpiredFutures` removes every expired position after posting.
- Exchange fees are once-keyed per side (`futures-exchange-fee:<id>:open|close`).

## Units and bounds

- `quantityBu` is finite > 0; notional and P&L use `Math.round`.
- Delivery day is bounded 1..365; year index is non-negative.
- `futuresQuoteCents` throws `RangeError` on a non-integer or out-of-range delivery day, and
  returns 0 for a bushel-incompatible crop rather than pricing a bunch per bushel.
- Cross-year delivery is priced as next year's contract when the delivery day is behind the
  as-of day (`futuresQuoteCents` year adjustment), and the position stores
  `expiryYearIndex` explicitly.

## Source-derived arithmetic example (illustrative, not a run)

Corn at 500c, 5,000 bu long: notional = 2,500,000c; initial margin = 200,000c; maintenance
floor at entry mark = 150,000c. A 10c/bu adverse move is -50,000c unrealized, leaving equity
150,000c, exactly at the floor; any larger adverse move puts the position below maintenance.
This is arithmetic from the published constants, not a claim about a dispatcher run.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Pricing from market state and constants | `#futuresQuoteCents`, `#futuresMarkPriceCents` | source-verified |
| Settlement pays max(0, margin+P&L), excess loss to payables | `#futuresSettlementEntries` | source-verified |
| Balanced in all branches | branch arithmetic above | source-verified |
| Marks post no cash | `#markFuturesToMarket` | source-verified |
| Caller price ignored | `buy_futures` / `close_position` handlers; `IGNORED_SALE_PRICE_ARGS` | source-verified |

## Verdict

Fully functional. The prompt's named math contract is present and single-sourced.
