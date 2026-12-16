# Stage 2 — Bid generation

**Question:** does `cashBidCents` emit a seeded noisy bid tied to a real market
close?

## What the source shows

- `src/farmbench/engine/market-rhythm.ts#cashBidCents(state, crop, seed,
  basePriceCentsPerUnit?)` resolves the base from the explicit lot quote when
  supplied, else `state.market?.pricesCents[crop]`; it returns `null` when the
  quote is absent or non-positive.
- Noise is `uniform(seed, 'markets.report', state.clock.day, 'bid:<crop>', 0)`,
  mapped to `0.98 + cadence * 0.04` and rounded with a 1-cent floor. So the bid
  is a ±2% seeded band around the real close, addressed by day and crop on the
  dedicated report stream.
- It mutates nothing: read-only by construction.

## Verdict

**Works.** The bid is anchored to state and reproducible; it is intentionally a
noisy *read*, not a settlement price. No gap.

## Evidence

Source-verified: `engine/market-rhythm.ts#cashBidCents`.
