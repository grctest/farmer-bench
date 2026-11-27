# Stage 4 — Aeration and equilibrium

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

manage_storage action=aerate (M/A/E) with lot, airflow, exchange rate and current weather; equilibrium moisture, fan cost, persisted metadata, safe-storage decisions and recovery for unsupported profiles; distinguish advisory estimate from mutation.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/storage.ts#manage_storage — storage, M/A/E` | one entry with action dispatch | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#manage_storage` | airflowHours/exchangeRatePerHour/airTemperatureC/relativeHumidityPct keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry/storage.ts#manage_storage` | aerate branch calls aerateGrainLot | source-verified |
| Engine mutation | `src/farmbench/engine/drying.ts#aerateGrainLot / #aerationEquilibriumMoisturePct` | equilibrium and fan math | source-verified |
| Scheduler / Night caller | `N/A — aeration is synchronous` | no work-order dependency | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` | aeration metadata persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | storage status reports equilibrium | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | fan cost posting where applicable | source-verified |

## Positive path

An aerated lot moves toward equilibrium moisture computed from ambient conditions and persists the metadata used by storage status.

## Negative / guard path

resolveAerationHumidity has no caller, so the published humidity-resolution profile is not applied (V31-03); unsupported profiles return a specific rejection rather than mutating state.

## Exact citations

- `src/farmbench/tools/registry/storage.ts#manage_storage`
- `src/farmbench/engine/drying.ts#aerateGrainLot`
- `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V31-03 | Low | dead resolver. |
