# Stage 4 — Hail exposure (field-microclimate farmer)

**Stage question:** does a field's hail-risk multiplier change damage from the same swath?

Verdict: **Wired but neutralized.** The multiplier is now passed into `hailDamageForField`, but a `Math.max` floor against regional intensity erases sheltered-field protection.

## What works

- `hailSwathIntensity` (`src/farmbench/engine/weather.ts#hailSwathIntensity:1152-1194`) produces a seeded banded footprint using each field's centroid and wind direction; `hailDamageForField` (`weather.ts#hailDamageForField:1197-1206`) multiplies `regionalIntensity × swathIntensity × hailRiskMultiplier`.
- `agronomy.ts:934-963` derives `hailRegionalIntensity` from active event severity (`HAIL_EVENT_INTENSITY`), computes `swathIntensity01` with the field's `microclimate.locationM`, and passes `microclimate.hailRiskMultiplier` into `hailDamageForField` (`:954-961`). The resulting `hailQualityFactor` flows into crop quality (`:964-972`).
- Observation surfaces `hailDamagePct` and an alert with `enablingTool: 'get_field_microclimate'` (`src/farmbench/engine/observe.ts:172`; `src/farmbench/engine/observe-alerts.ts:833-835`).
- In `realism_v1`, `hailSwathForDay` is applied per cell in `src/farmbench/engine/spatial/grid-tick.ts:547`.

## What is broken / missing

1. **Regional floor negates the multiplier (Critical).** `agronomy.ts:962` takes `Math.max(hailFieldIntensity, hailActive ? hailRegionalIntensity : 0)`. Since `hailFieldIntensity = regional × swath(≤1) × multiplier`, any sheltered field (multiplier < 1) is floored back up to `regionalIntensity`; a field outside the swath also gets full regional damage. Only an *exposed* field with multiplier > 1 and a strong swath can exceed the floor. So the persona's shelter/exposure differentiation is mostly erased — a progression of the previously flagged "intensity floor" problem.
2. **Multiplier is neutral in shipped state (Critical).** No field has a profile, so `fieldWeatherProfileForField:679` returns `hailRiskMultiplier: 1`; both fields take the same damage.
3. **`hailRegionalIntensity` defaults to 1 (Medium).** `agronomy.ts:950-953` uses 1 when `hailSeverity` is undefined, so an active hail event with no parsed severity gives every field intensity 1 before the floor.

## How to fix

- Remove the `Math.max(..., hailRegionalIntensity)` floor at `agronomy.ts:962` and let `hailDamageForField` (including swath geometry and multiplier) determine the field's intensity; derive a real regional intensity from event severity instead of defaulting to 1.
- Populate `hailRiskMultiplier` per field (Stage 1).
- Add a two-field counterfactual: multipliers 0.2 vs 2.0 under one swath must yield different `hailDamagePct`/quality.

Cross-refs: [[lat.md/weather#Field weather]], [[lat.md/crops#Yield and harvest]], [[lat.md/events-markets#Event magnitude and breadth]].
