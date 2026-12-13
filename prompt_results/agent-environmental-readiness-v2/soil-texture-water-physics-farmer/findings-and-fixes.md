# Findings and fixes - soil texture water physics

Ranked Critical / High / Medium / Low. Every finding is source-verified at file:line.
No runtime probe was authorized, so no finding is runtime-probed.

Counts: Critical 0, High 1, Medium 2, Low 4.

## TEX-01 - Water above field capacity is silently discarded after partial drainage

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/soil.ts:518`-`566` (`gravityDrainage` at `:546`, clamp at
  `:563`-`566`), leaching at `:605`-`610`.
- Why: `excessWaterMm = water + infiltrated - fieldCapacity`, but only
  `excess * (1 - retention) * hoursScale` is drained. With the production `hours: 6`
  (`hoursScale` 0.25, retention 0) and the final clamp to field capacity, 75% of the excess
  disappears per quarter-day tick: it is not runoff, not ponded water and not drainage. The
  water balance fails to close, nitrate leaching/denitrification read an understated drainage
  and WFPS, and the ponded estimate is understated. Texture sets the capacity, so the defect
  is largest on fine textures.
- Exact fix: after `gravityDrainage`, compute
  `const unreported = Math.max(0, soil.waterMm + infiltrated - gravityDrainage - tileDrainage - soil.fieldCapacityMm)`
  and add it to `drainage` (or route it to the ponded term) before building `waterFlux`.
  Keep the saturation/WFPS inputs unchanged.
- Regression, positive: 20 mm infiltrated at capacity reports ~20 mm drainage over the day,
  a higher leaching flux, and a closing balance
  `waterIn = drainage + ET + waterDelta + runoff + ponding`.
- Regression, negative: a field below capacity drains zero and keeps its current ET/water
  result; tile drainage is unchanged.

## TEX-02 - Profile drainage is texture-blind

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/soil.ts:542`-`546`, `:583`-`586`; `drainageRateMmPerHour`
  (`:302`) has no caller other than the ponded readout.
- Why: gravity drainage of water above field capacity is an unconditional share of excess;
  clay (2 mm/h) drains as readily as sand (90 mm/h). Hydraulic conductivity is published and
  agent-visible but does not govern profile drainage.
- Exact fix: cap gravity drainage at
  `drainageRateMmPerHour(soil.texture) * hoursScale / 24` (plus tile drainage), or document
  that above-field-capacity drainage is intentionally texture-independent.
- Regression, positive: fine textures hold water longer after a heavy rain.
- Regression, negative: dry fields and existing RNG draws are unchanged.

## TEX-03 - Infiltration-excess runoff is effectively unreachable

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/soil.ts:294`-`299`, `:528`-`537`;
  `src/farmbench/engine/agronomy-field-weather.ts:325`; `src/farmbench/engine/weather.ts:224`.
- Why: at `hours: 6`, capacity per quarter-day is `2*K*6` - 180 mm for silt loam, 36 mm for
  clay - while daily precipitation is capped at 150 mm (37.5 mm per quarter-day). For every
  texture except clay near the extreme cap, infiltration always equals precipitation, so the
  "excess runs off" leg of the persona is inert and texture never limits rain entry.
- Exact fix: recalibrate the infiltration table so realistic burst intensities can exceed it,
  or change the window math (e.g. use intensity over the event, not 6 h of capacity).
- Regression, positive: a heavy burst produces texture-dependent runoff on fine textures.
- Regression, negative: light rain still fully infiltrates on all textures.

## TEX-04 - Six textures collapse to three field-capacity/wilting-point pairs

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/soil.ts:159`-`175`.
- Why: sand = sandy_loam (120/40), loam = silt_loam (200/80), clay_loam = clay (260/110), so
  the named texture resolution is not reflected in water holding even though hydraulic
  conductivity differs.
- Exact fix: give each texture its own calibrated band, or state the pairing as intentional
  in `lat.md/crops.md#Soil`.
- Regression, positive: a silt loam holds more water than a loam if that is intended.
- Regression, negative: existing textures keep their values if the table is documented instead.

## TEX-05 - Texture-derived observation fields lack an evidence flag

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/observe-views.ts:3045`-`3049`; `observability.ts:2692`-`2693`.
- Why: field capacity, wilting point and hydraulic conductivity are texture lookups published
  as plain numbers; the agent cannot tell them from measured values.
- Exact fix: attach `evidenceStatusFor(...)` (or the existing provisional label) beside those
  values.

## TEX-06 - No general stress-onset readout for most crops

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/observability.ts:914` (sorghum only);
  `src/farmbench/engine/agronomy.ts:179`-`213`.
- Why: `waterStress`/`etDeficitFactor` are published only for sorghum; other crops expose raw
  water values, so the agent must re-derive onset.
- Exact fix: publish `availableWaterFraction` and `etDeficitFactor` per crop on
  `get_field_status`, reusing the existing helpers.

## TEX-07 - The persona's lens is a generic soil proxy

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts:811`-`816`.
- Why: `soil-texture-water-physics-farmer` is a `soilLens` over `soil.waterMm + N` with arms
  `loam`/`compacted-clay`; it does not vary texture-driven physics or irrigation timing, so no
  published artifact measures the persona's edge.
- Exact fix: add a paired texture/irrigation counterfactual or document the proxy explicitly.
