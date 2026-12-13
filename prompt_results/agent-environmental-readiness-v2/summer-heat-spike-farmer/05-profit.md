# Stage 5 - Profit

Does a fixed-seed spike year settle a real loss versus a counterfactual seed without the
spike?

**Verdict: REAL LOSS REACHABLE; NO CONTROLLED COUNTERFACTUAL.**

## Mechanism

On a spike day (5% of June-August days, +5-9 C max, +2-3.6 C min):

- **Crops:** flowering stands accumulate hot days and multiply thermal quality by
  `floweringHeatYieldFactor` (stage 3), lowering biological yield, harvested lots and NAV.
- **Livestock:** thermal bands lower intake and gain, raise mortality and heat realized
  loss cents (stage 4), lowering herd value in NAV.
- **Workers:** the Night injury rate is multiplied by `heatInjuryFactor` (up to 2.4x at
  50 C), raising the chance of a paid injury and lost labour.

## Why it is not measurable today

The spike is a seed/day draw with no toggle or override. Comparing two seeds changes
everything else (rain, prices, pests, work windows), so a spike-versus-no-spike difference
cannot be attributed. There is no paired lens and no run-config flag to disable or fix the
spike (SHS-03).

## Magnitude caveat

With a 5% daily chance over about 92 summer days, roughly 4-5 spike days per year are
expected, but the draw is per-day and seed-dependent, so a given seed may see none. The
uplift is modest (5-9 C), and flowering loss only applies to stands in the flowering stage
on those days, so the realized loss is smaller than a heat-dome event. The exact cash delta
is **not re-probed**.

## Fix sketch

Add a `heatSpikeMode` run option (`seeded` default, `off`, `fixed:<upliftC>`), expose it in
the observation, and add a two-arm lens on one seed that publishes crop yield, livestock
health and worker injury deltas.

## References

- `lat.md/scoring.md`, `lat.md/community-welfare.md#Animal care`.
