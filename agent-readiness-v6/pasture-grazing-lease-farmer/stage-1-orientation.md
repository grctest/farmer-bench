# Stage 1 — Orientation (pasture-grazing farmer)

## Stage verdict

**Partially functional.** Herd, field, pasture status and lease status tools exist, but stocking density, paddock rest/residual, water/fence and grazing-days readouts are not projected into observation.

## Scope

`get_herd_status`, `get_field_status`, `manage_pasture action=status`, `check_rotation`, `get_lease_status`; verify forage demand, leased acres/AUM, standing forage, paddock rest, residual, water, fence and density are visible before grazing.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `get_herd_status` in `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `get_field_status` in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `manage_pasture` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `check_rotation` in `src/farmbench/tools/registry/housing.ts#housingToolEntries` | source-verified |
| Provider schema / aliases | `manage_pasture` accepts `action:'status'|'assign'|'cut'`; rotation tools accept `paddockId`/`paddock_id` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `manage_pasture status` returns `pastureAcres`, `forageKgHa`, `forageKg` from field state | source-verified |
| Engine mutation | None (read-only) | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` consumes pasture intake nightly | source-verified |
| Persisted state / invariants | `FieldState.pastureAcres`/`forageKgHa`, optional `state.paddocks`; `assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts` has no pasture/density/paddock view; `src/farmbench/engine/observe-alerts.ts` publishes no grazing deadline | source-verified |
| Ledger / NAV / scoring | No posting; `src/farmbench/engine/scoring.ts#scoreFarmRun` reads herd/field state | source-verified |

## Positive path

An agent can read herd demand, field standing forage and lease status, and `manage_pasture action=status` returns acres × forageKgHa; `get_field_status` exposes field state.

## Negative / guard path

`check_rotation` requires an existing paddock and returns `UNKNOWN_ID` from a fresh run (PG-81-1). Density and grazing-days helpers are unwired, so the agent cannot see overstocking pressure before choosing acres.

## Citations

`src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/housing.ts#housingToolEntries`, `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `src/farmbench/engine/housing-grazing.ts#grazingDaysAvailable`, `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `src/farmbench/engine/observe-views.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- PG-81-4 — Medium — `reserveCoverageDays` and `grazingDaysAvailable` have no live callers and no grazing observation view; wire them into `manage_pasture status`/`get_herd_status`.
