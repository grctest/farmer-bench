# Stage 3 — Initial margin

**Question:** does `FUTURES_INITIAL_MARGIN_RATE` actually debit cash when a
position opens via `buy_futures`?

## What the source shows

- `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` is 0.08.
- `src/farmbench/tools/registry/markets.ts` `buy_futures` computes
  `notional = round(quantityBu * entryPrice)` and
  `marginCents = max(1, round(notional * 0.08))`, refuses with
  `INSUFFICIENT_FUNDS` (naming `borrow_operating_line`) when
  `cash < margin + fee`, then posts a ledger entry debiting `margin` and
  crediting `cash` for `marginCents`, plus `postExchangeFee` (1 bp of notional,
  once-keyed `futures-exchange-fee:<id>:open`). It recomputes
  `finance.cashCents` from the ledger.
- The position is appended with `marginCents` recorded.

## Verdict

**Works.** Real cash debit, real margin asset, idempotent fee.

## Evidence

Source-verified: `tools/registry/markets.ts` (`buy_futures`),
`engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`.
