# Findings and fixes - drought and heat at bloom

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Anthesis heat never reaches bee pollination, honey or colony health

- Evidence: flowering heat is applied to the crop stand by
  `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` /
  `timing-curves.ts#floweringHeatYieldFactor`, but the bee side -
  `src/farmbench/engine/bees.ts#pollinationFactor`,
  `#updateColony` nectar flow and
  `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` -
  reads no heat term. The prompt's caveat records this.
- Impact: a heat-blasted bloom reduces crop yield but the apiary and pollination contract do not notice; the agent has no way to see the loss on the bee side.
- Fix: derive a `bloomHeatFactor` from `FLOWERING_HEAT_RULES` for the field's crop/stage and thread it into `canonicalPollinationFactor` (pollination efficacy) and the colony bloom multiplier; persist it on the stand so both gates agree.

## Medium

### M1. Apiary drought severity is a local ladder, not `droughtSeverityForState`

- Evidence: `src/farmbench/engine/bees.ts` line 1123 derives severity from `isEventActive('drought')`, while `src/farmbench/engine/water-rights.ts#droughtSeverityForState` is the shared authority consumed by irrigation and water rights.
- Fix: resolve the shared severity once and pass it to `forageIndex`/colony ticks and the crop path.

### M2

- No apiary-facing drought/heat risk card with enabling tool (see stage 1).
- Fix: add it to `get_apiary_quality` with the effective severity and bloom-heat factor.

## Low

### L1. Apiary drought severity is not published

- Fix: include it in the apiary observation.

### L2. Honey grade ignores weather

- Fix: see the bee-foraging audit M3.

## Checked and working

- `applyClimateRegime` really shifts daily weather and humidity for dry/hot regimes.
- `forageIndex` applies a bounded drought-desiccation factor and the colony tick consumes it, with a dearth health penalty.
- The heat-dome extreme and flowering heat gates are calibrated and live on the crop side.
- Harvest, grade, buyer gates and settlement are real tools, and drought-depressed nectar reduces extractable honey.
