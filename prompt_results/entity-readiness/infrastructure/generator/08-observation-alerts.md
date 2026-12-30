# 8. Observation and alerts

## Scope

Verify `get_infrastructure_status`, `buildObservation` and the inspection/failure alerts disclose
each generator's condition, due day, overdue days and failed state, plus the next enabling tool.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Status readout of condition/due/failed/repair | `src/farmbench/tools/registry/infrastructure.ts` `get_infrastructure_status` (`phase:'*'`) | pass | source-verified |
| `overdueDays` in status | status maps `infrastructureOverdueDays(state, asset)` | pass (wrong value due to F-GEN-01) | source-verified |
| `daysUntilDue` in status | status uses `Math.max(0, asset.dueDay - state.clock.day)` — year-blind, never negative | **gap** | source-verified |
| `enablingTool` in status | `failed ? 'repair_infrastructure_asset' : overdue > 0 ? 'inspect_infrastructure_asset' : null` | pass (false overdue from F-GEN-01) | source-verified |
| `serviceFactor` / `serviceAvailable` | status calls `infrastructureKindFactor` and `infrastructureServiceFactor` | pass; `serviceAvailable` can be true while `generatorUsable` is false | source-verified |
| Observation assets rows | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` (`assets[]`) includes `id, kind, conditionPct, dueDay, daysUntilDue, failed, floodProtected` | pass (subset) | source-verified |
| Observation asset watch | `src/farmbench/engine/observe-views.ts#projectAssetWatch` maps generator to `power`, with `serviceState`, `overdueDays`, `daysUntilDue`, `dueDay`, `repairCostCents`, `enablingTool` | pass | source-verified |
| Failure / due alerts | `advanceInfrastructureNight` notices `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_GENERATOR`, `INFRASTRUCTURE_INSPECTION_DUE`; `buildObservationTail` projects notices with `noticeEnablingTool` | pass | source-verified |
| Low fuel alert | `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert` added to `buildObservationTail` alerts with `enablingTool:'refuel_generator'` | pass | source-verified |
| Power status fuel/capacity/availability | `src/farmbench/tools/registry/operations.ts` `get_power_status` (`phase:'*'`) returns `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `lowReserveAlert` | pass | source-verified |
| Power status generator condition / failed id | none | **gap** | source-verified |
| Power status next-enabling tool | `enablingTool: 'settle_power_export'` even when power is unavailable | **misleading** | source-verified |

## End-to-end trace

- **Public tools/actions:** `get_infrastructure_status`, `get_power_status` (read-only, phase `'*'`),
  plus the `notices` and `alerts` sections of every `Observation`.
- **Availability predicate:** both reads are always registered and provider-visible.
- **Handler / engine mutation:** `get_infrastructure_status` is a pure projection over
  `extendedSystems.infrastructure.assets`; `get_power_status` is a pure projection over
  `extendedSystems.power` plus `lowGeneratorReserveAlert` and `powerExportQuoteCents`.
- **Scheduler/Night caller:** `buildObservation` is rebuilt after each tick; the asset-watch and
  power views are produced by `projectInfrastructureView` and `projectAssetWatch` inside
  `buildObservationContext`. `buildObservationTail` merges `state.notices` into the notice slice.
- **Persisted state and invariants:** read-only; `assertInfrastructureState` still guards the
  source state. Notice ids are deduplicated by `mergeNoticesById`.
- **Alert surface:** `lowGeneratorReserveAlert` is in the `alerts` fan-in, with `enablingTool`.
  Infrastructure failure/due notices are in `notices` (not `alerts`) with the same enabling tool.
- **Ledger / NAV settlement:** none (read-only).
- **Repeatability:** notices are projected under a bounded slice (`MAX_OBSERVED_NOTICES`,
  actionable-first); older reminders can be dropped when the cap binds.

## Gaps and defects

- **F-GEN-07 (Low):** `get_infrastructure_status` uses
  `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)` while the asset watch uses
  `infrastructureDaysUntilDue`. On a cross-year boundary the two disagree and the status row never
  reports a negative countdown.
- **F-GEN-05 (Medium):** `get_power_status` always publishes `enablingTool:'settle_power_export'`.
  When `power.available === false` because the generator asset failed, the readout does not name
  `repair_infrastructure_asset`, and does not expose the failed generator id or condition. The
  `POWER_UNAVAILABLE` notice in `automation.ts` says "Refuel the generator or buy_automation" and
  carries `enablingTool:'refuel_generator'`, which cannot clear a failed generator.
- **F-GEN-09 (Low):** `get_infrastructure_status` reports `serviceAvailable:true` for a registered
  generator at condition 100 even when `autoTransfer` is false and the unit can never carry load.
- The observation's `assets[]` rows are intentionally a smaller projection than
  `get_infrastructure_status`; `overdueDays` and `enablingTool` are reachable through `assetWatch`,
  so this is not a hidden-state defect by itself.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | pass — state is disclosed |
| Observable/recoverable | **partial** — failed-generator recovery hint is wrong in power notices; status countdown is year-blind |
| Settled/durable | pass |
| Repeatable/economical | pass |

## Status

**Partially functional.** Observation exists and is rich, but the recovery hint for a failed
generator is wrong and the status countdown disagrees with the shared year-aware helper.

**Evidence class:** `source-verified`. **Runtime probe:** none.
