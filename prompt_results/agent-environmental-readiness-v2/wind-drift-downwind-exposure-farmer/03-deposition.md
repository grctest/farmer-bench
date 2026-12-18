# Stage 3 - Deposition

## What works (source-verified)

- `driftDepositionFactor` is continuous and bounded: zero inside the buffer or
  at zero distance, a cos^2 taper to zero at 90 degrees off the wind, linear
  distance decay, and a wind push `0.4 + 0.6 * min(1, windMs / 12)`, clamped to
  0..1 (weather.ts 1650-1682).
- It has real consumers: complaint settlement via
  `sprayDriftExposureFromGeometry` (crop-interventions.ts 287-302, 388), bee
  exposure (bees.ts 250-256), spray efficacy deposit loss (crop-operations.ts
  1028-1064), and the observation `driftGeometry` (observe-views.ts 826-848).

## Gaps for an agent

- Inside the buffer the factor is exactly zero, and the buffer widens with
  wind, so the nearest targets lose exposure as wind rises (WD-H3).
- Direct callers use the default 2,000 m horizon, which is exactly zero past
  2 km; settlement passes `distance * 2` and gets 0.5 (WD-L1, prior L1).
- The deposition readout and settlement use different field-location
  authorities (`publishedFieldWeatherForField` vs `fieldLocationFromId`)
  (WD-L7).
- Settlement's wind comes from raw `dailyWeather`, the observation's from the
  regime-adjusted path (WD-M6).
- The deposition number is published in `get_field_status`, but not on the
  spray order preview or dry run (WD-M3).

## Verdict

**Functional**: continuous, bounded, directional and wired. It is **not
monotone** in wind near the buffer, and its horizon and location basis are not
shared across callers. See WD-H3, WD-L1, WD-L7.
