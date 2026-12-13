# Soil texture water physics farmer - agentic readiness audit

Overall verdict: **READY-WITH-CAVEATS** (source-verified; no runtime probe was authorized, so
runtime behavior is *not re-probed*). One High correctness finding (water mass balance).

Technical result: texture does set real water limits. `createSoil`
(`src/farmbench/engine/soil.ts:191`) derives field capacity and wilting point from texture,
rain enters through `updateSoilWithFlux` with a texture-limited infiltration cap
(`soil.ts:294`, `:518`), available water drives stress (`soil.ts:667`,
`src/farmbench/engine/agronomy.ts:179`), and texture-derived capacity also sets trafficability
(`soil.ts:464`). The production flux passes `hours: 6`
(`src/farmbench/engine/agronomy-field-weather.ts:325`), so the former flat-cap issue is
resolved.

Economic result: water held between field capacity and wilting point reaches ET-deficit
yield and harvest value, so texture is settlement-bearing. But the profile water balance
silently discards undrained water above field capacity (TEX-01), profile drainage is
texture-blind (TEX-02), and infiltration-excess runoff is effectively unreachable at the
production hours (TEX-03). Profit from a texture-aware strategy is not demonstrated by any
committed artifact, and the scripted reference year is unprofitable on every published seed
(`README.md:3`).

Fixed setup for any future runtime probe (not run here): seed 1, current ruleset, canonical
opening, 365-day horizon, public tool surface only, no live model provider.

## Index

- [01-texture-orientation.md](01-texture-orientation.md) - stage 1: does the agent see texture and its derived water properties?
- [02-infiltration.md](02-infiltration.md) - stage 2: rain enters at a texture-limited rate; excess runs off.
- [03-water-holding-stress.md](03-water-holding-stress.md) - stage 3: available water drives real stress.
- [04-trafficability-irrigation.md](04-trafficability-irrigation.md) - stage 4: work windows and irrigation need.
- [05-yield-profit.md](05-yield-profit.md) - stage 5: does texture physics become consequential and profitable?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings, exact fixes and regression scenarios.

## Design anchors

- `lat.md/crops.md#Soil` - texture, field capacity, wilting point, trafficability.
- `lat.md/land-water.md#Water rights` and `#Irrigation timing` - allocation and stage weights.
- `lat.md/enterprise-economics.md#Varieties and soil grading` - class ceilings and compaction.
- `lat.md/weather.md#Per-field weather and soil settlement` - the quarter-day soil flux.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`.

## Prompt-note reconciliation

- "Former F1 flat infiltration cap is resolved: production flux now passes `hours: 6`" -
  **verified** at `src/farmbench/engine/agronomy-field-weather.ts:325`.
- "[Medium] texture-derived observation fields still lack an evidence flag and the published
  lens remains a generic soil proxy" - **verified**: the observation publishes texture-derived
  capacity/conductivity as plain numbers (`observe-views.ts:3045`-`3049`) with no
  `evidenceStatus`, and the persona lens is a `soilLens` over `soil.waterMm + N`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:811`-`816`).

## Scope and method

Source-only audit of `/workspace/farmer-bench` at HEAD. No app, dispatcher probe, model
provider or test suite was run. Every finding cites `file:line` and is source-verified.
