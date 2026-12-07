# Findings and fixes — pump

Ranked Critical / High / Medium / Low. Every finding is `source-verified` against current source unless stated. No Critical finding was established from source alone (no money mint or state corruption was proven).

## P-01 (High) — Pump condition does not gate irrigation; the persisted field derate has no reader

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:2587-2620` (`pumpDependentOrdersGate`), `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66`, `src/farmbench/engine/infrastructure-service.ts:227-288`.
- **Why it matters:** both irrigation gates test `asset.failed === true` only. A pump damaged by storm/flood to condition 0 (`failed` is never set on weather damage) still admits irrigation orders. `fieldInfrastructureServiceFactor` writes `field.infrastructureServiceFactor`, but nothing in `src/farmbench` reads it, so the "general field derate" is a persisted-but-dead seam. Stock water is the only enterprise that sees pump condition.
- **Fix:** in `pumpDependentOrdersGate` (and the `failedInfrastructureKinds` check in `assertIrrigationOrderGates`) treat `infrastructureKindFactor(state, 'pump'|'well', fieldId) <= 0` as blocked, mirroring `waterSystemStatus`; consume `field.infrastructureServiceFactor` in irrigation settlement or delete the field write.
- **Positive regression:** pump at condition 10, `failed` unset → `irrigate_field` rejected `IRRIGATION_ASSET_FAILED`, stock water zero.
- **Negative regression:** pump at condition 100 → `irrigate_field` succeeds; field derate 1.

## P-02 (High) — Post-dispatch pump failure only emits a notice; the bound order keeps running

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:2720-2758` (`applyPumpDependentOrderExposure`), `src/farmbench/engine/scheduler/index.ts:894,1157,1627,1707` (`infrastructureBlocksField` only).
- **Why it matters:** the docstring says a pump failing after binding "cannot silently deliver no water", but the function only appends `PUMP_DEPENDENT_ORDER_BLOCKED`. The scheduler pauses only on drainage kinds, so an active `irrigate_run` continues to settlement with no pump gate. This is a notice without a state change.
- **Fix:** in the scheduler pause path, also pause active irrigation orders when `pumpDependentOrdersGate(state, order.fieldId).blocked`; or have `applyPumpDependentOrderExposure` return a state with those orders paused/reserved.
- **Positive regression:** active irrigate order + pump fails at Night → order moves to paused with `PUMP_DEPENDENT_ORDER_BLOCKED`, no water applied.
- **Negative regression:** healthy pump → order completes and applies water.

## P-03 (High) — `infrastructureOverdueDays` over-counts one full year per year, making on-time inspections look 365 days overdue

- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/engine/infrastructure-service.ts:103-115`.
- **Why it matters:** `(yearIndex − origin)*365 + day − dueDay` treats `dueDay` as a once-ever offset. Inspect at year 0 day 110 (`dueDay` 110); at year 1 day 110 it returns 365, so the Night risk is `min(0.9, 365*0.002)=0.73` for a full-condition pump that was inspected exactly on schedule. It grows without bound and can spuriously fail a healthy pump; it also misreports overdue days to the agent.
- **Fix:** measure elapsed days since `lastInspectedYearIndex/day` (or `registeredYearIndex`), then subtract the annual interval: e.g. `max(0, elapsedDays − 365)` for an inspected asset, and `max(0, elapsedDays − dueDay)` since registration for a never-inspected one.
- **Positive regression:** inspect day 110 year 0 → `overdueDays` is 0 at day 110 year 1 and 1 at day 111 year 1.
- **Negative regression:** never inspected from registration day 0 → overdue grows monotonically and risk caps at 0.9.

## P-04 (Medium) — Infrastructure assets receive no ordinary condition wear

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts:15-53`.
- **Why it matters:** `structuresWearNight` decrements `state.structures` and manure facilities only. A pump's condition changes only on Night failure (−15) or storm/flood, so a pump that is never drawn on stays at 100 forever and the 110-day inspection has no decay to detect. The "condition decay" stage is event-only.
- **Fix:** apply the monthly structure wear step to `extendedSystems.infrastructure.assets` (bounded 0–100) in `structuresWearNight` or a dedicated Night pass.
- **Positive regression:** after 12 months a healthy pump is below 100 and inspection becomes meaningful.
- **Negative regression:** a repaired pump returns to 100 and the wear clock is not double-applied in one night.

