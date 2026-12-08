# Findings and fixes — pump

Ranked Critical / High / Medium / Low. Every finding is `source-verified` against current source unless stated. No Critical finding was established from source alone (no money mint or state corruption was proven).

## P-01 (High) — Pump condition does not gate irrigation; the persisted field derate has no reader

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:2587-2620` (`pumpDependentOrdersGate`), `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66`, `src/farmbench/engine/infrastructure-service.ts:227-288`.
- **Why it matters:** both irrigation gates test `asset.failed === true` only. A pump damaged by storm/flood to condition 0 (`failed` is never set on weather damage) still admits irrigation orders. `fieldInfrastructureServiceFactor` writes `field.infrastructureServiceFactor`, but nothing in `src/farmbench` reads it, so the "general field derate" is a persisted-but-dead seam. Stock water is the only enterprise that sees pump condition.
- **Fix:** in `pumpDependentOrdersGate` (and the `failedInfrastructureKinds` check in `assertIrrigationOrderGates`) treat `infrastructureKindFactor(state, 'pump'|'well', fieldId) <= 0` as blocked, mirroring `waterSystemStatus`; consume `field.infrastructureServiceFactor` in irrigation settlement or delete the field write.
- **Positive regression:** pump at condition 10, `failed` unset → `irrigate_field` rejected `IRRIGATION_ASSET_FAILED`, stock water zero.
- **Negative regression:** pump at condition 100 → `irrigate_field` succeeds; field derate 1.
- **Re-verified:** `pumpDependentOrdersGate` filters only `asset.failed === true` (`infrastructure-assets.ts:2596-2611`); `assertIrrigationOrderGates` checks `failedInfrastructureKinds` (`field-work-irrigation-gates.ts:46`); `field.infrastructureServiceFactor` is written at `infrastructure-service.ts:279` and read only by its own writer at `:274` (source-verified).

## P-02 (High) — Post-dispatch pump failure only emits a notice; the bound order keeps running

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:2720-2758` (`applyPumpDependentOrderExposure`), `src/farmbench/engine/scheduler/index.ts:894,1157,1627,1707` (`infrastructureBlocksField` only).
- **Why it matters:** the docstring says a pump failing after binding "cannot silently deliver no water", but the function only appends `PUMP_DEPENDENT_ORDER_BLOCKED`. The scheduler pauses only on drainage kinds, so an active `irrigate_run` continues to settlement with no pump gate. This is a notice without a state change.
- **Fix:** in the scheduler pause path, also pause active irrigation orders when `pumpDependentOrdersGate(state, order.fieldId).blocked`; or have `applyPumpDependentOrderExposure` return a state with those orders paused/reserved.
- **Positive regression:** active irrigate order + pump fails at Night → order moves to paused with `PUMP_DEPENDENT_ORDER_BLOCKED`, no water applied.
- **Negative regression:** healthy pump → order completes and applies water.
- **Re-verified:** `applyPumpDependentOrderExposure` only appends a notice (`infrastructure-assets.ts:2734-2756`); it is called at `:3100` and `:3226`; the scheduler still consults only `infrastructureBlocksField` (`scheduler/index.ts:894,1157,1627,1707`) (source-verified).

## P-03 (High) — `infrastructureOverdueDays` over-counts one full year per year, making on-time inspections look 365 days overdue

- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/engine/infrastructure-service.ts:103-115`.
- **Why it matters:** `(yearIndex − origin)*365 + day − dueDay` treats `dueDay` as a once-ever offset. Inspect at year 0 day 110 (`dueDay` 110); at year 1 day 110 it returns 365, so the Night risk is `min(0.9, 365*0.002)=0.73` for a full-condition pump that was inspected exactly on schedule. It grows without bound and can spuriously fail a healthy pump; it also misreports overdue days to the agent.
- **Fix:** measure elapsed days since `lastInspectedYearIndex/day` (or `registeredYearIndex`), then subtract the annual interval: e.g. `max(0, elapsedDays − 365)` for an inspected asset, and `max(0, elapsedDays − dueDay)` since registration for a never-inspected one.
- **Positive regression:** inspect day 110 year 0 → `overdueDays` is 0 at day 110 year 1 and 1 at day 111 year 1.
- **Negative regression:** never inspected from registration day 0 → overdue grows monotonically and risk caps at 0.9.
- **Re-verified:** formula unchanged at `infrastructure-service.ts:107-114`; the same inflated overdue also feeds the inspection risk `min(0.95, ...)` at `infrastructure-assets.ts:889-893`, not only the Night risk at `:3111-3115` (source-verified).

## P-04 (Medium) — Infrastructure assets receive no ordinary condition wear

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts:15-53`.
- **Why it matters:** `structuresWearNight` decrements `state.structures` and manure facilities only. A pump's condition changes only on Night failure (−15) or storm/flood, so a pump that is never drawn on stays at 100 forever and the 110-day inspection has no decay to detect. The "condition decay" stage is event-only.
- **Fix:** apply the monthly structure wear step to `extendedSystems.infrastructure.assets` (bounded 0–100) in `structuresWearNight` or a dedicated Night pass.
- **Positive regression:** after 12 months a healthy pump is below 100 and inspection becomes meaningful.
- **Negative regression:** a repaired pump returns to 100 and the wear clock is not double-applied in one night.
- **Re-verified:** `structuresWearNight` still wears only `state.structures` and `extendedSystems.manureStorage` (`structure-wear-night.ts:24-52`) (source-verified).

