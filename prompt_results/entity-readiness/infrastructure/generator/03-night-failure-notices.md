# 3. Night failure and notices

## Scope

Verify `advanceInfrastructureNight` (called from `automation.ts`) applies
`min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` to uninspected overdue assets and emits
`INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices. A silent failure or a
notice with no state change is a finding.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Night caller | `src/farmbench/engine/automation.ts#runNightAutomations` calls `advanceInfrastructureNight` first | pass | source-verified |
| Caller chain | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` invokes `runNightAutomations` when `completedClock.phase === 'night'` | pass | source-verified |
| Risk formula | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`: `min(0.9, ((100 − conditionPct)/100) × 0.2 + overdueDays × 0.002)` | pass | source-verified |
| Applies only to uninspected overdue assets | skips `failed === true`, `lastInspectedYearIndex === clock.yearIndex`, and `clock.day < dueDay` | pass | source-verified |
| Seeded draw | `uniform(seed, 'machinery', clock.day, 'infrastructure-night:<yearIndex>:<assetId>', 0)` | pass | source-verified |
| Failure stamp + −15 condition | sets `failed`, `failedYearIndex`, `failedDay`, `conditionPct = max(0, conditionPct − 15)` | pass | source-verified |
| `INFRASTRUCTURE_FAILED` notice | emitted with `failedAssetIds:[id]`, `enablingTool:'repair_infrastructure_asset'` | pass | source-verified |
| Kind-specific failure code | secondary notice code `INFRASTRUCTURE_FAILED_GENERATOR` via `infrastructureFailureCode(kind)` | pass | source-verified |
| `INFRASTRUCTURE_INSPECTION_DUE` notice | emitted with `enablingTool:'inspect_infrastructure_asset'` | pass | source-verified |
| Once-per-year notice suppression | `lastFailureNoticeYearIndex` / `lastDueNoticeYearIndex` set by the Night pass | pass | source-verified |
| Repaired asset notifies again in the same year | `withoutNoticeStamps` clears both stamps on repair | pass | source-verified |

## End-to-end trace

- **Public tool/action:** no public tool; triggered inside the Night tick.
  Observation of the result is through `get_infrastructure_status`, `buildObservation` and the
  `notices` array in observations.
- **Availability predicate:** Night tick only; `runNightAutomations` is off for non-night phases.
- **Handler / engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`
  iterates `state.extendedSystems.infrastructure.assets`, rolls failures for each uninspected
  overdue asset, sets `lastFailureNoticeYearIndex` / `lastDueNoticeYearIndex`, and emits up to two
  notices per newly flagged failure (generic + kind-specific) plus one due notice.
- **Scheduler/Night caller:** `scheduler` system → `runNightAutomations` → `advanceInfrastructureNight`.
  `runTick` runs scheduler in canonical order and validates at Night close.
- **Persisted state and invariants:** failed bits, failure date and notice stamps persist on each
  asset. `assertInfrastructureState` requires failure dates when `failed === true` and validates
  the inventory. Notices are capped in observation by `MAX_OBSERVED_NOTICES` (latest actionable
  slice) and carry `enablingTool`.
- **Observation / alert:** notices are projected by `buildObservationTail` with `noticeEnablingTool`
  resolving the tool. `projectAssetWatch` gives the generator row `serviceState:'blocked'` and
  `enablingTool:'repair_infrastructure_asset'`.
- **Ledger / NAV settlement:** night failure posts no cash. The NAV write-down lands once through
  `infrastructureAssetNavValueCents` (condition × basis minus one repair-cost haircut when failed).
- **Repeatability:** failure notices renew in a later year (the stamp is year-scoped); repaired
  assets clear both stamps and can notify again in the same year.

## Finding interplay

F-GEN-01 feeds this stage: after a timely inspection in year 0, `overdueDays` reaches 365 at the
same day in year 1, so the Night risk is already 0.73 before the agent can act at day 100. The
notice itself is emitted only after failure, so the model's failure rate in year 1 is not caused
by a missing notice but by the wrong overdue input.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass (notices name the enabling tool) |
| Reachable | pass (non-zero annual hazard; night tick always runs) |
| Executed | pass (real state mutation and notices) |
| Effective | **partial** — failure is consequential, but the year-1 risk is inflated by F-GEN-01 |
| Observable/recoverable | pass — `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_GENERATOR` + repair tool |
| Settled/durable | pass — stamps persist and renew |
| Repeatable/economical | **partial** — repeat-year failure rate is wrong |

## Status

**Partially functional.** Notices and failure semantics are live; the due-day/overdue input defect
in F-GEN-01 makes the second-year failure risk wrong.

**Evidence class:** `source-verified`. **Runtime probe:** none.
