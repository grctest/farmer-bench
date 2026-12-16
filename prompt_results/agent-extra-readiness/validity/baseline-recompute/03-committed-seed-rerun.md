# Stage 3 - Committed-seed rerun

## Does a rerun actually reproduce the baseline run?

**Yes (source-verified).** `evaluateRecomputedBaselineReleaseGate`
(baselines.ts:245-291) loops over supplied baselines with driverId
`null`/`cash_out` and calls:

```ts
runLifecycleDriver(baseline.driverId, baseline.seed, days)   // days = 365 default
```

It also unions the baseline seeds with the `survivalistNavBySeed` keys
(254) and re-runs the survivalist heuristic for each seed through
`recomputeHeuristicNavs` (294-332), either by calling
`runLifecycleDriver('survivalist', seed, days)` or an injected
`recomputeSurvivalistNav`.

The driver execution is the shipped lifecycle-driver path
(`src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver`), the same one
`scripts/reference-year.ts` uses for lens counterfactuals, so it is a real
365-day simulation, not a stored number.

## Caveats

- `days` is caller-overridable (`RecomputedBaselineOptions.days`); a caller could
  run a shorter horizon and still compare against the committed 365-day rows,
  which would fail - so the override cannot make a false baseline pass unless
  the supplied file was also made for that horizon.
- The rerun runs sequentially; there is no parallelism or caching.
