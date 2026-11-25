# Heavy-rain crusting farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.** Crusting is no longer dead code: a real post-plant rain accumulator drives an emergence loss that feeds stand quality and yield, and replant work orders settle seed/labor cost into a fresh stand. The remaining core gap is that the **population-based replant trigger is effectively unreachable from crusting at a normal seeding rate** — one capped 35% emergence loss cannot cross the corn 18,000 / soybean 65,000 plants-per-acre thresholds — and the legacy `crustingStandFactor` helper is still unwired.

**Lens:** heavy rain after planting crusts the soil, cuts emergence, and forces replant decisions; 365-day, fixed-seed, public-tool-surface season. No live model provider was invoked.

## Stage docs

1. [Orientation](stage-1-orientation.md)
2. [Planting into a rain-prone window](stage-2-planting-into-a-rain-prone-window.md)
3. [Heavy-rain crusting](stage-3-heavy-rain-crusting.md)
4. [Population assessment](stage-4-population-assessment.md)
5. [Replant execution](stage-5-replant-execution.md)
6. [Stand recovery and yield effect](stage-6-stand-recovery-and-yield-effect.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/crops.md` — planting timing and weather losses (crusting emergence loss, replant triggers).
- `lat.md/weather.md` — daily weather, forecasts, field weather.
- `lat.md/spatial-realism.md` — per-field weather behind uneven emergence.
- `lat.md/land-water.md` — trafficability and field access after rain.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — planting work orders, observation reads, schema fallbacks.
- `lat.md/scoring.md`, `lat.md/environmental-systems.md` — NAV consequences and the environmental-readiness integration claim.

## Key source symbols

- `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#REPLANT_TRIGGERS`, `#replantTriggered`, `#crustingStandFactor` (dead), `#PLANTING_SLOPES`, `#calibratedPlantingSoilTempGate`.
- `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (:1270), `#withStandTelemetry` (:1243).
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` (:569) — crust loss → `physicalQuality` (:1000-1003), telemetry (:1155-1170).
- `src/farmbench/engine/crop-completion.ts` — replant-aware `applyPlantCompletion` (:435-475).
- `src/farmbench/tools/registry-work-order-planting.ts` — `REPLANT_REQUIRED` gate (:263-296).
- `src/farmbench/engine/soil.ts#isTrafficable` (:575), `#soilTrafficabilityReason` (:410).
- `src/farmbench/engine/observe.ts#buildObservation` (:1179), `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` (:738).
- `src/farmbench/tools/registry/observability.ts#getFieldStatus` (:184), `getReplantAdvice` (:1258).
- `src/farmbench/tools/input-schema-fallbacks.json` — `plant_field` exposes `replant`, `populationFactor`, `trafficOverride`, `fieldId`.

## What works

- Orientation sees soil temperature, texture, recent rain (`rainMmLast24h/48h`, `seasonPrecipMm`), trafficability reason, and a 7-day forecast with confidence bands.
- Heavy-rain crusting is a **real, live state mutation**: `cropWeatherStress` computes `crustLossFraction`, reduces emerged population, and `crustEmergenceFactor` multiplies `physicalQuality` every tick, so the crust penalty reaches cumulative quality and settled yield.
- Replant is a real work-order path: `plant_field` with `replant: true` survives a failed/thin stand, `crop-completion.ts` clears the stand and re-books seed, and `scheduler.ts#...` creates a replant order from advice.
- Alerts and reads surface crust loss, emerged population, target and `replantRecommended` before/at the decision.

## What is broken / missing

- **Replant trigger unreachable from crusting** at full population: max one 35% loss (20,800 corn plants vs 18,000 threshold; 87,750 soybean vs 65,000).
- Crust rain is a synthetic `prev*0.875 + precip/4` accumulator (`crop-zones.ts:1279-1282`), not the real `field.rainMmLast48h` that the season already records (`agronomy.ts:817`).
- `crustingStandFactor` (legacy curve) has no callers; the calibrated `crustingEmergenceLossFraction` replaced it, but the duplicate remains.
- Whole-field planting uses the legacy `PLANTING_SLOPES` soil-temp gate (warn-only); `calibratedPlantingSoilTempGate` is only used in `validateZonePlant` (`crop-zones.ts:325`).
- No crust/replant counterfactual in `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`); seed 1 of the scripted reference year is unprofitable (`docs/reference/scripted-year-baseline.json:16-21`).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked items and fix order.
