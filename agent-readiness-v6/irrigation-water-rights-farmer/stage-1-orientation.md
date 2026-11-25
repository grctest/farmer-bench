# Stage 1 — Orientation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_water_status (*), get_field_status (*), get_weather_forecast (*), get_climate (*), get_upcoming_obligations (*): verify rights, wells, annual use, drought flow, stage windows, frost outlook, energy costs and the payable wall before water is committed.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/water.ts#get_water_status — water, '*'` | one entry; read-only | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | field_id/recommended source keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated schema validation | source-verified |
| Handler | `src/farmbench/tools/registry/water.ts#get_water_status` | returns state.water, recommended source and stage window advice | source-verified |
| Engine mutation | `src/farmbench/engine/water-rights.ts#droughtSeverityForState / #waterSourceReliableFlowLpm` | frost/drought/reliable-flow math source-derived | source-verified |
| Scheduler / Night caller | `N/A — read-only orientation` | no scheduler dependency | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/types.ts#FarmState` | water, fields and finance reads | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts#namedDeadlines / src/farmbench/tools/registry/w3-read-tools.ts#waterBudgetFor` | some water budget data elsewhere; per-field helper unwired | source-verified |
| Ledger / NAV / scoring | `N/A — no cash posting on reads` | orientation is non-settling | source-verified |

## Positive path

get_water_status lists rights, wells, irrigation events, a catalog-recommended source under current drought severity and per-field irrigationWindowAdvice; get_upcoming_obligations exposes the payable wall.

## Negative / guard path

Annual ML already used and remaining flow per field are not surfaced by this tool because fieldWaterBudgetView has no caller (V27-02).

## Exact citations

- `src/farmbench/tools/registry/water.ts#get_water_status`
- `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`
- `src/farmbench/tools/registry/w3-read-tools.ts#waterBudgetFor`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V27-02 | Medium | per-field budget helper unwired. |
