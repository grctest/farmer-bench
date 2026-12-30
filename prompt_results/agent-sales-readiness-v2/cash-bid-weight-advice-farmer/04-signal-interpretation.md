# 04 — Signal interpretation

## Question

Can the agent combine bid and advice into a concrete sell decision for a
specific lot?

## The live path

1. `manage_markets action=bid lot_id=<lot>` returns the settleable
   `spotQuoteForLot` quote (`priceCentsPerUnit`), `unit`, `bidCents`,
   `spreadCentsPerUnit`, `bidBasis: 'lot-quote'` and `enablingTool: 'sell_spot'`.
2. To execute, the agent calls `sell_spot` for that lot in the evening phase.
   `sell_spot` settles at `spotQuoteForLot` (grade and buyer standing applied),
   **not** the bid.
3. Alternatively the agent can call `place_limit_order` with a threshold
   derived from the bid; the Night executor fills at the engine quote when the
   close crosses the threshold (`settleLimitOrdersNight`).

## Why the combination is only advisory

- `cashBidCents` and `weightClassAdvice` never persist anything into
  `extendedSystems.infoNetwork`. Searched: zero hits for `infoNetwork` or
  `deliveredSignals` in both market-rhythm files.
- `sell_spot` only honours a caller `signalRef` when it resolves through
  `adviceSaleDecision` (`src/farmbench/engine/market-advice.ts`) to a stored
  `deliveredSignals[signalRef]` (or the legacy `lastPriceSignal`) produced by
  the paid `get_advice` info-economy path. It then applies a capped
  `adviceSalePriceMultiplier` (bounded by `ADVICE_SALE_PRICE_CAP_BPS = 100`).
  A cash bid cannot be passed as `signalRef` and cannot move the quote.
- So the bid is a **decision aid** for timing and comparison only; it is not a
  settlement authority, cannot be attached to the ledger memo, and the actual
  sale price is always the engine quote.

## Fixed-seed probe (`--seed 1`)

```
manage_markets action=bid lot_id=L-PROBE-CORN-1
  -> bidCents: 466, spotQuoteCentsPerUnit: 460, spread: +6, enablingTool: sell_spot

sell_spot lot_id=L-PROBE-CORN-1 quantity=100
  -> OK, cash 10,000,000 -> 10,045,885 (+45,885 for 100 bu, ~458.85/bu net of friction)
```

The bid's +6 cents above spot did not appear in settlement; the client cannot
turn the bid into proceeds.

## Assessment

**Partial.** The agent can indeed read a lot-specific bid and then sell the
same lot, so the *operational* loop is reachable. The *interpretation* edge the
prompt describes — "cash bids and weight advice ... decides when to sell" — is
a manual judgement with no persisted evidence trail. This is the documented
design ("cash bids ... remain advisory, not settlement authorities"), but under
the prompt's rule it is a finding.

Evidence classes: `source-verified`, `runtime-probed`.

## Fix

- Accept `signalRef` values that point at the `manage_markets` bid (persist a
  lightweight `cashBid` record keyed by year/day/crop and emit its reference),
  or add a dedicated `priceBid` topic to `get_advice`; keep the same bounded
  multiplier and memo so the bid becomes traceable evidence.
- At minimum, add `signalPersisted:false` and `settlementBasis:'spotQuote'` to
  the bid response so an agent cannot mistake the print for a fillable price.
