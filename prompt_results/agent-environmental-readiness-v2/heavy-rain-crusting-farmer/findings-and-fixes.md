# Findings and fixes - heavy-rain crusting

Severity-ranked, source-verified findings with exact file/symbol fixes and
regression scenarios. Runtime claims are `not re-probed`.

## Critical

None.

## High

### H-1 `plant_field` does not expose the `replant` flag

- **Where:** `src/farmbench/tools/registry/field-work.ts:290-301`
  (`plant_field` entry, `schemaWithExtraArgs`), `src/farmbench/tools/registry/schema-extras.ts:20-45`
  (schema is `additionalProperties: false` over `fallbackArgKeysFor`),
  `src/farmbench/tools/input-schema-fallbacks.ts` (no `replant` key anywhere),
  consumed at `src/farmbench/tools/registry-work-order-planting.ts:787-801`.
- **What:** the handler reads `input['replant']` and refuses to proceed without
  it on a crust-thinned stand, but the provider-facing schema never declares
  it. Native tool callers are therefore told to call `plant_field` yet cannot
  legally send the one argument that makes the call work.
- **Fix:** add `replant` (boolean) to `TOOL_ARG_KEYS_BY_NAME.plant_field` in
  `src/farmbench/tools/input-schema-fallbacks.ts`, or pass
  `{ replant: { type: 'boolean', description: 'Replant a failed or crust-thinned stand' } }`
  as an extra in `schemaWithExtraArgs` at `field-work.ts:297-301`. Record the
  disposition in `AUDITED_TOOL_ARG_KEYS` as `honoured`. Add the flag and its
  meaning to the `REPLANT_REQUIRED` payload at
  `registry-work-order-planting.ts:814-830`.
- **Positive regression:** a corn stand with `replantRecommended: true`;
  `plant_field` with `replant: true` creates an order that completes and
  replaces the stand.
- **Negative regression:** the same call without `replant` still returns
  `REPLANT_REQUIRED` and never mutates state; a schema test asserts `replant`
  is present in the provider schema for `plant_field`.

### H-2 Crust emergence loss never reaches the harvested population

- **Where:** `src/farmbench/engine/agronomy.ts:1801-1804` (physical quality),
  `src/farmbench/engine/phenology.ts:943-974` (season index averages days),
  `src/farmbench/engine/yield.ts:12-23` (yield reads `populationFactor`),
  `src/farmbench/engine/crop-completion.ts:1100-1135` (population fixed at
  planting).
- **What:** a 20-35% emergence loss is recorded in telemetry and one day's
  physical quality, but `populationFactor` - the population the harvest
  actually prices - is unchanged. The thinned stand settles as if fully
  emerged, so the crust loss is close to cosmetic unless the agent replants.
- **Fix:** persist a crust survival factor on the stand (for example
  `crustSurvivalFactor`) in `cropWeatherStress`
  (`src/farmbench/engine/crop-zones.ts:1890-1901`) and consume it in
  `harvestedYield`/`yieldPotential` (`src/farmbench/engine/yield.ts`) or fold it
  into `populationFactor` when the loss is applied. Keep the telemetry write.
  Add the field to `CropStand` and the invariants bound in
  `src/farmbench/engine/state/invariants.ts:993-995`.
- **Positive regression:** a corn stand at 27,000 plants/ac receiving a 35%
  crust loss settles a lower harvested yield than the same stand without the
  loss, and the deficit reconciles to the published population response.
- **Negative regression:** a field with no crust event settles bit-identically
  to the current baseline (survival factor exactly 1).

## Medium

### M-1 `get_replant_advice` sees only persisted rain

- **Where:** `src/farmbench/tools/registry/observability.ts:2779-2782`
  (`stand.crustRain48hMm`), versus the live computation at
  `src/farmbench/engine/crop-zones.ts:1871-1885` (`field.rainMmLast24h + today`).
- **What:** a morning crust-forming rain is invisible to the advice tool until
  the next agronomy pass writes the stand telemetry.
- **Fix:** in `getReplantAdvice`, prefer live rain when a seed is available
  (`field.rainMmLast24h + weatherForRunDay(...).precipMm`) or call a shared
  helper extracted from `cropWeatherStress` so the tool and the tick use one
  authority. Fall back to persisted telemetry when the field has no rain stamp.
- **Positive regression:** with `rainMmLast24h` large and no stand telemetry,
  the advice reports a non-zero `crustLossPct`.
- **Negative regression:** with no rain and no telemetry it reports 0, not
  `null`.

### M-2 Crust telemetry and `replantRecommended` are never cleared

