# Stage 1 — Orientation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_field_status (*) predicted harvest moisture/work windows, get_storage_status (*) lot risk/equilibrium moisture, get_inventory (*), get_weather_forecast (*): distinguish field and lot moisture, humidity, wet-holding clocks and safe-storage thresholds before harvest.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/observability.ts#get_storage_status; src/farmbench/tools/registry/observe.ts#field/inventory reads; src/farmbench/tools/registry/observe.ts#get_weather_forecast` | status tools registered with phase '*' | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | fieldId/lotId/moisturePct keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation for reads | source-verified |
| Handler | `src/farmbench/tools/registry/observability.ts#get_storage_status` | delegates to single storage status handler | source-verified |
| Engine mutation | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct / #mycotoxinRiskIndex / #safeStorageMoisture` | risk and equilibrium math | source-verified |
| Scheduler / Night caller | `N/A — read-only orientation` | no scheduler dependency | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` | lot moisture/risk metadata persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | storage and wet notices surfaced | source-verified |
| Ledger / NAV / scoring | `N/A — no posting on reads` | orientation is non-settling | source-verified |

## Positive path

Storage status reports lot moisture, equilibrium moisture and safe-storage thresholds from persisted lot and weather state.

## Negative / guard path

Aeration humidity resolver is unwired (V31-03), so the displayed equilibrium may not use the published humidity resolution path.

## Exact citations

- `src/farmbench/tools/registry/observability.ts#get_storage_status`
- `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`
- `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V31-03 | Low | dead humidity resolver. |
