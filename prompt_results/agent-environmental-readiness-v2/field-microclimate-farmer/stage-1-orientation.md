# Stage 1 — Orientation

**Verdict: Tools exist; implicit profiles hidden in general observation.**

## Design intent

`lat.md/weather.md#Field weather` and `lat.md/spatial-realism.md#Field zones` expect per-field profiles to be visible before harvest.

## What works

- [source-verified] `get_field_microclimate` (`tools/registry/observability.ts:2144+`) publishes resolved profiles; `set_field_microclimate` (`tools/registry/quotes.ts`) is a priced mutation tool.
- [source-verified] `fieldWeatherProfileForField` (`weather.ts:803-814`) resolves `relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay`, `hailRiskMultiplier` and a stable `locationM` from the explicit seam or defaults.

## What is broken or missing for the agent

- [source-verified] `observe-views.ts:1693-1721` emits `locationM` always but the `microclimate` block only when the *explicit* `field.microclimate` seam is defined (`:1702-1703`), so implicit/default profiles are invisible on the main read (M5).
- [source-verified] Only `F-001` gets a profile at scenario creation (`scenario.ts:528`); no other canonical field-creation path assigns one (L6).

## How to fix

- Always publish the resolved profile fields in `FieldObservation` with an `explicit: boolean` marker; derive `microclimateForIdentity(field.id, parcelId)` for every field in the canonical creation path.

## Renewal (current source)

Stage is partly functional: `get_field_microclimate`/`set_field_microclimate` and `fieldWeatherProfileForField` are live, but `observe-views.ts:1693-1721` still hides implicit profiles (F2) and only `F-001` ships profiled (F3).
