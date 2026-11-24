# Stage 6 — Plans and forecasts

Marketing-plan records must accept allocations, and price-forecast submissions must be scored for accuracy.

## Intended behavior

Prompt stage 6 and `lat.md/marketing-channels#Marketing plans` describe plan records and forecasts scored against realized prices.

## What works now (source-verified)

- `record_marketing_plan` and `evaluateMarketingPlan` (`src/farmbench/engine/marketing-plan.ts`) remain reachable; the engine accepts plan records and evaluates them (v3 probe-confirmed; symbols present).

## What is broken or missing now

- **CDM-17:** no `crops`/`targets` key exists in `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:11`; grep-verified), so a strict native caller following the published schema cannot supply allocations.
- **CDM-13:** `ForecastVariable` is still weather-only (`src/farmbench/engine/info-state.ts:128-132`); `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts:1023`) rejects `price`, and no producer populates `realizedValue`/`error` on `state.forecasts`.

## Exact fixes

1. Add `crops`/`targets` to the fallback keys and a schema-parity regression (CDM-17).
2. Add a `price` forecast variable, resolve the actual from `marketPrice` on the target day, and populate `realizedValue`/`error` (CDM-13).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
