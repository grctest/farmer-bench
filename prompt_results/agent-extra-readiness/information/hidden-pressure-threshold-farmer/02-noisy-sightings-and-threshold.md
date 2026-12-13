# Stages 3-4 — Noisy sightings and economic threshold

## Stage 3: does `wildlifeObservation` add bounded noise without publishing the hidden draw?

**Yes for its own output.** `wildlifeObservation` computes the hidden truth, returns exact
zeros when every species is zero (an explicit contract: never invent an absent animal), and
otherwise adds `(raw - 0.5) × 0.5 × noiseMultiplier` per species, clamped to 0..1 and
rounded to two decimals (`engine/wildlife.ts#wildlifeObservation`). `noiseMultiplier` is
clamped to 0.5..2, so the noise is bounded at ±0.25..±0.5. It returns a plain record of
estimates - no truth field.

The live caller is `scout_wildlife` (`tools/registry/wildlife.ts:34-110`), which stores the
values via `recordWildlifeObservation` and charges the standard scouting fee. The tool
ignores a caller `noiseMultiplier` (hardcoded 1) and echoes it in `ignoredArgs`
(`wildlife.ts:99-104`).

Residual: the estimator is `truth + independent uniform noise`; repeated scouting over
multiple days averages the noise and converges on hidden pressure, which is arguably the
intended "buy more information" behavior. The bounded record cap (12 per field) and 30-day
staleness limit how much can be accumulated.

## Stage 4: does `economicThresholdPressure` actually feed a treatment decision?

**Yes, through the vertebrate model.**

`economicThresholdPressure` (`engine/pests.ts:1022-1059`) computes
`treatmentCost / (cropValue × maxYieldLossPct × efficacy)`, clamped to 0..1. Its only
caller is `wildlife.ts#economicThresholdForSpecies` (source scan), which is used by:

- `wildlifeTreatmentDecision` (`engine/wildlife.ts`) - returns `treat` and net benefit;
- `install_wildlife_control`, whose default `requireEconomicPayback` refuses a purchase
  with `BELOW_ECONOMIC_THRESHOLD` before cash moves (`tools/registry/wildlife.ts:130-175`,
  `engine/wildlife.ts#installWildlifeControl`);
- `wildlifeFieldFactor`, which skips a species whose pressure is below the threshold
  (damage gate) - a real settlement effect at harvest (`engine/agronomy.ts:1693`).

So the threshold is not merely published: it can block a purchase and it gates damage.

## Defect: the threshold is computed with fixed constants, not field reality

`economicThresholdForSpecies` defaults `cropValueCentsPerAcre` to
`WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` and uses the cheapest control targeting the
species (`engine/wildlife.ts:303-355`). `wildlifeFieldFactor` calls it with no control and
no crop value, so the damage gate is the same regardless of the field's actual crop or
installed control. In `wildlifeTreatmentDecision` the threshold is the *max* over target
species, while preventable loss is a *sum*, so `treat` can be false while net benefit is
positive for a cheaper control. These are calibration issues, not wiring failures (W5).

**Runtime not re-probed.**
