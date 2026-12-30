# 2. Catalog and probability

Scope: is the dome actually catalogued with magnitude bands, and does the seeded
regime draw it with the stated annual probability?

## What works

- **Catalogued.** `src/farmbench/catalog/data/events/events.json` has
  `id: "heat_dome"`, `annual_probability: 0.1667`, `duration_ticks: 24`,
  `severity: "high"`, `affected_systems: ["weather","agronomy","livestock","apiary"]`.
- **Calibrated metadata.** `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`
  carries the `heat_dome` record: trigger `"above 35 C for at least 5 July days"`,
  `returnIntervalYears: {min:6,max:6}`, severity bands
  `cornPollinationLossPerDay: [0.05, 0.1]` and
  `livestockHeatMortality: [0.015, 0.015]`, with a `liveTrigger` kind
  `hot-day-streak` (32 °C × 5 days) and `aspirational: true`.
- **Probability plumbing.** `extremeAnnualProbability('heat_dome')` returns
  `1/6 = 0.16666…`; `extremeEnabled` gates on the enabled pack (all eight
  calibrated extremes are on by default via `DEFAULT_ENABLED_EXTREME_PACK`);
  `heatDomeArmedForYear` draws
  `uniform(seed,'events',yearIndex,'heat-dome-arm') < extremeAnnualProbability('heat_dome')`.
- **Magnitude band defined.** `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`
  has `heat_dome: { low: 0.7, high: 1.3 }`; `eventMagnitude('heat_dome','high')`
  resolves to `1` (midpoint), and `summarizeEventBreadth` publishes it.

### Runtime measurement of the arm roll

A seeded sweep of `heatDomeArmedForYear` over 1,000 seeds (`seed` "0"–"999")
returned **176 armed** = **17.6 %**, statistically consistent with the catalogued
1-in-6 (`runtime-probed`). So the *arm roll itself* matches the stated annual
probability.

## What is broken or missing

**The effective probability of the dome firing is ~0.5 %, not 1-in-6.**
`createEventSystem` only fires when an armed year *also* has a 5-consecutive-day
≥32 °C streak in the seeded weather. The two draws are independent:

| Gate | Rate over 1,000 seeds |
|---|---|
| `heatDomeArmedForYear` true | 176 / 1000 = 17.6 % |
| any 5-day ≥32 °C streak in the year | 24 / 1000 = 2.4 % |
| **both (dome actually fires)** | **5 / 1000 = 0.5 %** |

The five firing seeds were `151` (day 136), `468` (139), `646` (148),
`863` (143), `906` (144). `--seed 1` is not armed and its max streak is 2 days,
so the audit seed never sees a dome (`runtime-probed`).

Also:

- The magnitude band `EVENT_MAGNITUDES.heat_dome` (0.7–1.3) never scales the
  dome's settlement effect. `armCatalogEvent` / `createEventSystem` stamp a
  fixed `impactBandMidpoint = extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay') = 0.075`,
  so every dome is exactly 7.5 %/day flowering loss regardless of magnitude or
  severity. The band is display-only.
- `heat_dome_response` lifecycle driver and the `heat-dome-response-year`
  scenario claim "elevated shock frequency so heat-dome arming and heat stress
  reach settlement", but set `shockFrequencyMultiplier: 2`; the dome path reads
  only `extremeAnnualProbability` and ignores the multiplier, so the scenario
  has no effect on the dome.
- `lat.md/weather.md` still documents `HEAT_DOME_REQUIRED_HOT_DAYS (1 day)`
  while the code and `get_extreme_outlook` publish 5.

## Evidence

- Runtime: 1,000-seed sweep of `heatDomeArmedForYear` and `hotDayStreak`;
  firing-seed enumeration (5 seeds); seed-1 check.
- Source: `src/farmbench/catalog/data/events/events.json`,
  `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`,
  `#extremeAnnualProbability`, `#extremeEnabled`,
  `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`,
  `src/farmbench/engine/events.ts#heatDomeArmedForYear`, `#createEventSystem`.
- Docs: `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/validity.md`.

## Stage verdict

**Partial.** Catalogue, magnitude band and 1-in-6 arm roll are real; the
dome's realised annual occurrence is ~1-in-200 because the weather streak gate
is not conditioned on the armed year.
