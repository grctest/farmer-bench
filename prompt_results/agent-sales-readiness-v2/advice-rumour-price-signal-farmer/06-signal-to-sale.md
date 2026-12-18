# Stage 6 — Signal-to-sale

**Question:** can the agent act on a signal and realize a different sale price?

**Verdict: WORKS, BUT THE EDGE IS A BOUNDED BIASED MARK, NOT A TIMING FORECAST.** A
fresh price signal reaches an executed spot sale and changes its price. The change
is capped at ±100 bps, is driven by a noisy snapshot of the request-day price, and
does not exist on most other sale outlets.

## What the docs promise

`lat.md/marketing-channels.md` (Advice-led spot decisions): a paid analyst signal
is a bounded decision input on the spot sale, not a memo-only label;
`ADVICE_SALE_PRICE_CAP_BPS` is the ceiling applied by
`adviceSalePriceMultiplier` inside `sellSpotToolEntries`; stale, forged or
non-price references never move settlement. `lat.md/events-markets.md` and
`lat.md/information-programs.md` promise the same bounded seam and a
`truthObservedAt` distinct from `observedAt`.

## The live chain (source-verified)

1. `get_advice` (`src/farmbench/tools/registry/info-advice.ts:235–805`) resolves
   the source, checks cash/owner hours/dedupe, computes a grounded truth
   (`#adviceTopicTruth`, `market-advice.ts:232–311`), draws noise, and calls
   `#makePendingAdviceRequest` (`market-advice.ts:314–352`), which sets
   `dueAt = current + lagDays` and `signalRef = signal:<requestId>`.
2. The Finance Night calls `#advanceAdviceNight`
   (`src/farmbench/engine/finance-system.ts:185`), which resolves due requests,
   re-runs `adviceObservation` with the captured noise and fidelity, writes the
   `PriceSignal` (including `truthObservedAt` for snapshot-backed topics) into
   `deliveredSignals`, and updates `lastPriceSignal`
   (`market-advice.ts:355–482`).
3. `sell_spot` resolves the caller's `signalRef` through `#adviceSaleDecision`
   (`markets-tool-sell-spot.ts:154–172`; `market-advice.ts:485–508`), rejects an
   unknown or stale reference before any cash moves, and refuses a price signal
   grounded in a different crop (`markets-tool-sell-spot.ts:173–193`).
4. It computes `advicePriceMultiplier = #adviceSalePriceMultiplier(signal, price)`
   (`markets-tool-sell-spot.ts:701–719`), applies it to `baseEffectivePrice`, and
   passes the result to `sellSpotLot(..., priceIsStateDerived = true)`
   (`markets-tool-sell-spot.ts:757–785`).
5. `sellSpotLot` (`src/farmbench/engine/markets.ts:932–1138`) posts the sale and the
   balanced ledger entry (`markets.ts:1088–1093`); the advice memo is the
   posting memo (`#adviceSaleMemo`, `market-advice.ts:511–513`).

## Seed-1 dispatcher probe (runtime-probed)

An opening farm with one injected 1,000 bu corn lot; `market_analyst` price read
bought on day 1; phases advanced to evening day 3.

```
get_advice: code OK, costCents 50000, lagDays 1, dueAt {0,2},
  signalRef signal:advice:market_analyst:price:0:1,
  signalExpiry {0,5}, observation.value 454.54, errorBand 170.5,
  decisionUsable false, truthObservedAt absent (not yet delivered)
delivered: [{topic: price, value: 454.54, ref: signal:advice:market_analyst:price:0:1,
  observedAt {0,2}, truthObservedAt {0,1}}], market corn 458
sell_spot: code OK, priceCentsPerUnit 458, effectivePriceCentsPerUnit 400,
  advicePriceMultiplier 0.9924, capBps 100, revenueCents 4000, netRevenueCents 3410
```

The 458→400 gap is mostly lot grade/valuation (the minted lot graded `feed`); the
advice's own share is the 0.9924 multiplier (about −0.76%). The signal was
delivered one day after purchase and used one day after delivery, and the sale
posted.

## Bounds and semantics

`#adviceBoundedMultiplier` (`market-advice.ts:533–555`) clamps
`(value − enginePrice) / enginePrice` to `[-cap, +cap]` and returns
`1 + bounded`, with `cap = min(ADVICE_SALE_PRICE_CAP_BPS, signal.capBps)/10_000`.
`ADVICE_SALE_PRICE_CAP_BPS` is 100 (`market-advice.ts:65`), i.e. 1%.

Because `value` is the *request-day* price observation and `enginePrice` is
*today's* quote, the sign is a mean-reversion mark: if the market fell since the
request the sale is marked up by up to 1%, and if it rose it is marked down. The
source bias (+0.01 to +0.2) shifts that mark upward; the accuracy only changes its
noise. The seed-1 pure probe from stage 2 gave a mean multiplier above 1 for every
source (1.00069 to 1.01), so the mechanism is on average a small rebate rather
than a forecast edge. An agent that bias-corrects the value gets a zero-mean
mark.

## Where the effect does not reach

- `sell_spot` is the only crop sale outlet that reads `adviceSalePriceMultiplier`.
  `settle_elevator` ignores caller price and basis
  (`src/farmbench/tools/registry/logistics.ts:1592–1594, 2108–2111`);
  `sell_direct`, `sell_product`, `send_to_processing` and specialty channels do
  not take a signal reference.
- Basis and HTA signals reach `sign_marketing_contract` and `price_hta`; the HTA
  argument is hidden from the provider schema (stage 5).
- Weather storm/heat signals are read at work-order creation but no advertised
  tool can pass them (stage 5).
- The signal is not consumed by use: within its 3-day freshness window the same
  reference can mark every spot sale.

## What works

- The reference is persisted, freshness-checked, subject-checked and bounded.
- The price change reaches an executed sale and the ledger.
- `truthObservedAt` vs `observedAt` is published as promised.

## What is broken or missing for an AI agent

- The multiplier is computed against the raw quote (`price`) but applied to the
  settled lot price (`baseEffectivePrice`); a heavily discounted lot gets a
  directional adjustment derived from a different number.
- The "timing" decision is not priced as a decision: there is no wait-versus-sell
  value, only a mark attached to the sale that already happened.
- Only `lastPriceSignal` is visible; other delivered signals need remembered refs.

## Fixes

- Compute the drift against the same `settledPricing.priceCentsPerUnit` that the
  multiplier will scale.
- Bias-correct or quality-weight the observation before the multiplier (see F2/F3).
- Publish delivered signals and their remaining freshness in the sales slice.

Related findings: F2, F3, F5.
