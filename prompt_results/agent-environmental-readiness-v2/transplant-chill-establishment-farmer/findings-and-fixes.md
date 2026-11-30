# Findings and fixes — transplant-chill-establishment-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (4)

### High — transplantWeatherFactor is regime-blind [source-verified]
transplantWeatherFactor (:206) derives establishment from the raw seeded night cold without consulting the active climate regime, so a cold night in a warm regime (or a mild night in a cold regime) scores the same as a comparable day in another regime.

**Fix:** Feed weather.ts#climateRegimeForYear/weatherYearFor into transplantWeatherFactor so the chill penalty is regime-aware, reusing the daily minimum from dailyWeather.

**Positive regression:** The same calendar nightScores differently under a warm vs cold regime at the same seed.

**Negative regression:** A warm night never penalises establishment; a forged caller bonus cannot override the weather-derived factor.

### Medium — Observation exposes only counts [source-verified]
The batch readout reports plug readiness/count but not the computed transplantWeatherFactor or the night temperature that produced it, so the agent cannot see why establishment was reduced.

**Fix:** Publish transplantWeatherFactor and the driving night minimum with an enabling tool in the batch/field readout.

**Positive regression:** Status shows the same factor the hand-off applies.

**Negative regression:** A batch with no night data uses one documented fallback; no stale factor is cached.

### Medium — No paired counterfactual lens [source-verified]
No transplant-chill-establishment-farmer lens exists in the runner drivers/baseline artifact, so the yield/cash loss of a cold hand-off versus a warm one is unproven.

**Fix:** Add a paired cropLens comparing cold-night versus warm-night hand-offs at the same seed, asserting population, yield and NAV delta.

**Positive regression:** The warm hand-off arm nets more than the chilled arm.

**Negative regression:** The chilled arm still settles one outcome; lens id drift fails loudly.

### Low — Population vs bonus conflated [source-verified]
The establishment bonus and the field population are applied through the same completion path, so a chill-reduced population can be masked by the bonus rather than changing stand quality/grade cleanly.

**Fix:** Keep the bonus and population as distinct persisted fields and have yieldPotential consume population while grade consumes the bonus-adjusted quality.

**Positive regression:** A chilled transplant shows lower population and a correspondingly lower grade at harvest.

**Negative regression:** A warm transplant keeps full population; no double application of the bonus.

## Resolved since the prior audit

- **Weather factor not applied to field stand / no hand-off tool / bonus not reaching yield — RESOLVED.** transplants.ts#useTransplantBatch (:214) consumes one plug batch and applies #transplantWeatherFactor (:206) to the stand; the value reaches crop-operations.ts#applyFieldOperationCompletion and computeNav. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- transplants.ts#transplantWeatherFactor (:206), #useTransplantBatch (:214), #TRANSPLANT_CROPS (:15) **[source-verified]**
- crop-operations.ts#applyFieldOperationCompletion; crop-completion-harvest.ts yieldPotential path **[source-verified]**
- water-operations.ts#frostHarvestGateForField (:681); phenology.ts#stageForStandGdd (:563); weather.ts#cropCoefficient **[source-verified]**
- scoring.ts#computeNav **[source-verified]**

