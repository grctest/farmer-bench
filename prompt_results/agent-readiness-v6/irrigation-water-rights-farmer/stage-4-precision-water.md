# Stage 4 — Precision water

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

set_variable_irrigation (M/A/E) bounded per-zone multipliers and schedule_fertigation (M/A/E) paired irrigation/fertilizer orders; VRI settlement, sensor uncertainty, inventory/cash prerequisites, activation of both legs and rollback when fertilizer cannot be booked.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#set_variable_irrigation / #schedule_fertigation — field_work, M/A/E` | one entry each | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#set_variable_irrigation / #schedule_fertigation` | rates/productId/mm/rateLbPerAcre keys admitted; rates untyped | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation only; typed rates absent | source-verified |
| Handler | `src/farmbench/tools/registry/crop-animal-expansion.ts#schedule_fertigation` | creates both orders and rolls back irrigation on fertilizer failure | source-verified |
| Engine mutation | `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation / #settleVariableIrrigation` | bounded 0.5–1.5 factors, per-zone applied mm settlement | source-verified |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder / #createFertilizerWorkOrder` | two real work orders share activation path | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts + src/farmbench/engine/variable-irrigation.ts#VriZoneSettlement` | vriSettlement and zone soil water persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | advice and pending inputs surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | fertilizer inventory cash posted by order creation | source-verified |

## Positive path

Two bounded zone factors produce two work orders with one activation path; settleVariableIrrigation credits each zone its own share so a whole-field clamp cannot hide a starved zone.

## Negative / guard path

An unbookable fertilizer leg returns INSUFFICIENT_INVENTORY with the original state (irrigation not committed); invalid zone id or out-of-band factor returns VALIDATION_ERROR.

## Exact citations

- `src/farmbench/tools/registry/crop-animal-expansion.ts#schedule_fertigation`
- `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`
- `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`
- `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V27-03 | Low | untyped rates schema. |
