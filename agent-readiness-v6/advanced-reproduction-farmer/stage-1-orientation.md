# Stage 1 — Orientation

## Stage verdict

Partially functional. All three named reads are registered and provider-visible; the advanced-reproduction and herd views disclose protocols, pending AI, breeding status and SCC/milk fields, but assisted calving dates are absent from `get_herd_status` while `get_genetics` is advisory only (source-verified; runtime not re-probed).

## Scope

Verify `get_advanced_reproduction_status`, `get_herd_status` and `get_genetics`: breedable species, age/condition, open status, pending AI, transfers, calving due and next actions.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_advanced_reproduction_status` at `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` (order 94.92, phase `*`, `readOnly: true`); `get_herd_status` in `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (order 130, phase `*`); `get_genetics` in `src/farmbench/tools/registry/advanced-systems.ts#geneticsTool` (:1665-1676). | source-verified |
| Provider schema / fallback / aliases | `fallbackArgKeysFor` admits `herdId`/`herd_id` for all three; `get_herd_status` additionally `detail`/`cursor`/`limit`. `get_advanced_reproduction_status` needs no args. | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` over `exportToolSchemas` view; `src/farmbench/runner/dispatcher.ts#invokeTool` :1169. | source-verified |
| Handler | `advancedReproductionToolEntries` read invoke (:92-104) maps `herd.advancedReproduction` and `advancedReproductionAlerts(state).length`; `foundation.ts#herdStatus` (:185-509); `getGeneticsStatus`. | source-verified |
| Engine mutation | None — all three are read-only views. | source-verified |
| Scheduler / Night caller | Not applicable; `advancedReproductionAlerts` is also projected by `src/farmbench/engine/observe-views.ts:1779`. | source-verified |
| Persisted state / invariants | `AdvancedReproductionState` in `src/farmbench/engine/state/herd-state.ts:71-72,243`; bounds checked in `src/farmbench/engine/state/invariants-extra.ts:455-478`. | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` plus `observe-views.ts#...`; `get_herd_status` publishes `breeding`, `lactationDay`, `scc`, `calvingDue`. | source-verified |
| Ledger / NAV / scoring | No posting; terminal herd value via `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` and `src/farmbench/engine/scoring.ts#scoreFarmRun`. | source-verified |

## Positive path

An agent calls `get_advanced_reproduction_status` and sees each herd's `protocols` (including `succeeded`, `aiDay`, `aiYearIndex`) and `transfers`, plus a pending count; `get_herd_status` exposes `breeding.status`, condition and `standstill`.

## Negative / guard path

No herd with reproduction state yields an empty `herds` array and `pending: 0`; unknown `herdId` on `get_herd_status` yields an empty list rather than a fault.

## Citations

`src/farmbench/tools/registry/advanced-reproduction.ts:82-106`; `src/farmbench/tools/registry/foundation.ts:185-509,725-760`; `src/farmbench/tools/registry/advanced-systems.ts:1665-1676`; `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts`; `src/farmbench/engine/observe-views.ts:1779`.

## Stage findings

- **AR-05 — Medium:** `get_herd_status.calvingDue` (`foundation.ts:496-508`) searches `scheduled` items with id prefix `BREED-{herdId}-`; neither `advanceReproductionNight` nor `transferEmbryo` creates such an item, so assisted pregnancies report `calvingDue: null`.
- `get_genetics` returns mating recommendations only; no sync-protocol decision consumes them (advisory, not a defect).
