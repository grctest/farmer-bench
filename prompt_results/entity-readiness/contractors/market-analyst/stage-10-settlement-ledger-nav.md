# Stage 10 - Settlement, ledger and NAV

Verdict: **Functional.** The fee posts once through the ledger, cash follows it, and no second path recharges the same report.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Fee posts to `professional_fees` / `cash` | `registry/info-advice.ts` advice-visit ledger block |
| Cash recomputed from the ledger | `accountBalanceCents(ledger, 'cash')` |
| Fee once per request key | dedupe before the post (`:470-490`) |
| Delivered signal persisted in bounded state | `deliveredSignals` (24) | source-verified |
| No receivables created | only cash/expense entries | source-verified |
| Scoring sees the cash change | cash is a NAV asset; fee is an expense | source-verified |
| Persists across ticks and years | infoNetwork state is ordinary state | source-verified |
| Sale multiplier settlement | applied to the quote before the sale posts (`markets-tool-sell-spot.ts:695-712`) | source-verified |

## Trace

`get_advice` -> ledger -> cash. Night -> delivery. `sell_spot` -> multiplier -> sale proceeds.

## Notes

- The fee is the only guaranteed cash movement; the signal's value is bounded and probabilistic.
