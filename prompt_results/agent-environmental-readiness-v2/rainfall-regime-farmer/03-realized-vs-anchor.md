# Stage 3 - Realized rain versus anchor

Daily precipitation accumulating against the Ames anchor; is a gap actually
detectable, and is it the right gap?

## What works

- `AMES_ANCHOR` publishes the station ids, 1991-2020 normal of 959 mm annual
  precipitation, 9.2 C mean temperature, 101.8 wet days, 15.3 MJ/m2/day solar
  and 3.2 mm/day et0 at a 0.25 mm wet-day threshold
  (`src/farmbench/engine/calibrated-weather.ts:18-31`). `source-verified`.
- `amesPrecipitationAnchorGapForSeason(realizedPrecipMm, dayOfYear)` pro-rates
  the annual anchor to the season day and returns realized minus expected
  (`calibrated-weather.ts:53-67`). The observation uses it with the
  season-to-date precipitation recomputed from day 1 and with the current day
  (`src/farmbench/engine/observe-views.ts:1751-1763`, `1819-1827`, `3036-3042`).
  `source-verified`.

## Gaps

- **The live generator's mean annual precipitation is 805 mm, not 959 mm.**
  `MONTHLY_NORMALS` sum to 805 (`src/farmbench/engine/weather.ts:196-213`), and
  `LIVE_NORMAL_ANNUAL_PRECIP_MM` states the same total
  (`calibrated-weather.ts:33-36`); `amesPrecipitationAnchorGapMm()` returns
  `959 - 805 = 154 mm` (`calibrated-weather.ts:39-41`). Because
  `dailyWeather` scales each wet-day Gamma amount to
  `monthlyNormal / monthLength`
  (`weather.ts:396-412`), expected annual rain is 805 mm by construction. A
  normal year therefore reads a season anchor gap near -154 mm at day 365,
  which an agent will interpret as a dry year. `source-verified` by
  arithmetic; the realized value for a seed is `not re-probed`.
- The helper that documents the discrepancy (`amesPrecipitationAnchorGapMm`)
  has no production caller; the observation compares realized rain to the
  anchor, not to the generator's own normal. `source-verified` (grep across
  `src/`).
- `dailyAnchorGapMm` passes `dayOfYear = 1` with a single day's precipitation
  (`observe-views.ts:1819-1822`). It is arithmetically a one-day comparison,
  but the name and the `ForSeason` helper invite reading it as a season gap.
  Low severity, but ambiguous for an agent. `source-verified`.

## Agent consequence

A gap is detectable, but it is systematically biased: the agent is told it is
154 mm behind normal in an average year. Any regime decision that compares
season-to-date rain with the anchor inherits that bias.
