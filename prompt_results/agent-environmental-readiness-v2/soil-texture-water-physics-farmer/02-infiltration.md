# Stage 2 - Infiltration of a rain event

Goal: rain enters at texture-limited capacity and the excess runs off.

Status: **the cap exists but almost never binds; the runoff leg is effectively inert.**

## What works

- Infiltration capacity is texture- and organic-matter-derived:
  `hydraulicConductivityMmPerHour` is 120/60/25/15/8/3 mm/h for sand..clay scaled by
  `(1 + OM/100)`, and `infiltrationCapacityMm` is twice that (`src/farmbench/engine/soil.ts:275`-`299`).
- `updateSoilWithFlux` computes `infiltrationCapacityMmForEvent = capacity * hours`,
  infiltrates `min(precip, capacity)`, and books the remainder as runoff
  (`soil.ts:528`-`537`). The production flux passes `hours: 6`
  (`src/farmbench/engine/agronomy-field-weather.ts:325`).
- Water that does not infiltrate is visible: `waterFlux.runoffMm` feeds
  `runoffForField`/erosion and ponding (`agronomy-field-weather.ts:352`-`391`).

## What is broken or missing

- The cap is far above realistic rain at the production window. Per quarter-day,
  silt_loam can infiltrate `15 * 2 * 6 = 180 mm`, loam 360 mm, sand 1,440 mm; even clay
  infiltrates 36 mm. Daily precipitation is capped at 150 mm (`weather.ts:224`), i.e. at
  most 37.5 mm per quarter-day. For every texture except clay at the extreme cap,
  infiltration-excess runoff is exactly zero, so texture does not actually limit rain
  entry. Runoff that does occur comes from the separate slope/cover curve, not from
  texture. See TEX-03.
- Profile drainage above field capacity ignores texture: `gravityDrainage` is
  `excess * (1 - retention) * hoursScale` (`soil.ts:546`), and `drainageRateMmPerHour`
  appears only in the ponded-depth readout (`soil.ts:583`-`586`). Clay therefore sheds
  excess water as fast as sand. See TEX-02.

## Fix

Calibrate the infiltration table against realistic short-duration intensities (e.g. use
mm/h that bind during a 25-50 mm convective event), or justify the huge values as
"capacity over the full six-hour window" and change the event math. For drainage, use
`drainageRateMmPerHour(texture) * hoursScale / 24` as the profile drainage capacity instead
of an unbounded share of excess.

Positive regression: a clay field sheds water more slowly than sand and a heavy burst can
exceed infiltration on fine textures.

Negative regression: a dry field below capacity still drains nothing and ET is unchanged.
