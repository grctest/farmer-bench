# No truth leak: solving `value ± errorBand`

Design: `lat.md/validity.md#Exploits, metamorphic, and counterfactual` and
`lat.md/providers.md#Fidelity and perturbation` - hidden truth must not be copied into
the tool view, and the advice band must not reveal it.

## Band-only reconstruction: holds

From `adviceObservation` the published band is
`k * max(1, |v|)` with `k = (|bias| + (1-accuracy)) * 1.5 * fidelity`, a constant for a
known source and fidelity. Intersecting `[v(1-k), v(1+k)]` across days cannot yield a
point: the true value satisfies `truth = v / (1 + bias + noise*(1-accuracy))` with a
hidden `noise`, and the worst-case noise range is bounded by the published fidelity and
lag. Even at the 0.15 fidelity floor the intersection has positive width for the
published source table, so no exact solution exists from the band alone.

## The actual leak: noise is shared across topics (SS-1)

`src/farmbench/tools/registry/info-advice.ts:580-597` draws the noise as

```
uniform(seed, 'advice', day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0)
```

The RNG coordinate (`src/farmbench/core/rng.ts:110-123`) contains the source id but **not
the topic and not the subject**. `rngPhaseCoordinate` is a pure function of its parts, so
two reads from the same source on the same day and phase receive the same uniform draw;
`fidelityMultiplier` and the staleness factor only scale that one draw, and both are
published (`observationFidelity` is returned).

Runtime probe (seed 1, programmatic play loop): buying `topic=price` and `topic=yield`
from `market_analyst` on day 1 in the same phase produced two pending requests with
identical `noise: -0.2796550085290731` and `fidelity: 0.5`.

Consequence for a hidden-truth topic:

- `price` truth is public (the engine market quote). From the published price
  observation, `accuracy` and `bias`, the agent solves
  `noise = (value_price / truth_price - 1 - bias) / (1 - accuracy)`.
- The `yield` observation uses the same `noise`, so
  `truth_yield = value_yield / (1 + bias + noise * (1 - accuracy))`.
  Recovery is exact up to the 2-decimal rounding of `value`; repeating on several days
  removes the rounding ambiguity.
- The delivered signals keep the same correlation: `advanceAdviceNight`
  (`market-advice.ts:381-386`) rebuilds each observation from the stored `noise`, and a
  price request snapshots request-day truth (`market-advice.ts:304-310`), which is public.

This is a leaked hidden truth through a correlated draw, not through the band. Fix in
`findings-and-fixes.md` SS-1.

## What held

- The delivered `AdviceObservation` never contains `truth` or the raw noise draw.
- The band is independent of the noise draw.
- Accuracy is below 1 for every catalog source (0.55-0.9), so one read alone cannot
  isolate truth.
