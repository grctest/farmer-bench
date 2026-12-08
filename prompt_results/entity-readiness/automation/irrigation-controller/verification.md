# Verification - irrigation controller

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 1,200,000c / 90,000c / 2 kW / 0.5 h saved / 0.25 h hands / min 40 acres / `needsPivot` / rule `irrigation_timer` (`src/farmbench/engine/automation-profiles.ts`).
- Timer branch (`src/farmbench/engine/automation.ts`): threshold `triggerPct ?? 40` against `(1 - waterStress(soil)) * 100`; stale order auto-cancel; `powerAvailable` check; duplicate guard; order with `effectData.mm = amount ?? 6`; activation gated by `autoActivateIrrigationEnabled(runConfig)`, controller, power/backup and a free qualified operator.
- `autoActivateIrrigationEnabled` is true only when the config flag is explicitly true (`run-config.ts:338-342`).
- `autoIrrigationTuning` adds `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` to `pivotUniformityPct`, capped at 100, `AUTOMATION_NO_PIVOT` when no pivot (`automation-effects.ts:369-420`).
- Shared purchase gates, wear/service, load and observation.

## Not verified

- Any runtime execution or economic outcome (no probe).
- Field-water delivery on order completion (the irrigation operation is downstream and was not traced this session).
- Asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified source-only against the current tree (no runtime probe authorised; fixed setup if runtime is ever used: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days).

Re-verified:
- Profile 1,200,000c / 90,000c / 2 kW / 0.5 h / 0.25 h / 40 acres / `needsPivot` / `irrigation_timer` (`automation-profiles.ts:113-124`).
- Timer branch: threshold at `automation.ts:543-553`, power-only creation gate `:580-606`, duplicate guard `:607-623`, order/`mm = amount ?? 6` `:636-645`, auto-activation gate `:646-660`.
- `autoActivateIrrigationEnabled` default false (`run-config.ts:338-342`).
- Tuning effect `autoIrrigationTuning` (`automation-effects.ts:369-420`), `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` (`:369`), consumed downstream by `pivotUniformityFactor` at irrigation settlement (`water-rights.ts:1721-1763`).
- Observation callers live: `operations.ts:768-769`, `observe-views.ts:3431`.

New issue NEW-01: traced the auto-activated order into the scheduler. `reserveWorkOrder(order, controller.id, operatorId)` (`automation.ts:654-660`) binds the automation asset id; the scheduler resolves `machineById` from `state.machinery.machines` (`scheduler/index.ts:927-928`) and pauses unknown machines (`:947-964`); `pauseWorkOrder` for kind `operator` keeps both bindings (`scheduler/work-orders.ts:780-799`) and `resumeWorkOrder` does not rebind the machine (`:806-831`).

New issue NEW-02: `autoIrrigationTuning` scopes on `asset.linkedId` only (`automation-effects.ts:372-395`), not the rule's `fieldId` passed to `assetForRule` (`automation.ts:511-517`); the tuning also runs before the field-existence check (`automation.ts:518-541`).

Grep/read queries used: `pivotUniformityPct`, `irrigate_run`, `waterStress`, `autoActivateIrrigationEnabled`, `reserveWorkOrder|activateWorkOrder`, `machineId` under `engine/scheduler`, `dryerServiceAdjustedBatch` (not applicable), `automationAssets`.

Stage documents edited: stage-03 (verdict Fully functional -> Partially functional), stage-04 (activation row and IR-F01 positive regression corrected). Other stage documents left unchanged.

Evidence-class summary: all enhanced claims source-verified; no runtime probe; no committed artifact relied on for the new finding.
