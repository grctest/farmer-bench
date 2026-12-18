# Findings and fixes - irrigation controller (`irrigation_controller`)

Ranked Critical / High / Medium / Low. Every finding is **open** in the current tree and **source-verified** (or **committed-artifact** where a checked-in schema artifact is cited); none was reproduced by a runtime probe. Each names the exact source authority and a paired positive/negative regression scenario.

Reasoning basis: seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

| ID | Severity | Status | Title |
|---|---|---|---|
| IC-H1 | High | Open | Zoned irrigation completion bypasses permit and energy settlement for the automation-created order |
| IC-H2 | High | Open | `report_grid_outage` provider schema omits `days`, `cause` and `extend` |
| IC-M1 | Medium | Open | `set_automation` provider schema omits `assetId` |
| IC-M2 | Medium | Open | `buy_automation` provider schema omits `linkedId` |
| IC-M3 | Medium | Open | Irrigation scale gate and tuning key on `pivotUniformityPct`, not the irrigated parcel or pivot machine; `SCALE_NOT_MET` names no enabling tool |
| IC-M4 | Medium | Open | `inspect_pivot` is classified as a read tool, so `fieldId`, `uniformityPct` and `service` are dropped from its provider schema |
| IC-M5 | Medium | Open | `set_automation` accepts more than the 400-rule invariant cap, turning agent input into a `HARNESS_ERROR` |
| IC-M6 | Medium | Open | Automation labour-saving credit is granted for unbound or worn-out assets |
| IC-L1 | Low | Open | Worn-out asset logs `no_enabled_rule`; `AUTOMATION_ASSET_WORN_OUT` maps to `buy_automation` while the alert says `service_automation` |
| IC-L2 | Low | Open | `get_automation_status` omits the last execution |
| IC-L3 | Low | Open | Automation sale/service postings to the shared `equipment` account leave basis drift for the tax depreciation cap |
| IC-L4 | Low | Open | `irrigation_timer` accepts no `fieldId`, and a missing controller produces no advisory naming `buy_automation` |
| IC-L5 | Low | Open | Residual-labour upkeep debits the `custom_work` income account |

---

## IC-H1 - Zoned irrigation completion bypasses permit and energy settlement for the automation-created order

**Severity:** High
**Status:** Open

**Claim.** The `irrigate_run` order created by `runNightAutomations` has no `zones` plan. On a zoned field - every opening field carries two zones - the scheduler fans the completion out to `applyZoneDECommit` per zone, whose `irrigate_run` case adds `mm` directly to zone soil water and never draws the water right, records an irrigation event, or posts the pumping electricity. The shared order-time gate (`assertIrrigationOrderGates`) is also never applied to the automation-created order. An agent can therefore deliver field water through the `irrigation_timer` rule without a permit draw or an energy bill.

**Evidence.**
- `src/farmbench/engine/automation.ts#runNightAutomations` builds the order with `createWorkOrder({ operation: 'irrigate_run', effectData: { kind: 'irrigate_field', mm } })` and no `zones`; it never calls the irrigation gate.
- `src/farmbench/tools/registry/field-work.ts#createIrrigateWorkOrder` is the public path and is wrapped in `assertIrrigationOrderGates` (`src/farmbench/tools/registry/field-work-irrigation-gates.ts`).
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (fan-out branch): `deGated && deZoned && progressed.order.zones === undefined` -> loop `applyZoneDECommit(next, order, zone.id, ...)`; the whole-field `applyCropWorkOrderCompletion` is then skipped by `!(deGated && deZoned)`.
- `src/farmbench/engine/crop-zone-commit.ts#ZONE_DE_OPS` contains `irrigate_run`; `#applyZoneDECommit` `case 'irrigate_run'` writes `zoneSoils[zoneId].waterMm` and returns. No `state.water`, no `usedMl`, no `postLedgerEntry`.
- `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` is the settlement authority that enforces burst/permit/well, records `IrrigationEventState`, increments `usedMl`, and posts `utilities`/`cash`; it runs only on the non-zoned path (or for zone-scoped orders).

