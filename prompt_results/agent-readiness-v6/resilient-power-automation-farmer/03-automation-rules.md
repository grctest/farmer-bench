# Stage 3 — Automation rules

Verdict: **Fully functional (source-verified; remediated and unit-tested 2026-12-31; full 365-day runtime not re-probed)**

`set_automation` creates a bounded rule, `buy_automation` installs the irrigation
controller behind a pivot and 40-acre scale gate, Night evaluates the rule and
creates a real `irrigate_run` work order, and `activate_work_order` can bind a
qualified pivot/operator so that settlement delivers actual water. One Low
validation gap remains: an `irrigation_timer` rule with no `fieldId` is accepted and
only fails at Night (F-06).

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| `set_automation` entry | `operations.ts` order 59.5, domain `operations`, phase `M/A/E`, description lists rule kinds | `operations.ts#operationsToolEntries` (line 466) | source-verified |
| Rule bounds | `AUTOMATION_RULE_KINDS`; `triggerPct` 0..100; `amount` 0..24; field/herd existence; `auto_feeder` requires a herd; `assetId` must match the asset's `ruleKind`; duplicate active asset-rule conflict refused; `MAX_AUTOMATION_RULES = 400`; cancel by `ruleId` | `operations.ts` invoke lines ~473–590; `automation-assets.ts#MAX_AUTOMATION_RULES` (line 49) | source-verified |
| Rule persistence | `state.automation.rules`, validated by `assertAutomation` (ids unique, known kind, bounded trigger/amount, boolean enabled, dates) | `state/invariants-advanced-systems.ts#assertAutomation` (line 167) | source-verified |
| `buy_automation` `irrigation_controller` | Profile: `capitalCents 1_200_000`, `annualMaintenanceCents 90_000`, `powerKw 2`, `hoursSavedPerDay 0.5`, `minScale 40`, `scaleBasis 'acres'`, `needsPivot: true`, `ruleKind: 'irrigation_timer'` | `automation-profiles.ts` (line 106) | source-verified |
| Controller install gate | Scale is measured on fields with `pivotUniformityPct !== undefined`; cash gate; one unit per kind; ledger `equipment`/`cash`; `powerKw` adds to installed load | `automation-assets.ts#scaleForAsset`, `#buyAutomationAsset` | source-verified |
| Night caller | `createSchedulerSystem` calls `runNightAutomations` in the Night phase (line ~2326), before paused-order carry-over and dispatch | `scheduler/index.ts#createSchedulerSystem` | source-verified |
| Rule execution | For `irrigation_timer`: find controller; if powered, run the controller's `applyAutomationEffect` (uniformity tuning) once per night; then read the field's water stress; below threshold → `above_threshold`; cancel stale proposed `irrigate_run` orders past `AUTO_CANCEL_PAUSED_DAYS`; if no power → `power_unavailable` + `IRRIGATION_POWER_UNAVAILABLE` notice; if any pending → `already_scheduled`; else create a `WO-AUTO-<ruleId>-<year>-<day>` `irrigate_run` order with `effectData { kind: 'irrigate_field', mm: rule.amount ?? 6 }` | `automation.ts#runNightAutomations` lines 587–765 | source-verified |
| Auto-activation | Only when `runConfig.autoActivateIrrigationEnabled === true`, a controller exists, power is available and backup load covers the load, a pivot for the field exists, and a free qualified operator exists. Otherwise the order remains `proposed` with `enablingTool: activate_work_order` and `activationTargetId` | `automation.ts` lines 722–750 | source-verified |
| Manual activation | `activate_work_order` (`scheduler.ts`, order 12, phase `M/A/E`) resolves the order, refuses machine/operator issues, requires a qualified operator, threads `machineCapabilityVerdict`, and activates/resumes | `tools/registry/scheduler.ts` line 393 → `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Settlement | Completing an `irrigate_run` order hits `crop-completion.ts` (line 1774) for `irrigate_field`, applying real water to the field; `pumpDependentOrdersGate`/`applyPumpDependentOrderExposure` re-check the well/pump at Night; the `machine_operator` specialty gate applies on dispatch | `crop-completion.ts` line 1774; `infrastructure-assets.ts` lines 2881/3006 | source-verified |
| Observation | `AUTOMATION_EXECUTED` notice per execution (rule id, reason, enabling tool, activation target, field); `get_automation_status` shows rules/assets/load/backup; `get_power_status.lastNightExecutions` | `scheduler/index.ts` lines ~2334–2360; `operations.ts` `get_automation_status` | source-verified |
| Settlement/NAV | Controller residual counted in `automationCapitalCents` (condition-scaled); holding 1.2M, forced 0.72M; annual maintenance 90k | `scoring.ts#automationCapitalCents` line 376 | source-verified |

