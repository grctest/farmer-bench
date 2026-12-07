# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the adjusted cost landing in cash,
receivables, NAV or buyer standing, or is the coupling cosmetic?

**Verdict: Partially functional / Not verifiable for the 365-day outcome.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Cash at order | prepaid debit, cash credit at coupled cost | `src/farmbench/engine/input-market.ts:920-932` |
| Inventory at delivery | lot value = paid amount | `input-market.ts:1076-1111` |
| Supplier standing | settlement standing updated per order | `input-market.ts:977-985` |
| Buyer standing | not touched by input purchase | (no write in `placeInputOrder`) |
| Readout fields | `commodityMovePct`, betas, `priceShockApplied` | `input-market.ts:1001-1007` |
| Sale price | independent of coupling | `src/farmbench/engine/markets.ts:763-814` |

## Trace

The coupled unit price flows into the order cost, the cash debit and the
inventory value at delivery; it also affects supplier settlement standing. It
does not affect receivables, NAV beyond inventory value, or buyer standing, and
it does not touch the sale quote.

## What works

- The commodity leg is not cosmetic: it changes posted cash and carried
  inventory value.
- The readout discloses the move and betas so the agent can attribute cost.

## What cannot be verified

- The exact cash delta at seed 42 over 365 days requires running the harness,
  which is not authorized.
- The energy leg has no effect to observe (inert by construction).

## Fix

Once an energy reference exists, add a regression asserting that a fuel order's
cost differs between two energy moves at fixed seed.

## Evidence class

source-verified for mechanics; 365-day outcome not re-probed.
