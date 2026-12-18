# Stage 10 — Observation and alerts — tile drainage system

**Verdict: Partially functional.** `get_water_status`, `fieldWaterBudgetView`, `irrigationWindowAdvice`, `buildObservation` and burst-pipe code sentences disclose rights/remaining litres/drought cut/window advice and the next enabling tool. One material friction: the winterisation alert fires on **every** field past day 280 with no `hasIrrigationSystem` gate, so dryland fields get a misleading "irrigation is not winterised" high-severity alert pointing at a tool that will refuse them (TD-02). Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** `get_water_status` (`water.ts#waterToolEntries`, order 103, phase `'*'`, optional `plannedMm`/`plannedAcres`); `get_field_status` (`observability.ts`, order 1.5) with `fieldWaterBudget`; `get_drainage_status` (stage 1); `manage_water_ops action:status`.
- **Registration & availability predicate:** all phase `'*'` reads; single entries.
- **Handler:** `water.ts:123-219` publishes rights, wells, use, drought severity, source availability/reliable flow/cost, `recommendedSourceId` or a `recommendationBlocked` with `enablingTool: buy_water_right`; `observability.ts:635` attaches `fieldWaterBudgetView` (rightsMl, usedMl, remainingMl, capacity, drought cut, `irrigationWindowAdvice`, winterisation, priority advisory).
- **Engine mutation:** none (all read-only).
- **Scheduler/Night caller:** `buildObservation` rebuilds per round; alerts in `observe-alerts.ts`, burst/blowout notices from Night agronomy/water-ops.
- **Persisted state & invariants:** projects `state.water`, `field.soil`, `field.drainage`, weather/forecast seams; advisory slices labelled `settlementInput: false` (`observe.ts#ADVISORY_PROJECTION_BASIS`).
- **Observation/alert:** `observation.fields[].waterBudget.remainingLitres`, `irrigationWindowAdvice`, `droughtSeverity`; `WATER_REJECTION_SENTENCES`; `PIPE_BURST_ACTIVE` → "repair it before watering" with `enablingTool: repair_burst_pipe` (`observe-alerts.ts:3314-3335`); `winterisation:${fieldId}` alert at `observe-alerts.ts:1285-1292` with `enablingTool: winterise_irrigation`.
- **Ledger/NAV settlement:** none at this stage.
- **Exact source symbols:** `water.ts#get_water_status`, `catalog/water.ts#selectWaterSource#waterSourceDroughtAvailability`, `water-rights.ts#irrigationWindowAdvice#fieldWaterBudgetView#winterisationStatus`, `observe.ts#buildObservation#ADVISORY_PROJECTION_BASIS`, `observe-alerts.ts:1275-1293#WATER_REJECTION_SENTENCES:3313`, `tools/registry/observability.ts#get_field_status`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | Multiple read tools, phase `'*'` | source-verified |
| Reachable | Pass | No prerequisites; visible in any phase | source-verified |
| Executed | Pass | `buildObservation` / handlers project persisted state | source-verified |
| Effective | Pass | Rights limit, remaining litres, drought cut, window advice, due winterisation and next tools are disclosed; hidden scarcity is not withheld | source-verified |
| Observable and recoverable | **Partial** | TD-02: dryland fields receive the winterisation alert and enabling tool they cannot use | source-verified |
| Settled and durable | Pass | Read-only; no postings | source-verified |
| Repeatable and economical | Pass | Deterministic projections; advisory labels prevent observations from entering settlement | source-verified |

## Findings at this stage

- TD-02 (Medium) — `observe-alerts.ts#fieldDecisionProjection` winterisation block at lines 1275-1293 has no `hasIrrigationSystem` gate.

## Resolved since prior audit

- None specific to observation; the winterisation/burst code sentences and `frostGuardActiveOn` reader are current source behavior (source-verified).