## Full trace

1. **Exposed**: `set_automation` has one registry entry with generated schema; the
   canonical keys seen by the provider include `amount`, `cancel`, `enabled`,
   `kind`, `rule_id`, `rule_type`, `triggerPct`, `field_id`, `herd_id`, `assetId`.
   The validation schema for `operations` mutations is the domain migration schema
   plus the per-tool `allOf`, and accepts the camelCase aliases through
   `TOOL_ARG_ALIASES` + `normalizeToolArgKeys`.
2. **Reachable**: no prerequisite gate; the controller is purchasable when total
   pivot-field acres ≥ 40 and cash ≥ 1,200,000c. `get_automation_status` reports
   `loadWithinBackup`, so the agent can confirm the backup covers the added 2 kW.
3. **Executed**: `set_automation` stores the rule. `runNightAutomations` runs at
   Night through `createSchedulerSystem`; it creates a proposed work order when the
   field is below the trigger threshold. `activate_work_order` binds a pivot and a
   qualified operator.
4. **Effective**: settlement runs through `irrigate_field` at order completion.
   The controller's own Night effect alters pivot uniformity — a separate effect that
   does not deliver water (`applyAutomationEffect` line 999).
5. **Observable / recoverable**: every refusal names a recovery (`needs_activation`
   naming `activate_work_order`; `power_unavailable` naming `buy_automation` /
   `refuel_generator`; `already_scheduled`; `above_threshold`; `field_missing`).
6. **Settled / durable**: rule and asset persist in `state.automation` /
   `extendedSystems.automationAssets`; the order is a regular `WorkOrderState`
   subject to the canonical uniqueness sweep and `assertStateInvariants`.
7. **Repeatable / economical**: a second rule cycle works; a duplicated rule id
   overwrites; the 400-rule cap refuses with `RECORD_CAP_EXCEEDED`;
   `auto_feeder`/`irrigation_controller` maintenance repeats yearly through
   `chargeAutomationAnnualMaintenance` (pro-rated in the install year).

## Gate assessment

| Gate | Result | Notes |
|---|---|---|
| Exposed | Pass | One registry entry; correct phase/domain; provider-visible |
| Reachable | Pass | Scale (pivot acres ≥ 40) and cash gates are explicit and disclosed |
| Executed | Pass | Real handler, real Night rule, real order creation and settlement |
| Effective | Pass | Water arrives through the existing `irrigate_field` seam; no caller label drives it |
| Observable / recoverable | Pass | Needs-activation reason names the enabling tool; notices and status reads disclose state |
| Settled / durable | Pass | State persists; invariants cover rules and assets |
| Repeatable / economical | Partially | Calendar year maintenance repeats; economics not probed |

## Finding

### F-06 (Low)

`set_automation` validates `fieldId` only when supplied. An `irrigation_timer`
rule created with no `fieldId` is accepted (`OK`) and stored; at Night the
`irrigation_timer` branch (line 587) finds no field and logs
`reason: 'field_missing'` with no advisory notice (the advisory notice is only
emitted in the non-irrigation branch). The agent learns only from a later
`AUTOMATION_EXECUTED` notice that nothing happened.

**Fix**: in `operations.ts#set_automation`, require a non-empty `fieldId` that
exists for `kind === 'irrigation_timer'`, returning `VALIDATION_ERROR` with
`enablingTool: 'get_fields'`; mirror in `assertAutomation`.

### Note

`irrigation_timer` auto-activation is gated by
`runConfig.autoActivateIrrigationEnabled`; the default is `false`
(`run-config.ts#autoActivateIrrigationEnabled`, line 336), so the default path is
`proposed` order + explicit `activate_work_order`. This matches the documented
"proposes … needs_activation" behaviour.

## Post-remediation status (2026-12-31)

F-06 is implemented and verified: `set_automation` refuses an `irrigation_timer`
rule without a field with `VALIDATION_ERROR` and `enablingTool: 'get_fields'`,
and the state invariant mirrors the rule. The original finding text above is
preserved as the pre-remediation snapshot.