**Fix.** Create one engine-level irrigation settlement and call it from both paths:
- In `src/farmbench/engine/water-rights.ts`, extract the permit/well/capacity/right-usage/energy portion of `applyIrrigateCompletion` into `settleIrrigationPass(state, order, effectData, completedClock)` returning `{ state, appliedMm, zoneEffectiveMm }`, keyed once by `irrigate:<order.id>` through `postOnceKeyedLedgerEntry`.
- In `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` `case 'irrigate_run'`, call it once per order (first zone computes and persists the settlement; later zones read the persisted `IrrigationEventState`/once key and only write their own zone soil water).
- In `src/farmbench/engine/automation.ts#runNightAutomations`, apply the same engine gate before creating the order: move the engine checks of `assertIrrigationOrderGates` into `src/farmbench/engine/water-rights.ts#irrigationOrderGate` and call it from both `field-work-irrigation-gates.ts` and the automation branch, recording a refusal reason plus `enablingTool`.

**Regression scenarios.**
- Positive: 40-acre zoned field with a water right and a bound pivot, `irrigation_timer` below threshold, activate and complete one `WO-AUTO-...` order -> `water.rights[].usedMl` rises by the pumped volume, exactly one `utilities`/`cash` posting exists for the order, and zone soil water rises.
- Negative: same field with no water right and no irrigation-supporting parcel feature -> the order is refused or failed with a specific code, `usedMl` and zone soil water are unchanged, no ledger entry is posted, and re-running the completion posts nothing.

---

## IC-H2 - `report_grid_outage` provider schema omits `days`, `cause` and `extend`

**Severity:** High
**Status:** Open

**Claim.** The only agent tool that can put the grid down for a chosen number of nights declares no `days` argument, so a schema-conforming agent cannot use it: the handler reads `input['days']`, gets `Number.NaN`, and returns `VALIDATION_ERROR`.

**Evidence.**
- `src/farmbench/tools/registry/operations.ts#report_grid_outage` (order 79, phase `'*'`) reads `days`, `cause` and `extend` and calls `src/farmbench/engine/power-system.ts#reportGridOutage`.
- Committed artifact `docs/reference/tools/operations-7.json` for `report_grid_outage` lists `action, daysRemaining, head_count, hiveCount, nightMove, payForSandbags, verb, dry_run` - no `days`, `cause` or `extend`.
- The per-tool fallback table has `days`, but `src/farmbench/tools/registry.ts#mutationToolArgKeys` drops any key whose words are not in the tool description/name/action, and the description never says "days".

**Fix.** In `src/farmbench/tools/registry/operations.ts#report_grid_outage`, add
`inputSchema: schemaWithExtraArgs('report_grid_outage', 'operations', { days: { type: 'integer', minimum: 1, maximum: 30 }, cause: { type: 'string' }, extend: { type: 'boolean' } })`.

**Regression scenarios.**
- Positive: `report_grid_outage {days: 3}` -> `OK`, `power.gridUp === false`, `outageDaysRemaining === 3`, and `get_power_status` shows the outage.
- Negative: `report_grid_outage {days: 0}` or `{days: 31}` -> `VALIDATION_ERROR` and the power state is unchanged.

---

## IC-M1 - `set_automation` provider schema omits `assetId`

**Severity:** Medium
**Status:** Open

**Claim.** The Night loop supports an exact asset binding (`rule.assetId`), and the handler validates it, but the provider-facing schema does not contain `assetId` (or `asset_id`), so a schema-conforming agent cannot bind a controller to a rule. With two same-kind assets, `assetForRule` returns `undefined` and neither asset executes.

**Evidence.**
- `src/farmbench/tools/registry/operations.ts#set_automation` reads `assetId`/`asset_id`, validates existence, rule-kind match, feeder link and one enabled rule per asset.
- `src/farmbench/engine/automation.ts#runNightAutomations` passes `rule.assetId` to `assetForRule` (the I-F2 engine-side recheck: it is honoured).
- Committed artifact `docs/reference/tools/operations.json` for `set_automation`: properties `action, advisoryOnly, amount, amountCents, cancel, cancelFeeCents, enabled, field_id, frostPocketOffsetC, guardianHerdId, guardian_herd_id, herd_id, nightMove, rainNextTicks, rule_id, rule_type, stop_rule, triggerCents, triggerPct, verb, withdrawal_ticks, work_order_id, dry_run` - no `assetId`/`asset_id`. `mutationToolArgKeys` drops `asset` because the description never mentions assets.

