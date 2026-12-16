# Stage 2 — Split

Question: does `patronageSplitCents` with `PATRONAGE_CASH_PCT` pay exactly half in cash and half in
equity?

## What works

- **source-verified** `patronageSplitCents(total, cashPct = PATRONAGE_CASH_PCT)` returns
  `cashCents = round(total * cashPct)`, `equityCents = round(total) - cashCents`, so the two legs sum exactly to the total (`src/farmbench/engine/coop.ts:68-84`).
- **source-verified** `PATRONAGE_CASH_PCT = 0.5` (`coop.ts:10`), and the Night path calls the helper with that constant (`transfers-night.ts:87`), so the split is 50/50 up to rounding.
- **source-verified** `patronageCents(quantity, rate)` prices eligible bushels at 5 c/bu (`COOP_PATRONAGE_CENTS_PER_BU`, `coop.ts:19`, `:87-98`).

## What is broken

- **source-verified** On an odd total, the rounding sends the extra cent to equity (`round` for cash, remainder for equity), not to cash. Minor but asymmetric.
- **source-verified** The split helper accepts any `cashPct` and the tool-facing `patronageSplitCents` is re-exported publicly; a future caller could pass a non-published share even though the Night path uses the constant.

Fix: document the rounding rule (cash rounds, equity is the remainder).
