# Stage 4 — Holding

## Stage verdict

Partially functional. Aeration enforces airflow caps, equilibrium moisture, fan cost and cash gates, and wet-holding clocks advance on Night; the stage's observation risk can be caller-masked (BS-10) and no runtime proof exists (source-verified; runtime not re-probed).

## Scope

Verify `manage_storage action=aerate` and `get_storage_status`: airflow caps, equilibrium moisture, fan cost, dry-matter quantity/value changes, wet-holding advancement, heating notices and repeated-call behavior.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_storage action=aerate` in `src/farmbench/tools/registry/storage.ts#storageToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `airflowHours`, `airTemperatureC`, `exchangeRatePerHour`, `relativeHumidityPct`, `fanCostCentsPerHour`. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `storage.ts:634` calls `aerateGrainLot`. | source-verified |
| Engine mutation | `src/farmbench/engine/drying.ts#aerateGrainLot` (:866) caps airflow at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL`, posts fan cost, adjusts moisture and quantity; `#aerationEquilibriumMoisturePct`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (live caller `market-system.ts:227`). | source-verified |
| Scheduler / Night caller | `createMarketSystem` advances wet-holding clocks each Night. | source-verified |
| Persisted state / invariants | Lot moisture/quantity/value, `wetHoldingHours`; `assertStateInvariants`. | source-verified |
| Observation | `get_storage_status` risk view (caller-temperature caveat). | source-verified |
| Ledger / NAV / scoring | Fan cost posts debit utilities / credit cash in `aerateGrainLot`; `scoreFarmRun`. | source-verified |

## Positive path

Aerate a wet lot with bounded airflow; moisture approaches equilibrium, dry-matter quantity/value adjusts, fan cost posts once, and Night advances the wet-holding clock.

## Negative / guard path

Invalid airflow/RH or insufficient cash returns `VALIDATION_ERROR`/`INSUFFICIENT_FUNDS` before any ledger write; repeated aeration charges per call (not deduplicated) — the agent controls cadence.

## Citations

`src/farmbench/engine/drying.ts#aerateGrainLot` (:866), `#aerationEquilibriumMoisturePct`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/market-system.ts#createMarketSystem` (:227); `src/farmbench/tools/registry/storage.ts:634`.

## Stage findings

- **BS-10 (High):** the `get_storage_status` risk readout used to decide aeration can be caller-masked; see stage 1.
