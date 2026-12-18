# Stage 2 - Catalog and probability

## What works (source-verified)

- `CALIBRATED_EXTREMES` includes `heat_dome` with a 6-year return interval,
  severity bands `cornPollinationLossPerDay: [0.05, 0.1]` and
  `livestockHeatMortality: [0.015, 0.015]`, source basis, a `liveTrigger` note
  and an `aspirational` flag
  (`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`, lines
  353-367).
- `extremeAnnualProbability(id)` is `1 / midpoint(returnIntervalYears)` - for
  the dome exactly 1/6 - and `extremeEnabled` gates it by the enabled pack
  (`DEFAULT_ENABLED_EXTREME_PACK` enables all).
- `heatDomeArmedForYear(seed, yearIndex, pack)` draws
  `uniform(seed,'events',yearIndex,'heat-dome-arm',0)` against that probability
  (`src/farmbench/engine/events.ts`, lines 648-658), and
  `createEventSystem` uses the calibrated probability for the dome rather than
  the catalog value (lines 776-781).
- `EVENT_MAGNITUDES.heat_dome` is `{low: 0.7, high: 1.3}`
  (`src/farmbench/engine/events-breadth.ts`, line 20), and the catalog event
  carries `annual_probability: 0.1667`.

## Gaps for an agent

- **The published 1-in-6 is an upper bound, not the realized rate.** A dome
  also requires a five-day streak at >= 32 C (events.ts:791-796), so
  `P(dome) = 1/6 x P(streak | armed) < 1/6`. July's neutral normal is 30 C tMax
  (weather.ts:240-257), the heat regime adds only 2.5 C
  (`catalog/data/climate/regimes.json`), and the summer heat spike is a 5%
  daily draw (weather.ts:263-267, 1374-1385), so the streak is far from certain.
  `lat.md/weather.md`, `lat.md/events-markets.md` and
  `lat.md/environmental-systems.md` nevertheless publish "heat dome one in six"
  / "stays at 1-in-6". This is the residual of old H1 (High).
- **Two probability authorities for one hazard** (old L1, still present): the
  catalog's `annual_probability: 0.1667` versus
  `extremeAnnualProbability('heat_dome')` = 1/6. They agree only by rounding,
  and the catalog value is no longer read by the dome trigger.
- **The declared trigger is not the live trigger.** The catalog declares
  "above 35 C for at least 5 July days"; the live path is 32 C x 5 days with a
  July gate that is opt-in. The `aspirational` flag and the live-trigger note
  exist but are only returned through the unreachable `includeDeclaredTrigger`
  argument (N4).
- `EVENT_MAGNITUDES.heat_dome` is defined but no dome settlement reads it
  (N13).

## Verdict

**Catalogued and seeded, but the effective annual probability is strictly
below the published 1-in-6.** No runtime probe was run.
