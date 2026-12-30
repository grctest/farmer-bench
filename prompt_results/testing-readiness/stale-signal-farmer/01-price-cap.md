# Price cap

## Scope

`ADVICE_SALE_PRICE_CAP_BPS` must bound an advice-led spot sale to the documented basis points.

## Intent and authority

- [lat.md/marketing-channels.md#Advice-led spot decisions](../../../lat.md/marketing-channels.md)
  publishes the cap as `ADVICE_SALE_PRICE_CAP_BPS = 100` bps (1%); non-price topics must return a
  multiplier of 1, stale/forged references must never move settlement, and `sell_spot` passes only
  the reference, never a price or multiplier.
- [lat.md/information-programs.md#Advice and rumours](../../../lat.md/information-programs.md)
  states paid advice must not reveal ground truth for free.
- [lat.md/providers.md#Fidelity and perturbation](../../../lat.md/providers.md) ties the observable
  tool view to fidelity without exposing canonical state.
- `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` (line 87) and
  `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` (line 563) define and apply the
  bound; `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` consumes it at
  the settlement quote (~line 701).

## Verification (source + runtime)

The cap is applied twice defensively in `adviceBoundedMultiplier`
(`src/farmbench/engine/market-advice.ts:575`):

```ts
const cap = Math.min(
  ADVICE_SALE_PRICE_CAP_BPS,
  Number.isFinite(callerCap) ? Math.max(0, callerCap) : 0,
) / 10_000;
const bounded = Math.max(-cap, Math.min(cap, drift));
```

A caller-supplied `capBps` can only narrow the cap, never widen it.

Fixed-seed probe output (`seed: '1'`):

```text
C.syntheticCap {
  mPos: 1.01,   // value 999999 vs engine price 400, signal.capBps = 5000
  mNeg: 0.99,   // value 1 vs engine price 400
  capBps: 100,
}
C.nonPriceTopicMultiplier 1
```

`mPos = 1.01` shows a tampered `capBps: 5000` is still clamped to the 100-bps constant;
`mNeg = 0.99` shows symmetric downside bounding at 1%. A `yield`-topic signal returns multiplier 1.

End-to-end sale evidence: `bun test tests/unit/final-workers-advice.test.ts` passes
`final-workers: a fresh signal has a bounded economic consequence > sell_spot applies only the
engine-owned capped multiplier` (6 pass, 0 fail). That test asserts
`advicePriceMultiplier ≈ 1.01`, `effectivePriceCentsPerUnit = round(baseline * multiplier)`, and
that a caller pricing key is ignored. `tests/market-advice-settlement.test.ts` (9 pass, 0 fail)
also covers `a forged capBps or caller price key never widens the settled adjustment`.

## State, codes and score effects

- Cap effect: an advice-led spot sale can move the settled price by at most +1% / −1% around the
  engine quote; every other pricing layer (grade, standing, moisture/shrink, fees) still applies.
- A forged or stale reference is rejected before the quote stage — see
  [02-freshness.md](02-freshness.md).
- No state mutation occurs on a rejected signal (`stateHashBefore == stateHash` observed in the
  forged-reference probe); the accepted-sale score effect is bounded to the 100-bps price lift on
  the sold quantity.
- No caller-supplied price, band or multiplier reaches settlement.

## Outcome

**Verified** — `evidence: source-verified + runtime-probed`. Cap is live, server-owned, and
bounded at 100 bps in both directions.