**Fix.** In `src/farmbench/tools/registry/operations.ts#set_automation`, add a hand-written
`inputSchema: schemaWithExtraArgs('set_automation', 'operations', { ruleType: { type: 'string', enum: [...AUTOMATION_RULE_KINDS] }, ruleId: { type: 'string' }, fieldId: { type: 'string' }, herdId: { type: 'string' }, assetId: { type: 'string' }, triggerPct: { type: 'number' }, amount: { type: 'number' }, cancel: { type: 'boolean' }, enabled: { type: 'boolean' } })`
(or, minimally, mention "assetId" in the description so the fallback key survives).

**Regression scenarios.**
- Positive: two controllers on F-1 and F-2, `set_automation {ruleType: 'irrigation_timer', fieldId: 'F-1', assetId: 'AUTO-ASSET-2'}` -> the Night tunes and wears only `AUTO-ASSET-2`.
- Negative: the same call without `assetId` -> ambiguity, no tuning, and an advisory naming `set_automation` with the candidate ids.

---

## IC-M2 - `buy_automation` provider schema omits `linkedId`

**Severity:** Medium
**Status:** Open

**Claim.** `buyAutomationAsset` takes an optional enterprise link, and for `auto_feeder` it is mandatory, but the provider schema has no `linkedId`. For `irrigation_controller` this removes the only way to (a) scope the 40-acre scale check to one field and (b) create an asset that `assetForRule` can match exactly.

**Evidence.**
- `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` reads `linkedId` (feeder requires it; `scaleForAsset` filters by it; the asset stores it).
- `src/farmbench/tools/registry/operations.ts#buy_automation` reads `linkedId` only.
- Committed artifact `docs/reference/tools/operations-5.json` for `buy_automation`: `action, assetClass, assetId, assetKind, daysLate, monthsLate, offFarmHours, verb, dry_run` - no `linkedId`.

**Fix.** Give `buy_automation` an explicit schema in `operations.ts`: `schemaWithExtraArgs('buy_automation', 'operations', { assetKind: { type: 'string', enum: [...AUTOMATION_ASSET_KINDS] }, kind: { type: 'string' }, linkedId: { type: 'string' } })`, and add a required alternative on `assetKind|kind`.

**Regression scenarios.**
- Positive: `buy_automation {assetKind: 'irrigation_controller', linkedId: 'F-1'}` -> the asset stores `linkedId: 'F-1'` and the scale is measured on F-1 only.
- Negative: `linkedId` naming a field without a pivot marker -> `SCALE_NOT_MET`, no asset, no cash movement.

---

## IC-M3 - Irrigation scale gate and tuning key on `pivotUniformityPct`, not the irrigated parcel or pivot machine; `SCALE_NOT_MET` names no enabling tool

**Severity:** Medium
**Status:** Open

**Claim.** The controller's 40-acre gate and its tuning scope both require `field.pivotUniformityPct !== undefined`. Acquiring the only pivot parcel (`irrigated_120`, features `['irrigation_pivot']`) or configuring an `irrigation_pivot` machine to a field does not create that marker. A legitimately irrigated farm therefore gets `SCALE_NOT_MET`, and the refusal names no enabling tool. The marker is instead created by `manage_water_ops pivot` (6,000c, requires an irrigation system or supporting parcel feature) or by `inspect_pivot` (whose arguments are not expressible, IC-M4).

