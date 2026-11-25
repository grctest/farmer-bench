# Stage 1 — Orientation

## Stage verdict

Partially functional. `get_herd_status`, `manage_dairy action=get_dairy_status` and `get_observation` expose lactation, components, SCC, tank state, withdrawal and next actions through real state-derived views; no runtime confirmation was performed (source-verified; runtime not re-probed).

## Scope

Verify `get_herd_status`, `manage_dairy action=get_dairy_status` and `get_observation`: lactation, components, SCC, tank temperature, cooler state, withdrawals and next actions.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_herd_status` in `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (phase `*`); `manage_dairy` in `src/farmbench/tools/registry/animal-care.ts:1252-1357` (phase `M/A/E`); `get_observation` in `src/farmbench/tools/registry/observe.ts:259`. | source-verified |
| Provider schema / fallback / aliases | `manage_livestock`/`manage_dairy` fallbacks admit `herdId`, `herd_id`, `tankTempC`, `action`; `get_herd_status` admits `detail`/`cursor`/`limit`. | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`; read actions return without mutation. | source-verified |
| Handler | `foundation.ts#herdStatus` (:250-509) publishes `lactationDay`, `scc`, `milkFatPct`, `milkProteinPct`, `tankTempC`, `mastitis`, `withdrawal`, `dairy` dump share. | source-verified |
| Engine mutation | None for reads; `manage_dairy get_dairy_status` reads `coolerForHerd` and `tankDumpShare`. | source-verified |
| Scheduler / Night caller | Tank truth is written Nightly by `src/farmbench/engine/livestock-tick.ts:925` via `dairyTankTick`. | source-verified |
| Persisted state / invariants | `HerdState` fields `scc`, `milkFatPct`, `milkProteinPct`, `tankTempC`, `cooler`, `lactationDay`; checked by `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` plus `observe-views.ts`; `manage_dairy` status returns `tankTempC`, `cooler`, `dumpShare`. | source-verified |
| Ledger / NAV / scoring | No posting on reads; quality reaches cash at sale (`sellLivestockProduct`) and NAV via herd value. | source-verified |

## Positive path

An agent reads `get_herd_status` for a dairy herd and sees SCC, fat/protein percentages, lactation day, tank temperature, withdrawal ticks and a `WITHDRAWAL_ACTIVE` alert with an enabling tool.

## Negative / guard path

A non-dairy herd passed to `manage_dairy` returns `UNKNOWN_HERD`; an unknown herd in `get_herd_status` yields an empty list rather than a fault.

## Citations

`src/farmbench/tools/registry/foundation.ts:250-509`; `src/farmbench/tools/registry/animal-care.ts:1261-1355`; `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/engine/observe.ts#buildObservation`.

## Stage findings

- No new orientation defect confirmed; stage remains partial only because runtime was not probed.
