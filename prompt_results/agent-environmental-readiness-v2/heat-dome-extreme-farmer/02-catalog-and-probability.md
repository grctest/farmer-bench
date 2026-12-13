# Stage 2 - Catalog and probability

Question: is the dome catalogued with magnitude bands, and does the seeded regime draw it with the stated annual probability?

## Catalog shape

- `catalog/data/events/events.json` defines `heat_dome`: `trigger: temperature`, `annual_probability: 0.1667`, `duration_ticks: 24`, `severity: high`, `affected_systems: [weather, agronomy, livestock, apiary]`.
- `calibrated-weather.ts#CALIBRATED_EXTREMES` adds the calibrated record: `trigger: 'above 35 C for at least 5 July days'`, `returnIntervalYears: {min: 6, max: 6}`, `severityBands.cornPollinationLossPerDay: [0.05, 0.1]` and `severityBands.livestockHeatMortality: [0.015, 0.015]`, with `liveTrigger.kind: 'hot-day-streak'` and `aspirational: true`.
- `events-breadth.ts#EVENT_MAGNITUDES.heat_dome = {low: 0.7, high: 1.3}` exists, but is only read by `eventMagnitude` for display summaries (see stage 4).

## Probability authority

`calibrated-weather.ts#extremeAnnualProbability('heat_dome')` returns `1 / ((6+6)/2) = 0.1667`, matching the catalog. `events.ts#heatDomeArmedForYear` draws

```
uniform(seed, 'events', yearIndex, 'heat-dome-arm', 0) < extremeAnnualProbability('heat_dome')
```

once per year, gated by `extremeEnabled` over `DEFAULT_ENABLED_EXTREME_PACK` (all calibrated extremes by default).

The arm is therefore a true 1-in-6-per-year Bernoulli. But it is **not** the event probability: a dome is created only when the arm is true *and* `hotDayStreak >= 5` on a Night. The realized annual dome rate is `1/6 x P(5 consecutive >= 32 C days in the year)`, which is strictly below the catalog 0.1667 and is not published anywhere (HD-04). The catalog number is an upper bound on arming, not a measured occurrence rate.

[Not re-probed] The realized rate was not measured this run. The earlier audit reported the dome failing to fire on its seeds; the mechanism that makes that likely is confirmed in stage 3, but individual seeds were not re-run.

## Regime interaction

- `createClimateSystem` writes `enabledExtremePack` once and rolls a multi-year regime from `catalog/data/climate/regimes.json`; `heat` has `annual_probability` 0.08 and `temperature_delta_c` 2.5, which raises tMax in a heat year and makes the 32 C streak more likely.
- The arm draw is independent of the regime: a heat-regime year is not more likely to be armed, it is only more likely to satisfy the streak if armed.
- `shockFrequencyMultiplier` is deliberately bypassed for the dome (`isHeatDome ? extremeAnnualProbability('heat_dome') : definition.annual_probability * multiplier`), so difficulty and `heat_dome_response` cannot move the 1-in-6 arm (HD-15).

## Stage verdict

Catalogued with bands: yes (magnitude band 0.7-1.3 and severity bands exist). Drawn at the stated probability: only for arming; the actual dome occurrence is a strictly smaller, unpublished probability.