**Evidence.**
- `src/farmbench/engine/automation-assets.ts#scaleForAsset` -> `scaleFor(..., { field: (field) => field.pivotUniformityPct !== undefined })`.
- `src/farmbench/engine/scenario.ts` opening field creation sets `parcelFeatures` from the lease and no `pivotUniformityPct`; `src/farmbench/tools/registry/land-auctions.ts` stamps `parcelFeatures` from the acquired parcel.
- `src/farmbench/tools/registry/machinery-configure.ts#configure_machine` stamps `installedFieldId` on the machine, not `pivotUniformityPct` on the field.
- `src/farmbench/engine/water-operations.ts#servicePivot` is the reachable setter; `src/farmbench/tools/registry/operations.ts#buy_automation` returns `SCALE_NOT_MET` with `minScale`, `scaleBasis`, `currentScale` and no `enablingTool`.

**Fix.** In `src/farmbench/engine/automation-assets.ts`, add `trackedPivotFieldsFor(state)` qualifying a field when `pivotUniformityPct !== undefined` OR `parcelFeatures` includes `'irrigation_pivot'` OR a machine with `equipmentId === 'irrigation_pivot'` has `installedFieldId === field.id`; use it in `scaleForAsset` and in `src/farmbench/engine/automation-effects.ts#autoIrrigationTuning`. In `operations.ts#buy_automation`, add `enablingTool: 'manage_water_ops'` (pivot action) to the `SCALE_NOT_MET` data.

**Regression scenarios.**
- Positive: acquire `irrigated_120` (or configure a pivot machine to F-1) then buy the controller -> `OK` without an extra pivot-service call.
- Negative: a 40-acre dryland field with no pivot feature or machine -> `SCALE_NOT_MET`, no posting, and an `enablingTool` in the response.

---

## IC-M4 - `inspect_pivot` is classified as a read tool, so `fieldId`, `uniformityPct` and `service` are dropped from its provider schema

**Severity:** Medium
**Status:** Open

**Claim.** `inspect_pivot` can mutate `field.pivotUniformityPct` (a metered reading or a service), but its name starts with `inspect_`, so `isReadTool` narrows its schema to paging/date/zone keys. The documented "optional uniformity_pct records a metered reading, service clears clogs" is not expressible, and the tool cannot even name a field.

**Evidence.**
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, entry `inspect_pivot` (order 15.16, phase `'*'`): handler reads `fieldId`, `uniformityPct`, `service` and writes `pivotUniformityPct`.
- `src/farmbench/tools/registry.ts#isReadTool` matches `/^(get_|list_|inspect_|view_|read_|status_?)/`; `#readToolArgKeys` keeps only `READ_ARG_ALLOWLIST` plus id keys whose base word is in the description.
- Committed artifact `docs/reference/tools/field-work-4.json` for `inspect_pivot`: `cursor, from_day, limit, to_day, year_index, zone_id, dry_run`.

**Fix.** In `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, set `readOnly: false` on the `inspect_pivot` entry and give it
`inputSchema: schemaWithExtraArgs('inspect_pivot', 'field_work', { fieldId: { type: 'string' }, uniformityPct: { type: 'number', minimum: 0, maximum: 100 }, service: { type: 'boolean' } })`.

**Regression scenarios.**
- Positive: `inspect_pivot {fieldId: 'F-1', uniformityPct: 80}` -> `field.pivotUniformityPct === 80` and the response reports clogged/under-watered share.
- Negative: `inspect_pivot` with no `fieldId` -> `UNKNOWN_FIELD` and the field is unchanged.

---

## IC-M5 - `set_automation` accepts more than the 400-rule invariant cap, turning agent input into a `HARNESS_ERROR`

**Severity:** Medium
**Status:** Open

**Claim.** `set_automation` appends rules with no length check, while `assertAdvancedSystemsState` rejects more than 400 rules. The 401st rule is accepted, then the next validated Night close throws a `TypeError`, which `classifyToolError` reports as `HARNESS_ERROR`.

**Evidence.**
- `src/farmbench/tools/registry/operations.ts#set_automation`: `rules.push(rule)` with no cap.
- `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation` -> `boundedArray(automation.rules, 'automation.rules')`, `MAX_ADVANCED_SYSTEM_ENTRIES = 400`.
- `src/farmbench/tools/tool-codes.ts#classifyToolError` sends an unexpected `TypeError` to `HARNESS_ERROR`.

