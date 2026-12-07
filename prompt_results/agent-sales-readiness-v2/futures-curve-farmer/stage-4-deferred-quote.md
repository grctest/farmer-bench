# Stage 4 - Deferred quote and mark

Is there any term-structure or carry calculation, or is every contract the same spot number?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Deferred quote carries seasonal shape | `futuresQuoteCents` `src/farmbench/engine/markets.ts:616-658` | source-verified | Pass |
| Deferred quote carries a daily carry | `markets.ts:641-657` | source-verified | Pass |
| Nightly mark converges to spot | `futuresMarkPriceCents` `markets.ts:664-693` | source-verified | Pass |
| Entry and exit share one formula | `markets.ts:683-692` vs `src/farmbench/tools/registry/markets.ts:1083-1090` | source-verified | **Fail** |
| Same-day round trip is neutral | arithmetic from the two formulas | source-derived | **Fail** |

## Trace

- Entry (tool): `E = futuresQuoteCents(market, crop, deliveryDay, day, year, expiryYear)` (`registry/markets.ts:1083-1090`).
- Exit (tool): `M = futuresMarkPriceCents(market, position, year, day)` (`registry/markets.ts:1216-1221`); the Night path uses the same mark (`market-system.ts:1725-1756`).
- `futuresMarkPriceCents`: `M = spot + (Q - spot) * min(1, remaining / 120)`, where `Q` is the same quote as `E` and `remaining` is days to expiry.
- No ledger entry on a mark; P&L posts only at close/expiry/liquidation.

## Derivation (source-verified arithmetic)

Let `S = spot`, `D = days to expiry`, `c = 0.00006`, `r = expiry seasonal factor / current seasonal factor`.

- `E = S * r * (1 + cD)`.
- `M = S + (E - S) * w`, `w = min(1, D/120)`.
- Short P&L on a same-instant round trip = `(E - M) * qty = (E - S) * (1 - w) * qty`.

Whenever `E > S` and `D < 120`, this is strictly positive with zero market risk and no fee. Example: `S = 500`, `D = 60`, `r = 1` gives `E = 502`, `M = 501`, profit 1 c/bu; with `r = 1.1`, profit ~25 c/bu. Long positions lose the same amount.

## What works

A real curve exists: expiries no longer share one spot number, and the quote converges to the close at expiry.

## What is broken

Entry and exit use two different price authorities for the same contract at the same instant. This is a money-minting round trip for the short side (Critical).

## How to fix

Use one authority: value the position with `futuresQuoteCents` (it already equals spot on the expiry day, since the seasonal ratio becomes 1 and carry becomes 0) and delete the extra `weight` blend in `futuresMarkPriceCents`. Alternatively anchor the mark to the entry quote and converge from `elapsed` days, never from `remaining`.

Positive regression: open short at `D = 60`, close same day -> P&L 0 (within rounding). Negative regression: hold the same short for 60 days with an unchanged spot -> positive carry P&L as expiry approaches.
