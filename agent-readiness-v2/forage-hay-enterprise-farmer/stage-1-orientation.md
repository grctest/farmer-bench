# Stage 1 — Orientation

Agent goal: read the world before acting — `manage_forage status`, field/crop status, weather forecast, `get_profit_levers` — and learn what the forage enterprise can do.

## Intended behavior (design intent)

The observation layer should project farm truth without leaking hidden state, including forage alerts. `lat.md/crops.md#Forage enterprise` states `forageAlerts` feeds `src/farmbench/engine/observe.ts#buildObservation`; `lat.md/tools.md#Observations` describes one compact view with alerts, deadlines, opportunities and NAV; `lat.md/tool-catalog.md#Money and risk` lists `get_profit_levers` as a read-only list of revenue levers; `lat.md/weather.md#Forecasts` provides skill-limited outlooks.

## What works now (verified on seed 1)

- `manage_forage` is registered via `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (order 24.85, name `manage_forage`, domain `field_work`, phase `M/A/E`). It is visible day 1 morning with no state prerequisite. Probe: `manage_forage {action:'status'}` → `OK` with zeroed `windrows`, `lots`, `pendingTests`, `availableKg`, `coverDays`, `budget` and empty `alerts`.
- `forageAlerts` is imported at `src/farmbench/engine/observe.ts:95` and spread into `buildObservation` at `src/farmbench/engine/observe.ts:697`, so "Forage ready to bale", "Rain hit the windrow" and cover-below-budget alerts reach the agent prompt. This matches v1.
- **FIXED since v1:** the enterprise is now discoverable. `get_profit_levers` publishes a `forage` lever (`src/farmbench/engine/profit-opportunities.ts:46-51`, published via `src/farmbench/tools/registry/profit-levers.ts:17-37`), and `visibleProfitOpportunities` includes it when a field carries a forage crop stand (`src/farmbench/engine/profit-opportunities.ts:160-165`). The observation `opportunities` list now carries up to four objects with `id`/`tool`/`label`/`requires` (`agent-readiness/implementation-status.md#Observation and profit levers — fixed`).
- **FIXED since v1:** the provider-facing fallback schema for `manage_forage` now includes `action`, `operation`, `cropId`/`crop_id`, `forage`, `storageId`/`storage_id`, `fieldId`/`field_id`, `lotId`/`lot_id`, `targetHeadDays`, `note`/`budget` (`src/farmbench/tools/input-schema-fallbacks.json`, key `manage_forage`; merge logic in `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` at :145-149 with `COMMON_TOOL_ARG_KEYS` at :24). Forage arguments are expressible by native callers.
- The `forage` and `forage.spoilage` RNG streams are isolated (`src/farmbench/core/rng.ts:77-78`).

## What is broken or missing now (current source)

- `manage_forage {action:'status'}` returns only the seam records (`src/farmbench/tools/registry-work-order-forage.ts:100-132`); it does **not** publish `FORAGE_CROPS` bands, `FORAGE_STORAGE` bands, `FORAGE_TEST_TURNAROUND_DAYS` or the target moisture. The agent must infer that alfalfa targets 18% moisture and field stacks lose 4%/month from `src/farmbench/engine/forage.ts:18-53` and `:70`, which are not on the tool surface.
- There is no forage-specific "cure window" advice. A generic `get_weather_forecast` exists, but `manage_forage status` gives no warning that a cut before rain will ruin the windrow (see stage 3/4).
- **N3 (new, Low):** `invokeTool` throws a canonical-JSON `TypeError` when any argument value is `undefined` instead of returning a validation rejection. Probe: `invokeTool(session, 'manage_forage', { action: 'budget', targetHeadDays: undefined })` → `THREW Canonical JSON does not allow values of type undefined` at `src/farmbench/runner/dispatcher.ts#idempotencyKey` (:635-653, `canonicalHash` at :641). This affects every tool, including forage.

## Exact fixes

- Extend `manage_forage {action:'status'}` data in `src/farmbench/tools/registry-work-order-forage.ts:100-132` with `crops: FORAGE_CROPS`, `storage: FORAGE_STORAGE`, `labTurnaroundDays: FORAGE_TEST_TURNAROUND_DAYS` and a `cureAdvice` field derived from `forecastWeather` for each `curing` windrow.
- Sanitize `args` before `canonicalHash` in `src/farmbench/runner/dispatcher.ts#idempotencyKey` (drop `undefined` values or serialize with `JSON.stringify` semantics) and return a `VALIDATION_ERROR` envelope instead of throwing.

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#forageAlerts`, `src/farmbench/engine/observe.ts#buildObservation`
- `lat.md/tool-catalog.md#Money and risk` → `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`
- `lat.md/tool-domains.md#Schema fallbacks` → `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
