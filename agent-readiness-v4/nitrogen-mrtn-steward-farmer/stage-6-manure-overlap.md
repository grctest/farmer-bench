# Stage 6 — Manure overlap

Manure nutrient bands, incorporation timing and volatilization must be reachable as an alternate N source.

## Intended behavior

`lat.md/environmental-systems#Manure application` describes setbacks, incorporation timing and volatilization losses; `calculateManureNutrients`, `manureIncorporationTiming` and `manureVolatilizationLossFraction` implement the math.

## What works now (source-verified)

- The manure engine math remains present in `src/farmbench/engine/manure-application.ts` and application history is readable via `get_manure_applications` (`src/farmbench/tools/registry/observe.ts`).

## What is broken or missing now

- **NM-3:** the provider-facing schema table `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:11`, `COMMON_TOOL_ARG_KEYS:268`) still contains none of `manure_kg`, `application_method`, `hours_to_incorporation`, setback or winter keys (grep-verified), so a native tool caller cannot construct a valid `apply_manure` call. The opening manure-stock question was a v3 probe result and was not re-probed.

## Exact fixes

1. Extend `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS` with the manure args and regenerate `input-schema-fallbacks.json`.
2. Add a catalog-priced manure input or `buy_manure` tool, charge application labour/machinery, and seed or document the herd prerequisite.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