## P-05 (Medium) — Inspection-detected failure never receives the −15 condition penalty

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:3108` (skip failed) vs `:3129` (Night loss); inspection at `:902-913`.
- **Why it matters:** the spec says inspection sets only `failed` and Night applies `conditionPct − 15`. But if the tool's inspection sets `failed`, the Night loop skips the asset, so the penalty is never applied on that path. Two failure paths produce different condition outcomes.
- **Fix:** apply the `−15` (floored at 0) in `inspectInfrastructureAsset` when it sets `failed`, or remove the failed-skip and guard on "already failed this night".
- **Positive regression:** inspect → defect → condition drops 15 exactly once.
- **Negative regression:** Night failure → condition drops 15 exactly once, not 30.
- **Re-verified:** inspection stamps `failed` without touching `conditionPct` (`infrastructure-assets.ts:902-913`); the Night loop skips failed assets at `:3108` and applies `−15` only at `:3129` (source-verified).

## P-06 (Medium) — Failed-asset notices repeat every night with no suppression

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:3162-3225`.
- **Why it matters:** `flagged` includes every failed asset each night and the notice ids embed `year/day/index`, so a failed pump emits a generic and a kind-specific notice nightly until repaired. Due notices are suppressed by `lastDueNoticeYearIndex`; failure notices are not. This is notice spam that buries other alerts.
- **Fix:** suppress a failure notice when one for the same asset id already exists for the current year, or stamp a `lastFailureNotice...` field analogous to the due stamp.
- **Positive regression:** one failed pump → at most one generic + one kind notice per asset per year.
- **Negative regression:** a newly failed pump still emits immediately.
- **Re-verified:** failure notices are regenerated every Night with `year/day/index` ids (`infrastructure-assets.ts:3187-3223`); only due notices are stamped via `lastDueNoticeYearIndex` (`:3134-3146`) (source-verified).

## P-07 (Low) — Pasture gate returns an unregistered enabling tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/housing.ts:517-521`.
- **Why it matters:** `enablingTool: 'repair_infrastructure'` is not a registered tool (`repair_infrastructure_asset` is). The agent is pointed at a nonexistent action.
- **Fix:** return `'repair_infrastructure_asset'`.
- **Positive regression:** rejection names a registered tool that passes `validateRegisteredToolReference`.
- **Negative regression:** a failed drainage asset still blocks pasture assignment.
- **Re-verified:** `housing.ts:520` still returns `repair_infrastructure`; that string is the registered tool's *action* (`registry/infrastructure.ts:250-252`), and `ENABLING_TOOL_NAME_ALIASES` has no mapping for it (`enabling-tool-aliases.ts:1-5`) (source-verified).

## P-08 (Low) — Caps are private and the registration description is narrower than the handler

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:122,125`; `src/farmbench/tools/registry/infrastructure.ts:121-122`.
- **Why it matters:** `MAX_STORM_STRUCTURE_DAMAGE_PCT`/`MAX_FLOOD_EXPOSURE_DAMAGE_PCT` are not exported, so the named authorities cannot be imported by tests/consumers. The register description names only ditch/culvert/lane/field-entrance though every kind is accepted.
- **Fix:** export the constants; update the description to the full kind list.
- **Positive regression:** constants importable and equal 40/15.
- **Negative regression:** behaviour unchanged when no asset is exposed.
- **Re-verified:** both constants remain module-private at `infrastructure-assets.ts:122,125`; the description at `registry/infrastructure.ts:121-122` still lists only four kinds while `INFRASTRUCTURE_ASSET_KINDS` has thirteen (`infrastructure-assets.ts:161-175`) (source-verified).

## P-09 (Low) — Observation asset view omits overdue days, enabling tool and water-service flag

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:1873-1881`.
- **Why it matters:** `get_infrastructure_status` is rich, but the tick observation exposes only `id, kind, conditionPct, dueDay, failed`, so an agent must know to open the status tool to learn overdue days or the next action. (The prompt note claiming no `assets` array is stale.)
- **Fix:** add `overdueDays`, `enablingTool` and, for pump/well/generator, `serviceFactor`/`waterServiceAvailable`/fuel to the projection.
- **Positive regression:** observation of an overdue pump includes `overdueDays>0` and `enablingTool:'inspect_infrastructure_asset'`.
- **Negative regression:** a healthy asset reports `enablingTool:null`.
- **Re-verified:** the observation projection is still exactly `{id, kind, conditionPct, dueDay, failed}` (`observe-views.ts:1873-1881`), while `get_infrastructure_status` exposes overdue days, enabling tool and service factor (`registry/infrastructure.ts:370-414`) (source-verified).

