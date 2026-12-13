# Stage 2 - Swath geometry

Question: does a hail day produce a directional swath whose path depends on wind rather than hitting every field equally?

## Field-level authority: `weather.ts#hailSwathIntensity`

- Location: the field's persisted microclimate `locationM` if set, otherwise `fieldLocationFromId(fieldId)` - an FNV-1a hash of the id mapped to a +/-5,000 m square.
- Wind: caller `windDirectionDeg` (agronomy passes the local day's `windDirectionDeg`), otherwise the same seeded daily direction `uniform(seed,'weather',day,'day',5) * 360`.
- Geometry: the field position is projected onto the wind track: along-track offset `(u1-0.5)*20,000` m and perpendicular offset `(u0-0.5)*6,000` m, both seeded per day on the `'hail-swath'` phase. The perpendicular distance is compared with `width/2` (default 600 m, minimum 50 m).
- Intensity: linear band taper `bandStrength = 1 - perpendicular/(width/2)`, times a core draw, `(0.5 + 0.5*bandStrength) * (0.6 + 0.4*core)`, so in-band values run 0.3..1.

This is genuinely directional and field-specific: two fields kilometres apart do not share a hit, and changing the wind rotates the band.

## Cell-level authority: `spatial/weather-field.ts#hailSwathForDay` + `cellDelta`

- A per-field/day activation roll on phase `grid/<fieldId>/swath` salt 40 (agronomy passes probability 1 while a hail event is active).
- `centreU` in field-column fraction from a seeded centre (salt 41) plus `placementU` from the field's x displacement and `0.25 * cos(direction) * (seededCentre - 0.5)`.
- `halfWidthU` 0.05..0.20 of the field span (salt 42), `peak` 0.35..1 (salt 43).
- Per cell, `hailSwath01 = clamp(1 - |columnFraction - centreU|/halfWidthU) * peak * shelter`, where `shelter` is the microclimate `hailRiskMultiplier`.

## Why the two disagree

They are independent formulas with different units (metres versus field-span fraction), different width models, different wind coupling (full 2-D projection versus a cosine shift of the centre), and different RNG phases/salts (`'hail-swath'` 0/1/2 versus `grid/<field>/swath` 40-43). A field can be outside the field-level band while its grid cells are marked hail-hit, or the reverse (HS-04).

Downstream, they also price damage differently: the field path uses the stage-weighted `yield.ts#hailDamageFactor`, while the grid path applies a flat `(1 - 0.5 * hailSwath01)` to the physical quality channel (`spatial/grid-tick.ts`).

## Stage verdict

Directional swath: yes at both levels. Single coherent geometry: no - two authorities.
