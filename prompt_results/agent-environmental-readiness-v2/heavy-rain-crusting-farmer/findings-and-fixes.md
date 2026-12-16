# Findings and fixes - heavy-rain crusting

Severity-ranked. Every finding is source-verified unless labelled otherwise.
No runtime probe was run.

## Medium

### M1. `get_replant_advice` ignores fresh caller rain and reads only persisted stand state

- Evidence: `src/farmbench/tools/registry/observability.ts#getReplantAdvice`
  (lines 2753-2772) lists `rainMmLast48h` in `ignoredCallerFields` and computes
  `crustingEmergenceLossFraction(stand?.crustRain48hMm ?? 0, ...)`.
  `stand.crustRain48hMm` is written by the agronomy pass
  (`src/farmbench/engine/agronomy.ts#createAgronomySystem` ->
  `crop-zones.ts#cropWeatherStress`), so a crust event that happened after the
  last pass is invisible until the next tick. The prompt's own implementation
  note records this as the remaining high-priority caveat.
- Impact: an agent asking for advice the morning after a 40 mm storm can be told
  there is no crust loss, miss the replant deadline, and lose the season's edge.
- Fix: in `getReplantAdvice`, resolve rain as
  `Math.max(stand?.crustRain48hMm ?? 0, field.rainMmLast24h ?? 0, callerRain)`
  using `weatherForStateRead(state)` for today's `precipMm` and
  `field.rainMmLast24h` (do not trust the caller as sole authority), then feed
  that value to `crustingEmergenceLossFraction`. Keep echoing `ignoredArgs`
  only for values not consulted. Alternatively expose a shared
  `effectiveCrustRain48h(field, stand, weather)` helper in `crop-zones.ts` and
  call it from both `cropWeatherStress` and the tool so the two cannot drift.

### M2. Crusting is texture-gated to `loam`/`clay_loam`, so `silt_loam` never crusts

- Evidence: `src/farmbench/engine/timing-curves.ts#CRUSTING_EMERGENCE.affectedSoils`
  is `['loam', 'clay_loam']`; `src/farmbench/engine/soil.ts` lists `silt_loam`
  as a supported texture with its own field capacity (200 mm) and nutrients.
- Impact: on a silt-loam field the entire crust/replant tech tree is silently
  inert - no loss, no trigger, no alert - with nothing in the observation saying
  the mechanic does not apply.
- Fix: either add `'silt_loam'` to `CRUSTING_EMERGENCE.affectedSoils` (silt
  loam is a crust-prone texture in the literature) and register the band in
  `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`, or publish the
  exclusion through `get_replant_advice` as
  `crustingNotModelledForTexture: field.soil.texture`.

## Low

### L1. The 48h rain accumulator is phase-decayed when `rainMmLast24h` is absent

- Evidence: `src/farmbench/engine/crop-zones.ts#cropWeatherStress` line 1832-1836:
  `field.rainMmLast24h === undefined ? prior * 0.875 + dayRainMm / 4 : ...`.
  The Night pass sets `rainMmLast24h`; the other three phases decay it. Over a
  day that is ~0.59x, so a storm split across phases under-counts versus the
  same storm measured at Night.
- Fix: persist a rolling 48h accumulator (or the last two days' rain) on the
  field in `nextFieldRainAccumulator` and read it in every phase instead of
  decay arithmetic; keep the decay only as a legacy fallback.

### L2. Incident replant is field-agnostic and consumes any replant seed lot

- Evidence: `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
  selects `state.fields.findIndex(field => field.cropStand?.stage === 'failed')`
  and decrements every lot whose id starts with `seed-replant-`.
- Fix: bind the incident's target field id and the seed lot id created by
  `order_seed` into the incident record, and replant exactly that field with
  exactly that lot.

### L3. Replant keeps the old population target while cutting the population factor

- Evidence: same function, lines 228-241: `targetPlantsPerAcre` is inherited,
  `populationFactor` is multiplied by `REPLANT_YIELD_FACTOR`.
- Impact: the replanted stand can sit below the replant trigger immediately and
  keep advising another replant.
- Fix: recompute `targetPlantsPerAcre` from `replantTargetForCrop(cropId)` and
  the crop's catalog seed rate at replant time, and stamp a
  `replantedFromOrderId` so the trigger ignores the stand for a recovery window.

### L4. Flat replant seed quantity and no lot-existence check

- Evidence: `REPLANT_SEED_UNITS = 100` kg, applied regardless of acres or crop;
  the stand is reset even when no `seed-replant-` lot exists.
- Fix: derive units from acres x catalog seed rate for the crop, and refuse
  `replant_field` with `PRECONDITION_FAILED` (enabling tool `order_seed`) when
  no matching seed lot is in inventory.

### L5. Crust loss is not attributable in the harvest explain block

- Evidence: `src/farmbench/engine/observe-views.ts#harvestExplainView` builds
  `yieldLimiters` from settlement helpers, but no limiter names crust even
  though `crustLossPct` lives on the stand.
- Fix: add a `crust` limiter row sourced from `crustLossAccumulatorFor(stand)`
  (`src/farmbench/engine/crop-operations.ts#crustLossAccumulatorFor`) with its
  own loss share, marked advisory.

## Explicitly checked and working

- `crustingEmergenceLossFraction` is calibrated and consumed (not dead code).
- Loss reaches `physicalQuality` -> `dailyQuality` -> `cumulativeQuality` ->
  `biologicalYield` -> harvest settlement.
- `replantTriggered` is used by both `crop-zones.ts#cropWeatherStress` and
  `get_replant_advice`; `plant_field` accepts a replant request for failed or
  trigger-flagged stands (whole-field and zoned).
- `isTrafficable`/`soilTrafficabilityReason` really gate field work (frozen
  below 2 C, saturated at the water threshold) rather than only printing.
- The observation raises `crop:crust:<field>` at >=10% loss with
  `get_replant_advice` as the enabling tool.
- The opening field is `loam`, so the calibrated crust band is reachable.