- **Where:** `src/farmbench/engine/crop-zones.ts:1817-1828`
  (`withStandTelemetry`), `src/farmbench/engine/agronomy.ts:1914-1926`
  (conditional spread), `src/farmbench/engine/crop-operations.ts:2190-2248`
  (roll recovery does not clear the flag).
- **What:** only true/positive values are written, so a recovered or
  crust-broken stand keeps the old loss flag forever and the advice tool
  returns it verbatim (`observability.ts:2809-2812`).
- **Fix:** write `replantRecommended` and `crustLossPct` unconditionally in the
  telemetry patch (including `false`/`0`), and clear `replantRecommended` in
  the roll recovery branch when the accumulator shows recovery.
- **Positive regression:** after a crust-breaking roll, the field observation
  reports `replantRecommended: false`.
- **Negative regression:** an untouched crusted stand still reports the loss.

### M-3 The stand trigger ignores current-day replant feasibility

- **Where:** `src/farmbench/engine/crop-zones.ts:1902-1911` (trigger from
  planting day only), `src/farmbench/engine/timing-curves.ts:596-614`,
  `src/farmbench/tools/registry-work-order-planting.ts:791-801` (trusts the
  flag).
- **What:** the deadline is compared with the planting day, not the current
  day, so a late-season crust still advertises a replant. `get_replant_advice`
  recomputes feasibility, but the stand flag and the planting tool do not.
- **Fix:** include `replantFeasibleForDay(day, stand.gddTarget)` in the
  agronomy trigger (or store a separate `replantFeasible` telemetry field) and
  refuse a `replant: true` order when the remaining GDD cannot finish the crop,
  with a `NO_REPLANT_WINDOW` code naming the advice tool.
- **Positive regression:** a crust event after the crop's remaining-GDD floor
  sets `replantRecommended: false` and the planting tool refuses replant.
- **Negative regression:** an early-season event keeps the trigger.

### M-4 Two replant authorities with different population and cost semantics

- **Where:** `src/farmbench/engine/emergency-response.ts:168-170`,
  `194-253` (`REPLANT_SEED_UNITS`, `REPLANT_YIELD_FACTOR`) versus
  `src/farmbench/engine/crop-completion.ts:768-778`, `1100-1135` (normal
  planting completion).
- **What:** the incident action consumes a fixed 100 kg seed lot and scales the
  old `populationFactor` by 0.85 instead of recomputing from booked seed and
  catalog rate, so the same "replant" means different things depending on the
  path.
- **Fix:** route `replant_field` through the same work-order completion
  (`applyPlantCompletion`) with a real seed lot and machine/operator cost, or
  document it as a distinct emergency abstraction and derive `REPLANT_SEED_UNITS`
  from the crop's catalog rate instead of a constant.
- **Positive regression:** both paths produce the same `populationFactor` for
  the same seed and acres.
- **Negative regression:** the incident path still refuses when no failed
  stand exists.

### M-5 The advisory `crustingStandFactor` hard-codes loam

- **Where:** `src/farmbench/engine/timing-curves.ts:233-245`.
- **What:** the deprecated alias always passes `'loam'`, so any published
  caller mis-prices crust on sand or clay even though the live curve is
  texture-driven.
- **Fix:** accept a texture argument (defaulting to loam for compatibility) or
  remove the alias from the public surface and point callers at
  `crustingEmergenceLossFraction`.
- **Positive regression:** a clay-loam field using the alias gets the same
  loss as the live curve.
- **Negative regression:** existing loam callers are unchanged.

## Low

### L-1 Field rain has two 48-hour authorities

- **Where:** `src/farmbench/engine/weather.ts:118-121`
  (`rainMmLast48h`) versus `src/farmbench/engine/crop-zones.ts:1872-1877`
  (`rainMmLast24h + today`).
- **What:** they are adjacent windows, so reads can disagree by one day's
  rain. Not a correctness bug in either, but it makes "48-hour rain" ambiguous
  across the observation and the loss model.
- **Fix:** publish one named helper `rainMmWithin48h(field, todayMm)` and use it
  in both places.
- **Positive regression:** the advice and the tick report the same 48-hour
  total for the same day.
- **Negative regression:** no change when the field has no persisted stamp.

### L-2 No crust-risk feedback at planting time

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts` (no crust
  warning; only `cold_seedbed`).
- **Fix:** when the forecast for the emergence window exceeds the 25 mm
  crusting threshold, add a `crust_risk` warning to the planting result with
  the forecast basis and `get_replant_advice` as the enabling tool.
- **Positive regression:** planting ahead of a forecast heavy-rain window emits
  the warning.
- **Negative regression:** a dry forecast emits nothing.
