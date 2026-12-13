# Stage 2 - Trigger

Does the seeded draw add the published maximum and minimum uplift only on eligible summer
days?

**Verdict: YES, with coupling gaps.**

## Source path

`src/farmbench/engine/weather.ts#heatSpikeUpliftC` (lines 1340-1351):

```
const month = weatherMonthForRunDay(day);
const active = month >= 6 && month <= 8 &&
  bernoulli(HEAT_SPIKE_PROBABILITY, seed, 'weather', day, 'heat-spike', 0);
return active
  ? HEAT_SPIKE_MIN_UPLIFT_C +
      (HEAT_SPIKE_MAX_UPLIFT_C - HEAT_SPIKE_MIN_UPLIFT_C) *
        uniform(seed, 'weather', day, 'heat-spike', 1)
  : 0;
```

It is applied exactly once by whichever regime applier runs:

- `applyClimateRegime` (lines 1400-1409): `tMaxC += spike`, `tMinC += spike * 0.4`;
- `applyClimateRegimeState` (lines 1946-1949): the same uplift on top of the catalog regime
  delta.

`resolveWeatherForDay` (lines 1988-2032) chooses one of the two, so the draw cannot be
applied twice. `weatherForRunDay`/`weatherForStateRead` therefore return spiked weather to
every caller that uses them.

## What works

- Eligibility is a real month gate (June-August, crop-year months 6-8).
- The draw is seeded by day and a named stream, so it is deterministic and replayable.
- Both maximum and minimum temperature move (0.4x on the minimum).

## What is weak

- `HEAT_SPIKE_PROBABILITY` is a flat 0.05 regardless of climate regime (`heat`, `drought`)
  or of an armed heat dome. A heat year does not raise the routine spike chance, and the
  two heat draws are independent and can stack with no combined cap (SHS-02).
- `dailyWeather` itself does not include the spike; the uplift lives in the regime appliers.
  Callers that call `dailyWeather(seed, day)` directly (e.g. greenhouse disease,
  transplant chill, egg storage, the FEC draw) never see it (SHS-05). The crop, livestock
  and worker paths audited here all use the regime-aware resolvers.
- No run-config toggle disables or fixes the spike (SHS-03).

## References

- Design intent: `lat.md/weather.md#Daily weather`,
  `lat.md/weather.md#Climate regimes`.
- Source: `src/farmbench/engine/weather.ts#heatSpikeUpliftC`,
  `src/farmbench/engine/weather.ts#applyClimateRegime`.