**Fix.** Export `MAX_AUTOMATION_RULES = 400` from `src/farmbench/engine/state/advanced-systems-state.ts`, use it in `assertAutomation`, and in `set_automation` refuse a new rule at the cap with `{ code: 'RECORD_CAP_EXCEEDED', data: { cap, enablingTool: 'set_automation with cancel: true' } }`.

**Regression scenarios.**
- Positive: persist 400 rules, the 401st returns `RECORD_CAP_EXCEEDED`, state is unchanged, and the next Night close validates.
- Negative: cancel one rule then add one -> `OK`.

---

## IC-M6 - Automation labour-saving credit is granted for unbound or worn-out assets

**Severity:** Medium
**Status:** Open

**Claim.** `automationLabourHoursForState` sums every installed asset regardless of condition or rule binding, and `overheadReserveHoursForState` subtracts its net hours from the daily reserve. An asset that never executes (no enabled rule, or worn out) still frees schedulable hours, while `chargeAutomationLabourNight` still charges its residual hands-on hours.

**Evidence.**
- `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState`: reduce over `assets` with no `conditionPct`/binding filter.
- `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` (line ~538): `netAutomationHours = automationLabourHoursForState(state).netHoursSavedPerDay` subtracted from the reserve.
- `src/farmbench/engine/automation.ts#chargeAutomationLabourNight`: charges `hoursStillRequiredPerDay` for `assetCount > 0`.

**Fix.** Add `executingAutomationHoursForState(state)` in `automation-assets.ts` that counts only assets with `conditionPct > 0` whose id is in `boundAssetIdsForRules(state)`, and use it in `overheadReserveHoursForState`; keep the installed readout for disclosure.

**Regression scenarios.**
- Positive: buy a controller with no enabled rule -> the reserve is unchanged (no credit) and no tuning occurs.
- Negative: bind a serviced rule -> the reserve falls by 0.25 h (floored at 0.5).

---

## IC-L1 - Worn-out asset logs `no_enabled_rule`; `AUTOMATION_ASSET_WORN_OUT` maps to `buy_automation` while the alert says `service_automation`

**Severity:** Low
**Status:** Open

**Claim.** A worn-out asset is excluded by `assetForRule`, so `boundAssetIdsForRules` does not contain it and the Night log says `no_enabled_rule` instead of naming wear. Separately, `NOTICE_TOOL_BY_CODE.AUTOMATION_ASSET_WORN_OUT` is `buy_automation`, while the alert produced for that code says `service_automation`.

**Evidence.**
- `src/farmbench/engine/automation.ts#runNightAutomations` asset loop: `if (!boundAssetIds.has(asset.id)) { reason: 'no_enabled_rule' }`.
- `src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts` returns `enablingTool: 'service_automation'` for `AUTOMATION_ASSET_WORN_OUT`.
- `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` has `AUTOMATION_ASSET_WORN_OUT: 'buy_automation'`.

**Fix.** In the asset loop, check `asset.conditionPct <= 0` first and push `reason: 'asset_worn_out: call service_automation'`; change the `NOTICE_TOOL_BY_CODE` entry to `service_automation`.

**Regression scenarios.**
- Positive: asset at condition 0 -> the execution row names wear and `service_automation`, and the alert enabling tool is `service_automation`.
- Negative: after servicing, the asset is bound and executes.

---

## IC-L2 - `get_automation_status` omits the last execution

**Severity:** Low
**Status:** Open

**Claim.** The status tool publishes condition, service and load but not the latest Night execution, even though `extendedSystems.lastAutomationNight` exists and the observation/`get_power_status` expose it.

**Evidence.** `src/farmbench/tools/registry/operations.ts#get_automation_status` data has no `lastNight`; `src/farmbench/engine/observe-views.ts#projectAutomationView` reads `lastAutomationNight`; `get_power_status` returns `lastNightExecutions`.

**Fix.** Add `lastNight: state.extendedSystems?.lastAutomationNight ?? null` to the `get_automation_status` data (and a per-asset `lastRun` derived the way `projectAutomationView` does).