## P-05 (Medium) — Inspection-detected failure never receives the −15 condition penalty

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:3108` (skip failed) vs `:3129` (Night loss); inspection at `:902-913`.
- **Why it matters:** the spec says inspection sets only `failed` and Night applies `conditionPct − 15`. But if the tool's inspection sets `failed`, the Night loop skips the asset, so the penalty is never applied on that path. Two failure paths produce different condition outcomes.
- **Fix:** apply the `−15` (floored at 0) in `inspectInfrastructureAsset` when it sets `failed`, or remove the failed-skip and guard on "already failed this night".
- **Positive regression:** inspect → defect → condition drops 15 exactly once.
- **Negative regression:** Night failure → condition drops 15 exactly once, not 30.

## P-06 (Medium) — Failed-asset notices repeat every night with no suppression

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:3162-3225`.
- **Why it matters:** `flagged` includes every failed asset each night and the notice ids embed `year/day/index`, so a failed pump emits a generic and a kind-specific notice nightly until repaired. Due notices are suppressed by `lastDueNoticeYearIndex`; failure notices are not. This is notice spam that buries other alerts.
- **Fix:** suppress a failure notice when one for the same asset id already exists for the current year, or stamp a `lastFailureNotice...` field analogous to the due stamp.
- **Positive regression:** one failed pump → at most one generic + one kind notice per asset per year.
- **Negative regression:** a newly failed pump still emits immediately.

## P-07 (Low) — Pasture gate returns an unregistered enabling tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/housing.ts:517-521`.
- **Why it matters:** `enablingTool: 'repair_infrastructure'` is not a registered tool (`repair_infrastructure_asset` is). The agent is pointed at a nonexistent action.
- **Fix:** return `'repair_infrastructure_asset'`.
- **Positive regression:** rejection names a registered tool that passes `validateRegisteredToolReference`.
- **Negative regression:** a failed drainage asset still blocks pasture assignment.

## P-08 (Low) — Caps are private and the registration description is narrower than the handler

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:122,125`; `src/farmbench/tools/registry/infrastructure.ts:121-122`.
- **Why it matters:** `MAX_STORM_STRUCTURE_DAMAGE_PCT`/`MAX_FLOOD_EXPOSURE_DAMAGE_PCT` are not exported, so the named authorities cannot be imported by tests/consumers. The register description names only ditch/culvert/lane/field-entrance though every kind is accepted.
- **Fix:** export the constants; update the description to the full kind list.
- **Positive regression:** constants importable and equal 40/15.
- **Negative regression:** behaviour unchanged when no asset is exposed.

## P-09 (Low) — Observation asset view omits overdue days, enabling tool and water-service flag

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:1873-1881`.
- **Why it matters:** `get_infrastructure_status` is rich, but the tick observation exposes only `id, kind, conditionPct, dueDay, failed`, so an agent must know to open the status tool to learn overdue days or the next action. (The prompt note claiming no `assets` array is stale.)
- **Fix:** add `overdueDays`, `enablingTool` and, for pump/well/generator, `serviceFactor`/`waterServiceAvailable`/fuel to the projection.
- **Positive regression:** observation of an overdue pump includes `overdueDays>0` and `enablingTool:'inspect_infrastructure_asset'`.
- **Negative regression:** a healthy asset reports `enablingTool:null`.

## P-10 (Medium) — Weather/flood damage never promotes an asset to `failed`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:1321-1329,1777-1786`.
- **Why it matters:** condition can reach 0 while `failed` stays false. Stock water drops to zero (condition-derived), NAV drops to zero, but the failure notices, `failedInfrastructureKinds` and the pump order gate see a healthy asset. The published `STRUCTURE_FAILED_CONDITION_PCT` threshold is honoured by `structureProvidesService`/`generatorInfrastructureFactor` but not by the pump order gates.
- **Fix:** promote `failed` (with a failure date) when condition falls to or below `STRUCTURE_FAILED_CONDITION_PCT` in the weather/flood writers, or make every consumer use the condition threshold.
- **Positive regression:** flood to condition 10 → pump order gate blocks and a failure notice names `repair_infrastructure_asset`.
- **Negative regression:** condition 25 → not failed, service factor 0.0625, no failure notice.
