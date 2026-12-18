# Stage 4: Night execution and the advisory trap

**Stage verdict: Fully functional (with a caveat)** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | No tool call is needed to run the Night loop; `set_automation` is the Evening-committable rule tool. |
| Reachable | PASS | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` calls `runNightAutomations(state, completedClock, context.seed)` exactly when `completedClock.phase === 'night'` (once per simulated day). |
| Executed | PASS | For `irrigation_timer`, the controller is resolved with `assetForRule`, the tuning runs through `executeAutomationAsset` only when power is available and backup can carry the load, and a real `irrigate_run` work order is created when moisture is below the rule threshold. |
| Effective | PASS | Tuning writes `field.pivotUniformityPct`; the work order is a persisted `WorkOrderState` with `effectData: { kind: 'irrigate_field', mm }`. |
| Observable and recoverable | PASS | `AutomationExecution[]` rows become `AUTOMATION_EXECUTED` notices carrying `activate_work_order`, `activationTargetId` and `fieldId`; the rows are also kept on `extendedSystems.lastAutomationNight`. |
| Settled and durable | PASS | `lastAutomationNight` is written only when executions exist and persists with extended systems; the work order persists on `state.workOrders`. |
| Repeatable and economical | PASS (mechanics) | `wornAssets` enforces once-per-asset-per-Night; a second rule on the same asset logs `asset_already_executed_tonight:<id>`. |

## Trace

`src/farmbench/engine/automation.ts#runNightAutomations(state, clock, seed = 'farmbench', containment?)`:

1. Pre-passes: `advanceInfrastructureNight`, `advanceDrainageNight`, `advanceWasteInspectionNight`, `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`.
2. Snapshot `rules` from the input state, `executions: []`, `wornAssets: Set`.
3. For each enabled `irrigation_timer` rule:
   - `controller = assetForRule(next, rule.kind, rule.fieldId, rule.assetId)`.
   - If a controller exists and is not yet worn this Night, and `powerAvailable(next) && automationLoadWithinBackup(next)`, run `executeAutomationAsset(next, controller, clock, seed)` and push `{ ruleId: 'asset:<id>', kind, applied: didWork, reason: 'asset_executed:<kind>' }`.
   - Resolve `field = next.fields.find(id === rule.fieldId)`; missing => execution row `field_missing` and continue (no notice beyond the scheduler-mapped log row).
   - `threshold = rule.triggerPct ?? 40`; `moisturePct = (1 - waterStress(field.soil)) * 100`; `>= threshold` => `above_threshold`.
   - Cancel `proposed` `irrigate_run` orders on that field older than `AUTO_CANCEL_PAUSED_DAYS` (21) via `cancelWorkOrder(order, 'automation_stale')`.
   - `!powerAvailable(next)` => `power_unavailable` execution plus an `IRRIGATION_POWER_UNAVAILABLE` notice.
   - An existing proposed/queued/active `irrigate_run` => `already_scheduled`.
   - Otherwise `createWorkOrder({ id: 'WO-AUTO-<rule>-<year>-<day>', operation: 'irrigate_run', acres: field.acres, effectData: { kind: 'irrigate_field', mm: rule.amount ?? 6 }, status: 'proposed' })`.
   - `canAutoActivate = autoActivateIrrigationEnabled(runConfig) && controller !== undefined && powerAvailable && loadWithinBackup`; a pivot machine and a free qualified operator are then required before `activateWorkOrder`.
   - The execution row is `applied: true` with reason `auto_activated: ...` or `needs_activation: <order> is proposed; ...`, `enablingTool: 'activate_work_order'`, `activationTargetId` and `fieldId`.
4. `wornAssets` is shared with the generic asset loop (a controller already tuned this Night is not run a second time).

`src/farmbench/engine/automation.ts#executeAutomationAsset` evaluates the effect first and wears the asset (`useAutomationAsset`) only when `didWork`, where `didWork` is a real state change or a non-no-op note. `AUTOMATION_NO_PIVOT` is a no-op code, so a controller with no tracked pivot is not worn.

Seed: the scheduler supplies `context.seed` when it is a string; the engine default is `'farmbench'`.

## Entity-specific checks from the prompt

- Rule called only when a serviced, powered asset exists: the *tuning* is; the *work-order proposal* is deliberately independent of the asset (it runs whenever power is available, exactly as `lat.md/scheduler.md` describes: `irrigation_timer` proposes an irrigate work order and emits `needs_activation`, while pivot tuning is a separate asset effect).
- Otherwise `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` and no state change: this literal contract applies to non-irrigation kinds. For `irrigation_timer` with no controller the rule still proposes a work order and no advisory about the missing controller is emitted (IC-L4). A no-controller Night is therefore not advisory-only, but the capital asset itself is silent.
- Advisory-only rule not silently counted as a working loop: the tuning is separate from the work order, and the `AUTOMATION_IRRIGATION_TUNED` message says so. `applied` for the tuning is `didWork`, not `hasAsset`.

## Findings

- **IC-L4** - no controller advisory for `irrigation_timer`.