## P-10 (Medium) — Weather/flood damage never promotes an asset to `failed`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:1321-1329,1777-1786`.
- **Why it matters:** condition can reach 0 while `failed` stays false. Stock water drops to zero (condition-derived), NAV drops to zero, but the failure notices, `failedInfrastructureKinds` and the pump order gate see a healthy asset. The published `STRUCTURE_FAILED_CONDITION_PCT` threshold is honoured by `structureProvidesService`/`generatorInfrastructureFactor` but not by the pump order gates.
- **Fix:** promote `failed` (with a failure date) when condition falls to or below `STRUCTURE_FAILED_CONDITION_PCT` in the weather/flood writers, or make every consumer use the condition threshold.
- **Positive regression:** flood to condition 10 → pump order gate blocks and a failure notice names `repair_infrastructure_asset`.
- **Negative regression:** condition 25 → not failed, service factor 0.0625, no failure notice.
- **Re-verified:** storm (`infrastructure-assets.ts:1321-1329`) and flood (`:1776-1786`) writers change only `conditionPct` and stamps; `pumpDependentOrdersGate` reads only `failed` (`:2596-2611`) while `infrastructureServiceFactor` honours the 20% threshold (`infrastructure-service.ts:140-142`) (source-verified).

## New findings (enhancement pass)

## NEW-01 (Medium) — Stock water ignores pump field scope, so one field pump failure stops the whole farm's stock water

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/water-operations.ts:269-276` (`infrastructureKindFactor(state, 'pump')` with no field), `src/farmbench/engine/infrastructure-assets.ts:2592-2611` (`pumpDependentOrdersGate` scopes by `fieldId`).
- **Why it matters:** `pumpDependentOrdersGate(state, fieldId)` treats a pump scoped to another field as out of scope, but `waterSystemStatus` aggregates every pump farm-wide, so a failed field-scoped pump zeroes stock water for all herds while irrigation on other fields is allowed. The `pumpDependentOrdersGate` docstring claims the two paths mirror; they do not. This over-blocks a farm-wide service from a local asset and hides the scope from the agent.
- **Fix:** choose one scope authority. If the yard system is served by unscoped assets, read only `asset.fieldId === undefined` pumps in `waterSystemStatus`; if farm-wide is intended, make `pumpDependentOrdersGate` farm-wide and document it. Echo the resolved scope in `get_infrastructure_status`.
- **Positive regression:** a failed pump scoped to field A leaves stock water supplied by the yard pump and blocks only field-A irrigation.
- **Negative regression:** an unscoped pump failure still sets `waterSystemStatus.failed` and blocks every dependent order.

## Enhancement pass summary

| ID | Disposition | Current evidence |
|---|---|---|
| P-01 | Confirmed | `infrastructure-assets.ts:2587-2620`; `field-work-irrigation-gates.ts:46-66`; `infrastructure-service.ts:227-288` |
| P-02 | Confirmed | `infrastructure-assets.ts:2720-2758,3100,3226`; `scheduler/index.ts:894,1157,1627,1707` |
| P-03 | Confirmed | `infrastructure-service.ts:103-115`; `infrastructure-assets.ts:889-893,3111-3115` |
| P-04 | Confirmed | `finance/structure-wear-night.ts:15-53` |
| P-05 | Confirmed | `infrastructure-assets.ts:902-913,3108,3129` |
| P-06 | Confirmed | `infrastructure-assets.ts:3163-3225` |
| P-07 | Confirmed | `housing.ts:517-521`; `enabling-tool-aliases.ts:1-5` |
| P-08 | Confirmed | `infrastructure-assets.ts:122,125`; `registry/infrastructure.ts:121-122` |
| P-09 | Confirmed | `observe-views.ts:1873-1881` |
| P-10 | Confirmed | `infrastructure-assets.ts:1321-1329,1776-1786` |
| NEW-01 | New (Medium) | `water-operations.ts:269-276` vs `infrastructure-assets.ts:2592-2611` |

Counts: 10 confirmed / 0 corrected / 0 invalidated / 1 new. All claims are source-verified; runtime was not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup for any future probe).
