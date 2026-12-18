# Stage 4 - Hail exposure

Question: does a field's hail risk multiplier change damage from the same
swath?

## What works (source-verified)

- `src/farmbench/engine/agronomy.ts` lines 1774-1783 compute the swath with the
  field's resolved `microclimate.locationM`, and lines 1789-1804 pass
  `microclimate.hailRiskMultiplier` into
  `src/farmbench/engine/weather.ts#hailDamageForField` (1628-1637), which
  multiplies regional x swath x risk and clamps to 0..1. Two fields under the
  same regional swath therefore differ by profile on the scalar agronomy path.
- The multiplier is part of the resolved profile and is validated in
  `hailDamageForField` (non-negative clamp) and in
  `standardCellWeatherFor` (weather-field.ts 432-437).
- Hail damage reaches stand quality (`hailQualityFactor`, agronomy.ts 1805-1813
  and 1848), kill gates (1894) and the observed `hailDamagePct` (1974-1975).
- The hail alert (`observe-alerts.ts` 1328-1335) names
  `get_field_microclimate` as the enabling tool, and that tool publishes
  `hailRiskMultiplier`.

## Gaps for an agent

- **Two independent hail swath models.** (Medium - M4.) The scalar path uses
  `weather.ts#hailSwathIntensity` (1576-1625): a farm-plane band with +-3,000 m
  perpendicular and +-10,000 m along-track offsets, a 600 m default width, and
  a background share of 0.3 regional intensity outside the band (agronomy.ts
  1798-1802, `HAIL_BACKGROUND_INTENSITY_SHARE`). The grid path uses
  `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` (147-193): a
  unitless cross-field band in column fractions with a different seeded draw
  and a different peak, applied as `(1 - 0.5 * hailSwath01)` to physical
  quality (`src/farmbench/engine/spatial/grid-tick.ts` 940-947 and 1156-1158)
  with no background share. The same field and day can be inside one swath and
  outside the other, and a field with `hailRiskMultiplier: 0` still takes the
  scalar background damage because the multiplier is not applied on that
  branch. There is also no pre-event tool that projects the swath or the
  resulting per-field intensity - `get_field_microclimate` shows the
  multiplier and the local weather only.
- **The grid ignores the multiplier unless an unreachable flag is on**
  (Medium - M2): `cellDelta` receives `hailRiskMultiplier` only from the
  `microclimateGridCouplingEnabled` branch (grid-tick.ts 1682-1689), and that
  flag has no tool or CLI surface.
- **The multiplier is caller-writable for free** (High - H1):
  `set_field_microclimate` clamps it to 0..3 (quotes.ts 1063-1071) with no
  cost, so an agent can shelter every field before a storm.
- **The catalog values are unregistered** (Medium - M5): the 0.75-1.45
  multipliers in `MICROCLIMATE_CATALOG` (weather.ts 768-814) have no
  `SOURCE_REGISTER` row or evidence status.

## Verdict

**Functional in the scalar settlement path, duplicated in the grid path, and
gameable through the setter.**
