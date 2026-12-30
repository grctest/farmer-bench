# 05 Infrastructure

## Scope

Trace `register_infrastructure_asset`, `inspect_infrastructure_asset`, and
`repair_infrastructure_asset` for ditches, culverts, lanes, and entrances, including seeded
Night failures and field-work blocking.

## Evidence matrix

| Gate | Exact source | Result | Class |
|---|---|---|---|
| Kinds | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` includes `ditch`, `culvert`, `lane`, `field_entrance`, plus fence/gate/barn/silo/grain_bin/well/pump/generator/flower_cooler; `DRAINAGE_ASSET_KINDS` = first four | tracked (**source-verified**) | source-verified |
| Registration tool | `infrastructureToolEntries` order 59.91, domain `operations`, action `register_infrastructure`, phase `M/A/E`; `REQUIRED_TOOL_ARGS` requires `assetId` + `kind` | provider-visible (**source-verified**) | source-verified |
| Register validation | unknown kind → `VALIDATION_ERROR`; unknown field → `UNKNOWN_FIELD`; inventory ≥ `MAX_INFRASTRUCTURE_ASSETS` → `RECORD_CAP_EXCEEDED`; cash checked before ledger; `addInfrastructureAsset` rejects duplicate id, full cap, unknown field and invalid repair cost; caller `conditionPct`/`dueDay`/`repairCostCents` echoed in `ignoredArgs` | fail closed (**source-verified**) | source-verified |
| Registration cost | `infrastructureRegistrationCostCents(kind)` = 100,000 for fixed kinds, calibrated bin band for grain_bin/silo; engine sets dueDay via `infrastructureDueDay`, repair cost `round(cost×0.15)`, condition 100 | engine-derived (**source-verified**) | source-verified |
| Inspect | order 59.92, phase `M/A/E`, closed schema `{assetId}`; requires `context.seed`; `inspectInfrastructureAsset` rolls `uniform(seed,'machinery',day,'infrastructure:<assetId>')` against `((100−condition)/100)s0.3 + overdue×0.002`; `INSPECTION_DEFECT` on failure; stamps `lastInspectedYearIndex/Day`, removes due-notice stamp | reachable seeded failure (**source-verified**) | source-verified |
| Repair | order 59.93, phase `M/A/E`, closed schema `{assetId, work_order_id?, order_id?}`; `NO_REPAIR_NEEDED`; `INSUFFICIENT_CASH`; `repairInfrastructureAsset` posts debit `repairs` / credit `cash`, condition 100, `failed:false`, re-applies service derates; optional completed construct work order path is bound to the asset | live recovery, correctly expensed (**source-verified**) | source-verified |
| Night failures | `automation.ts#runNightAutomations` starts with `advanceInfrastructureNight` (in `createSchedulerSystem` when `completedClock.phase === 'night'`); rolls overdue failures from the run seed, emits `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices with enabling tools, once per asset per year | live Night caller (**source-verified**) | source-verified |
| Field-work blocking | `infrastructureBlocksField` = any failed `DRAINAGE_ASSET_KINDS` asset on the field or unscoped; `scheduler/index.ts` pauses affected orders with `FIELD_BLOCKED_BY_<KIND>` + `enablingTool: repair_infrastructure_asset`; `infrastructureFieldGate` explains the block | gates real work orders (**source-verified**) | source-verified |
| Drainage service derate | `applyInfrastructureServiceDerates` writes `drainage.assetServiceFactor = drainageAssetServiceFactor(state, fieldId)` from failed ditch 0.45 / culvert 0.55 / lane 0.75 / entrance 0.8, read by `effectiveDrainageCoefficientMmPerDay` | persisted impact on tile drainage (**source-verified**) | source-verified |
| Status | `get_infrastructure_status` order 59.94, phase `'*'`, publishes `conditionPct`, `dueDay`, `overdueDays`, `daysUntilDue`, `failed`, `serviceFactor`, `serviceAvailable`, `enablingTool`, optional `blockingCode`/`failedAssetIds` | visible + recoverable (**source-verified**) | source-verified |
| Invariants | `assertInfrastructureState` validates cap, unique ids, kinds, field refs, condition, due day 1..365, repair cost, complete inspection/failure dates; `assertDrainageState` bounds drainage fractions | hub-validated (**source-verified**) | source-verified |
| NAV | `infrastructureAssetNavValueCents` = `basis × condition − (failed ? repairCostCents : 0)` inside `structures` | priced once (**source-verified**) | source-verified |

## Trace

`register_infrastructure_asset` → validation → ledger (structures/cash) → `addInfrastructureAsset`
→ `applyInfrastructureServiceDerates` (writes field drainage factor). Night: `createSchedulerSystem`
→ `runNightAutomations` → `advanceInfrastructureNight` (seeded failure + notices) → affected
field work orders pause in the scheduler loop with `infrastructureFieldGate`. Recovery:
`repair_infrastructure_asset` → `repairInfrastructureAsset` (expensed to `repairs`) →
`applyInfrastructureServiceDerates` restores factor 1. (**source-verified**)

## Notes

- The infrastructure asset inventory and the tile system are linked only through
  `drainage.assetServiceFactor`; a failed ditch/culvert/lane/entrance reduces tile capacity to
  45/55/75/80% of its prior effect and emits `FIELD_BLOCKED_BY_<KIND>` on field work.
- Default `assetId` is `${kind}-${state.clock.day}` (no year), so registering the same kind on
  the same day in a later year collides; agent must pass an explicit id. (Low, folded into
  TD-11.)

## Status

- Evidence class: **source-verified** only
- Runtime probe: not performed
- Outcome: infrastructure assets are reachable, observable, blocking and recoverable.

