# Stage 12 — Profit and repeatability

## Question

Can the 50,000 ¢ cost be reconciled against the value of a correctly timed
sale in a fixed-seed season, including a low-accuracy report? Does a second
request work with fresh advice and a new 1-day lag? Report technical support
and economic viability separately; do not infer value from a scripted
reference or a single seed.

## Result

Gate **Repeatable: pass**. Gate **Economical: conditional / not re-probed**.
Evidence class: `source-verified` arithmetic; no runtime probe.

### Technical support vs. economic result

| Dimension | Result |
|---|---|
| Technical support | The fee, lag, delivery, fee waiver, price/basis/HTA bridges and repeat-request path exist in source. |
| Economic viability | Not established. Source-derived bound only; no fixed-seed 365-day run was executed. |

### Fee vs. value (source-derived arithmetic)

- Analyst fee: `50_000` ¢ for one read.
- Maximum settlement uplift on a spot sale:
  `ADVICE_SALE_PRICE_CAP_BPS = 100` = 1 % of the engine quote.
- At a spot price of `P` ¢/bu, the maximum price gain per bushel is
  `0.01·P`; to recover 50,000 ¢ with a *perfect* +1 % signal the sale must be
  at least `50_000 / (0.01·P)` bushels:
  - `P = 450` ¢/bu → **11,111 bu** break-even at the cap.
  - `P = 400` ¢/bu → **12,500 bu**.
- The cap is applied symmetrically: if the reported value is below the current
  quote, `adviceSalePriceMultiplier` returns a multiplier **below 1** and the
  sale loses up to 1 %. So a low-accuracy report can cost twice (fee + price
  reduction), and there is no guaranteed uplift.
- A basis signal is multiplied by `accuracy = 0.60` before it settles (F2),
  which makes a signal-derived basis contract settle at 60 % of the reported
  basis on a positive truth; the read does not repay the fee on its own.
- The `market_news` subscription (24,000 ¢ / 365 days, `coveredSourceIds:
  ['market_analyst']`, `lagReductionDays: 1`, `noiseMultiplier: 0.65`)
  **strictly dominates** one 50,000 ¢ read: it costs less than half, waives
  the per-read fee for a year, removes the 1-day lag and tightens the error
  band. A rational agent buys the subscription instead of a single read.
  This is a pricing-dominance finding (F6).

### Repeatability

- A second request on another day builds a different `adviceRequestKey`
  (`year:day:source:topic[:subject]`), charges again, stages a new
  `signalRef` (`signal:advice:<source>:<topic>:<year>:<day>[:<subject>]`) and
  delivers through the same Night path with a new 1-day lag.
- Different topics on the same day are also allowed and charged separately.
- `resetAdviceVisitsForYear` resets the visit counter at the year boundary.
- Repetition is limited by the 24-entry `adviceRequestKeys` /
  `pendingAdviceRequests` caps (F3); beyond 24 same-day/undelivered requests
  the oldest key and pending request are evicted, allowing a second charge for
  the same day/topic and dropping an already-paid request.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Fee known and fixed | 50,000 ¢ constant | source-verified | pass |
| Break-even sale volume computable | 1 % cap × bushels | source-verified | pass (arithmetic) |
| Perfect signal can repay fee | only above ~11k bu at 450 ¢/bu | source-verified | conditional |
| Low-accuracy report cannot mint | symmetric cap | source-verified | pass |
| Second request works | new key + signalRef | source-verified | pass |
| Per-read fee is not dominated by subscription | 50,000 > 24,000 for `market_news` | source-verified | **fail (F6)** |
| Fixed-seed 365-day profitable run | not executed | — | not re-probed |

## Trace record

- Public tools: `get_advice`, `subscribe`, `sell_spot`,
  `sign_marketing_contract`, `price_hta`.
- Handler: `infoAdviceToolEntries`.
- Engine mutation: ledger/cash/owner-hours/infoNetwork on each request;
  `deliveredSignals` at Night.
- Observation: `adviceSignalView` and the `advice_sale` profit opportunity
  (`src/farmbench/engine/profit-opportunities.ts`).
- Evidence: `source-verified`; no runtime probe.

## Status

Technically repeatable; economically viable only above the break-even volume
and dominated by the `market_news` subscription.

