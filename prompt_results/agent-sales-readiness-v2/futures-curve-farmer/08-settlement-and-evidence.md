# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show any curve or carry value
landing in cash, receivables, NAV or buyer standing, or is the curve absent?

## What the source shows

- Entry debits `margin`/credits `cash` (8% notional plus fee); close/expiry posts
  a balanced settlement to cash through `futuresSettlementEntries` and updates
  `finance.cashCents`; the margin bucket feeds NAV.
- The curve is deterministic for a fixed seed because spot comes from
  `stepMarketPrices` on the `markets` stream, and carry/seasonal parameters are
  constants.
- Expiry settlement uses the same mark, which equals spot at expiry, so the
  carry is fully realized at convergence.
- No committed `--seed 1` artifact isolates a curve trade; no targeted probe was
  run here.

## Verdict

**Works, evidence gap.** The curve is live and settles; the missing piece is an
artifact proving realized carry net of fees. F1/F2 make the cost side
under-priced.

## Evidence

Source-verified: `engine/market-system.ts#settleExpiredFutures`,
`engine/markets.ts#futuresQuoteCents`, `#futuresSettlementEntries`.
Committed-artifact: `lat.md/events-markets.md` "Contracts and futures".
Runtime-probed: none.
