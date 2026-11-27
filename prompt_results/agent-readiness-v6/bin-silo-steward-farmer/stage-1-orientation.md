# Stage 1 — Orientation

## Stage verdict

Partially functional. All three status tools are registered and read persisted state, but the primary grain-status tool lets a caller override the seeded temperature behind its risk readout (source-verified; runtime not re-probed).

## Scope

Verify `get_storage_status`, `get_infrastructure_status` and `get_bin_safety_status` disclose lot moisture, wet-holding clocks, heating/mycotoxin risk, prep state, capacity, failed assets and enabling tools.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_storage_status` in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `get_bin_safety_status` in `src/farmbench/tools/registry/infrastructure.ts`; infrastructure status in the same observe entries. | source-verified |
| Provider schema / fallback / aliases | `lotId`/`lot_id` via `stringArgAny`; `grainTemperatureC` accepted at `observability.ts:151`. | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`. | source-verified |
| Handler | `observabilityToolEntries` invokes; `preSaleStorageRiskView(lots, airTemperatureC)` at `observability.ts:170`. | source-verified |
| Engine mutation | Read-only; `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (:647), `#preSaleStorageRiskView` (:704). | source-verified |
| Scheduler / Night caller | None for reads. | source-verified |
| Persisted state / invariants | `state.inventory`, `extendedSystems.storage`, `failed` infrastructure flags; `assertStateInvariants`. | source-verified |
| Observation | `buildObservation`, `noticeEnablingTool` for WET_HOLDING_LIMIT/SILO_HEATING/BIN_DUST_FIRE_LOSS at `observe-alerts.ts:1418-1443`. | source-verified |
| Ledger / NAV / scoring | None for reads. | source-verified |

## Positive path

With no override, the handler reads seeded `dailyWeather`, computes equilibrium moisture and per-lot risk via `preSaleStorageRiskView`, and returns actionable storage/infrastructure/bin-safety state.

## Negative / guard path

Unknown `lotId` returns `UNKNOWN_LOT` without mutation. Caller-supplied `grainTemperatureC` changes risk classification while leaving settlement truth untouched — the finding below.

## Citations

`src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (:130-170); `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `#preSaleStorageRiskView`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`.

## Stage findings

- **BS-10 — High — still-open:** caller-controlled temperature overrides seeded weather in the risk readout; see findings-and-fixes.md.
