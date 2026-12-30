# 02 — Swath geometry

Stage 2: does a hail day produce a directional swath whose path depends on wind rather than hitting every field equally?

## Mechanism (source-verified)

`src/farmbench/engine/weather.ts#hailSwathIntensity` (line 1651) builds the band
for a `(seed, day, fieldId)`:

- Wind direction defaults to the seeded daily draw (`uniform(..., 'day', 5) * 360`)
  when the caller omits it; the agronomy tick passes `localWeather.windDirectionDeg`.
- Seeded perpendicular offset `±3,000 m` and along-track offset `±10,000 m` place the
  band; default width 600 m (min 50 m).
- Field centroid comes from `fieldLocationFromId` (±5,000 m hash) or a persisted
  `microclimate.locationM`.
- Returns `0` when the perpendicular distance exceeds `width / 2`, otherwise
  `(0.5 + 0.5 * bandStrength) * (0.6 + 0.4 * core)` clamped to `0..1`.

`src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` (line 147) is the
grid path: it rolls a per-field/day probability (`uniform(..., 'grid/<id>/swath', 40)`),
then places a seeded centre with a wind-direction term and returns
`{centreU, halfWidthU, peak, active}` for linear cell falloff.

## What works (runtime-probed)

Seed `'1'`, `hailSwathIntensity` across eight hashed field ids:

```
day 200: F-001 0.71 | F-002 0.43 | F-003..F-008 0.00
day 100: F-005 0.76 only
day 150: all 0 | day 250: all 0
```

The band is directional and depends on field position, not a uniform regional
hit. `tests/unit/engine/reachable-thresholds.test.ts` also pins that the grid
`hailSwathForDay` centre moves when the wind direction changes.

## What is broken or missing

1. **Only one field exists at start.** `createRun({ seed: '1' })` gives a single
   field (`F-001`, 40 acres). The swath's per-field discrimination only becomes
   observable after the agent buys/leases another field, and no tool surfaces how
   many fields the swath covers at once. (`runtime-probed` P1)
2. **Two swath authorities.** The scalar path (`weather.ts#hailSwathIntensity`)
   and the grid path (`weather-field.ts#hailSwathForDay`) use different geometry
   models (perpendicular band vs seeded centre + wind shift), and the grid path
   gates on its own per-field draw. A field can be in-band on one path and out on
   the other. (`source-verified`, F-11)
3. **Band placement is farm-origin-relative, not storm-track-relative.** The
   perpendicular offset is drawn `±3,000 m` about the origin, independent of
   `convectiveCellForDay`; the geometry is a seeded lottery around the origin,
   not a storm that crosses the farm. An agent cannot reason about "the storm
   passed 2 km north" because the storm's own position is a separate draw.
   (`source-verified`)
4. **No precipitation/temperature coupling on the hail day.** `hailSwathIntensity`
   does not consume the day's weather beyond wind direction; a hail event can fire
   on a dry, clear day. The parent docs frame hail as a wind-driven storm, so the
   coupling is cosmetic. (`source-verified`)
5. **Positions are hashes, not selected geography.** `fieldLocationFromId` gives
   arbitrary hashed coordinates; the agent can only learn them via
   `get_observation.fields[].locationM` (not `get_field_status`). See
   [01-orientation.md](01-orientation.md) and F-04.

## Score for the stage

**Pass on geometry, partial on exposure.** The band really is directional and
per-field; the missing storm-position coupling and the second grid authority make
it harder to plan around.

## Fixes

- Collapse `hailSwathIntensity` and `hailSwathForDay` onto one geometry helper so
  scalar and grid settlement cannot disagree (F-11).
- Anchor the band to the day's `convectiveCell` / storm track instead of a fresh
  seeded offset drawn about the origin.
- Publish the computed band (centre, width, wind) for the current/forecast day so
  the agent can see where the swath lies.
- See [findings-and-fixes.md](findings-and-fixes.md) F-04 and F-11.