**Regression scenarios.**
- Positive: after one Night with an execution, `get_automation_status` reports it.
- Negative: a fresh run reports `null`.

---

## IC-L3 - Automation sale/service postings to the shared `equipment` account leave basis drift for the tax depreciation cap

**Severity:** Low
**Status:** Open

**Claim.** Buying debits `equipment` by full capital; selling credits only the condition-scaled proceeds; servicing debits `equipment` again. The sold asset's residual basis stays on the account, and `postTaxDepreciationNight` uses `accountBalanceCents(ledger, 'equipment')` as the depreciation cap.

**Evidence.**
- `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#sellAutomationAsset`, `#serviceAutomationAsset` all post to `equipment`.
- `src/farmbench/engine/tax.ts#postTaxDepreciationNight` (line ~596): `bookValueCents = accountBalanceCents(withBases.ledger, 'equipment')` caps the deduction.
- NAV is unaffected: `src/farmbench/engine/scoring.ts#automationCapitalCents` reads the asset list, not the account.

**Fix.** In `sellAutomationAsset`, post the full remaining book basis out of `equipment` (credit) with cash at proceeds and the difference to `losses` (or a dedicated write-off entry). In `serviceAutomationAsset`, debit `repairs` instead of `equipment` unless a basis record is written. Add an invariant/test that the `equipment` balance reconciles to machinery plus automation book values.

**Regression scenarios.**
- Positive: buy at 100 condition, sell at 50 -> `equipment` returns to its pre-purchase balance, cash +600,000, `losses` +600,000, NAV net 0.
- Negative: a second sale of the same asset is impossible (`UNKNOWN_ID`), and the depreciation cap never exceeds the remaining recorded basis.

---

## IC-L4 - `irrigation_timer` accepts no `fieldId`, and a missing controller produces no advisory naming `buy_automation`

**Severity:** Low
**Status:** Open

**Claim.** `set_automation` accepts an `irrigation_timer` rule with no `fieldId`. At Night the rule records `field_missing` in the execution log (mapped to an `AUTOMATION_EXECUTED` notice) with no enabling tool. When the rule has a field but no controller, the irrigation branch skips both the advisory and any mention of the asset; only the generic non-irrigation branch emits `AUTOMATION_RULE_ADVISORY`.

**Evidence.**
- `src/farmbench/tools/registry/operations.ts#set_automation`: no field requirement for `irrigation_timer`.
- `src/farmbench/engine/automation.ts#runNightAutomations` irrigation branch: `field_missing` execution with no notice fields; no advisory when `controller === undefined`; the advisory lives only after the non-irrigation `assetForRule` (lines ~749-767).

**Fix.** In `set_automation`, refuse `irrigation_timer` without a `fieldId` (`VALIDATION_ERROR` with `reason` and `enablingTool: 'set_automation'`). In the irrigation branch, when `controller === undefined`, append an advisory notice naming `buy_automation` (and `service_automation` when a serviced asset of the right kind exists but is worn/unbound) before continuing to the work-order proposal.

**Regression scenarios.**
- Positive: a rule with a field but no controller emits an advisory naming `buy_automation` while still proposing the order.
- Negative: a bound, serviced controller emits no advisory and tunes the pivot.

---

## IC-L5 - Residual-labour upkeep debits the `custom_work` income account

**Severity:** Low
**Status:** Open

**Claim.** The nightly residual-labour charge for installed automation posts a debit to `custom_work` (an income account) rather than an expense, so the P&L shows reduced custom-work income instead of automation labour expense.

**Evidence.** `src/farmbench/engine/automation.ts#chargeAutomationLabourNight`: `postLedgerEntry(..., [{ accountId: 'custom_work', direction: 'debit', amountCents: costCents }, { accountId: 'cash', direction: 'credit', ... }])`.

**Fix.** Debit an expense account (`wages` or `repairs`) in the same helper; keep the memo and cash credit.

**Regression scenarios.**
- Positive: one Night with a controller posts 450c to `wages`/`cash`, and `custom_work` is untouched.
- Negative: a farm with no assets posts nothing.
