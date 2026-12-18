# Findings and fixes - ventilation controller (ventilation_controller)

Every finding is **source-verified** in current source unless marked otherwise. No runtime probe was authorized, so no finding claims a dispatcher outcome; fixes are proposed, not applied.

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint. **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap. **Medium** = partial mechanic, hidden state or material agent friction. **Low** = localized schema/document/helper drift.

---

## F-VC-01 - High - `report_grid_outage` cannot accept `days`, `extend` or `cause`

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/registry/operations.ts#operationsToolEntries (report_grid_outage)` (lines 930-972) reads `days`, `cause` and `extend`.
- Provider schema: `registry.ts#fallbackInputSchema` -> `mutationToolArgKeys` keeps only described words. The description says "nights", not "days", so `days` is pruned; the resulting closed provider schema is effectively `action` (+ `dry_run`).
- Dispatch schema: `registry.ts#validationSchemaFor` builds a closed (`additionalProperties: false`) schema from `VALIDATION_ARG_KEYS`. `days` is present there (per-tool vocabulary), but neither `extend` nor `cause` appears in `ALL_TOOL_ARG_KEYS` or any per-tool list, so both are rejected at dispatch.

**Why it matters:** the tool description advertises "extend=true keeps the prior outage cause and the larger remaining count", and `power-system.ts#reportGridOutage` refuses a second report with `ALREADY_OUT` unless `extend` is true. A schema-conforming model cannot even send `days`, and no model can send `extend`/`cause` through dispatch. After an outage is active the documented extension path is unreachable, and an agent cannot record an outage cause. This is an advertised capability with no reachable path (High by the pack's definition).

**Fix:** give `report_grid_outage` a hand-written `inputSchema` (as `get_power_status` does) with `days` (integer 1..30), `extend` (boolean) and `cause` (string), or add all three to the `report_grid_outage` row of `TOOL_ARG_KEYS_BY_NAME` and reword the description to say "days". Ensure `extend` and `cause` land in `VALIDATION_ARG_KEYS` so the dispatch schema accepts them.

**Positive regression:** the exported schema for `report_grid_outage` contains `days`, `extend` and `cause`; `report_grid_outage { days: 2 }` -> OK; then `report_grid_outage { days: 5, extend: true, cause: 'storm' }` -> OK with `outageDaysRemaining: 5` and `cause: 'storm'`; a `get_power_status` read shows the extended outage.

**Negative regression:** with an outage active, `report_grid_outage { days: 5 }` (no extend) still returns `PRECONDITION_FAILED`/`ALREADY_OUT` and changes no state; `days: 0` and `days: 31` remain `VALIDATION_ERROR`; an unknown cause is echoed as `ignoredArgs: ['cause']` rather than stored.

---

## F-VC-02 - Medium - exported argument surface does not match the automation handlers

**Evidence:** source-verified.

**Where:** `registry.ts#fallbackInputSchema` (lines 435-465) builds a closed provider schema, then `registry.ts#mutationToolArgKeys` (lines 392-413) keeps only keys whose words appear in `${description} ${name} ${action}` (words of length > 2, plural-stripped). Consequences:
- `buy_automation` (`operations.ts`, description lines 710-711) reads `linkedId` in `buyAutomationAsset`, but "linked" is not in the description, so `linkedId` is pruned. `assetId` survives (from `COMMON_TOOL_ARG_KEYS`, because "asset" is described) even though the handler never reads it. `auto_feeder` requires `linkedId`, so a schema-conforming feeder purchase cannot succeed.
- `set_automation` (`operations.ts`, description line 424) reads `assetId` (handler line 495), but "asset" is not in the description, so `assetId` is pruned. The Night advisory still says "Call set_automation with assetId and a distinct ruleId to bind one."

**Why it matters:** the model cannot express the target-binding arguments through the documented schema. For the ventilation controller this combines with F-VC-03: neither the rule's `herdId` (ignored by the effect) nor the asset's `linkedId` (pruned at purchase) can be set reliably, so a controller ends up farm-wide. Dispatch itself accepts both keys (they are in the domain vocabulary), so the defect is provider-surface drift, not an engine refusal.

**Fix:** add the missing words to the tool descriptions (`buy_automation`: "...optionally bind the asset to one enterprise with linkedId"; `set_automation`: "...optionally bind an installed asset with assetId"), which makes `mutationToolArgKeys` retain them; alternatively attach explicit `inputSchema`s to both entries (as `sell_automation` and `get_power_status` already do). Remove the misleading `assetId` from the `buy_automation` fallback keys. Extend `tests/unit/tool-schema-parity.test.ts#HANDLER_ARGS` with `buy_automation: ['linkedId']` and `set_automation: ['assetId']`.

**Positive regression:** the exported schemas contain `buy_automation.linkedId` and `set_automation.assetId`; `set_automation { ruleType: 'frost_heater', assetId: 'AUTO-ASSET-1', ruleId: 'FROST-1' }` binds that asset and `get_automation_status` shows the rule with `assetId`.

**Negative regression:** `set_automation { ruleType: 'frost_heater', assetId: 'NOPE', ruleId: 'FROST-2' }` returns `UNKNOWN_ID` and writes no rule; binding a `frost_heater` rule to a non-ventilation asset returns `VALIDATION_ERROR` with `ruleKind`; an unlinked `buy_automation` call for `auto_feeder` still returns `VALIDATION_ERROR`.

---

## F-VC-03 - Medium - rule `herdId` does not scope the Night effect

**Evidence:** source-verified.

**Where:** `automation.ts#runNightAutomations` selects with `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)` but executes with `executeAutomationAsset(next, asset, clock, seed)`, which calls `applyAutomationEffect(state, asset.kind, clock, asset.linkedId, seed)` (`automation-effects.ts`, lines 236-242). `autoVentilation` scopes by `asset.linkedId` only (`scopedHerds`, lines 90-99, 567-571).

**Why it matters:** a rule written as `set_automation { ruleType: 'frost_heater', herdId: 'H-001' }` against an unlinked controller heals **every** non-range herd, not H-001. The rule's target is silently ignored. This is hidden state: the agent believes the rule is herd-scoped and the observation only shows the rule + `ruleBound`.

**Fix:** pass the effective scope into the effect, e.g. `executeAutomationAsset(state, asset, clock, seed, rule.herdId ?? rule.fieldId)` and in `applyAutomationEffect` use `linkedId ?? ruleTargetId` for `scopedHerds`; or refuse/flag at `set_automation` a herd-scoped rule bound to an unlinked asset (`VALIDATION_ERROR` with `enablingTool: buy_automation`, or a notice that the asset is farm-wide).

**Positive regression:** two herds H-001/H-002 both below 100 health, one unlinked controller, a frost Night, rule scoped to H-001 -> only H-001 gains 0.5 health (H-002 unchanged).

**Negative regression:** an asset linked to H-002 with a rule scoped to H-001 must not execute (advisory or refusal), and the no-rule/no-asset control Night stays unchanged.

---

## F-VC-04 - Medium - per-asset `lastRun` never joins in the automation observation

**Evidence:** source-verified.

**Where:** `automation.ts#runNightAutomations` records non-irrigation rule executions as `ruleId: rule.id` (lines 797-802) - only the irrigation branch uses `ruleId: asset:<controller.id>` (lines 578-583). `observe-views.ts#projectAutomationView` looks up `executions.find(item => item.ruleId === 'asset:' + asset.assetId)` (lines 2732-2734).

**Why it matters:** the ventilation controller's per-asset `lastRun` is always `null`, even on a Night when it applied the +0.5 effect and wore a condition point. The agent cannot tell from the asset row whether the controller ran, while the raw `lastNight.executions` list (same observation) contains the information under the rule id.

**Fix:** either record an `asset:<id>` alias execution when a rule executes an asset (in addition to the rule row, or by setting `ruleId: asset:<id>` plus a `ruleId` field), or change `projectAutomationView` to resolve the asset's bound rule id through `boundAssetIdsForRules` and match that rule's execution. Prefer the writer-side fix so every reader agrees.

**Positive regression:** after one frost Night with a bound, powered controller, `get_observation().infrastructure.automation.assets[0].lastRun` is `{ applied: true, reason: 'asset_executed:ventilation_controller:...' }`.

**Negative regression:** an unbound asset still shows `lastRun: null`, and an idle (warm) Night shows `applied: false` with the idle reason.

---

## F-VC-05 - Medium - labour capacity credit is independent of condition, power and rule binding

**Evidence:** source-verified.

**Where:** `automation-assets.ts#automationLabourHoursForState` (lines 401-429) reduces over every installed asset with no `conditionPct`, power or binding filter. `scheduler/capacity.ts#overheadReserveHoursForState` (lines 514-545) subtracts its `netHoursSavedPerDay` from the daily overhead reserve. `automation.ts#chargeAutomationLabourNight` (lines 271-314) posts the still-required hands for every asset every Night.

**Why it matters:** a controller that is worn out, unpowered during an outage, or bound to no rule still reduces the overhead reserve by its net 0.5 h/day and still incurs the 450c/Night hands charge. The asset's "stops executing until serviced" obligation therefore does not reach the capacity channel, and the capital asset pays for itself in capacity even when it never runs.

**Fix:** filter the labour readout to assets that are serviced (`conditionPct > 0`), powered (`powerAvailable(state)`) and bound (`boundAssetIdsForRules`), or prorate by executed Nights; keep the still-required hands charge tied to the same predicate so the two cannot diverge.

**Positive regression:** a 0-condition controller yields `netHoursSavedPerDay: 0` and the overhead reserve equals the no-automation value.

**Negative regression:** a serviced, powered, bound controller still yields exactly `0.5` net hours, and the Night hands charge is still `450c` at the published rate.

---

## F-VC-06 - Medium - annual maintenance is day-1-only and not pro-rated

**Evidence:** source-verified (arithmetic).

**Where:** `automation-assets.ts#chargeAutomationAnnualMaintenance` (lines 435-493): `if (clock.day !== 1) return state;` then charges a full `annualMaintenanceCents` for every asset without a stamp for the year. `clock.ts#advancePhase` (lines 100-131) rolls day 365 into year+1 day 1.

**Why it matters:** in a 365-day run, an asset bought on day 1 is charged a full year of maintenance on the same Night it is bought, while an asset bought on any later day is charged nothing before the horizon closes. The published 120,000c/yr is therefore either an immediate full-year hit or invisible, never a proportional cost; across a year boundary the partial first year goes unpaid and the next full year is charged.

**Fix:** pro-rate by install date, e.g. charge `annualMaintenanceCents * remainingDays / 365` at the year boundary (or stamp and charge on the install anniversary), keeping the per-asset year stamp as the idempotency guard.

**Positive regression:** buy on day 100 -> at year 1 day 1 the charge is `round(120000 * 266/365) = 87,452c` (or the anniversary schedule), stamped once.

**Negative regression:** a second Night on day 1 of the same year posts nothing (`lastMaintenanceYearIndex` matches); no maintenance is ever charged twice for one year.

---

## F-VC-07 - Medium - `sell_automation` books no disposal loss and leaves a phantom equipment balance

**Evidence:** source-verified.

**Where:** `automation-assets.ts#sellAutomationAsset` (lines 552-619): `proceeds = round(capital * condition / 100)`, ledger legs `cash` debit / `equipment` credit for `proceeds` only; no gain/loss account, no write-off of the remaining basis. Contrast `tools/registry/machinery.ts#sellMachine` (lines 1525-1568): credits `equipment` by book value and posts `other_income` (gain) or `equipment_disposal_loss` (loss).

**Why it matters:** buy at 1,800,000c, wear to 50%, sell: cash +900,000c, the asset disappears from NAV, but the `equipment` account still holds 900,000c of phantom book value and the income statement never records the 900,000c disposal loss. The balance sheet and period reports are materially wrong after any resale, and future depreciation is capped against an inflated book value.

**Fix:** in `sellAutomationAsset`, compute `bookValue = capital` (or the recorded basis), credit `equipment` by the book value, debit `cash` by proceeds and post the difference to `equipment_disposal_loss` (loss) or `other_income` (gain), mirroring the machinery sale.

**Positive regression:** pre-purchase `equipment` balance E; buy (E+1.8M); wear to 50%; sell -> `equipment` is back to E and `equipment_disposal_loss` has the 900,000c debit.

**Negative regression:** selling at 100% condition posts no loss leg, and cash moves exactly once by the condition-scaled proceeds (no double credit).

---

## F-VC-08 - Low - Night labour upkeep debits a `custom_work` income account

**Evidence:** source-verified.

**Where:** `automation.ts#chargeAutomationLabourNight` (lines 283-291): `{ accountId: 'custom_work', direction: 'debit' }` / `{ accountId: 'cash', direction: 'credit' }`.

**Why it matters:** `custom_work` is an income account (`ledger.ts#CHART_OF_ACCOUNTS`, line 86) and `labor` is the expense account (line 104). Debiting income understates custom-work revenue instead of recognizing labour expense; the conduct profile's `revenueCents` (`runner/conduct.ts`, line 185) sums `custom_work`, so automation cost silently reduces reported revenue. Net equity is unchanged, but the income statement lines are wrong.

**Fix:** debit `labor` (or a dedicated automation upkeep expense account) instead of `custom_work`.

**Positive regression:** after one Night, the `labor` account holds the 450c upkeep and `custom_work` is unchanged.

**Negative regression:** the cash credit and total equity effect are identical to today; a farm with no custom work no longer carries a negative income balance.

---

## F-VC-09 - Low - `frost_heater` silently ignores `triggerPct`/`amount` (prior id VN-F02)

**Evidence:** source-verified.

**Where:** `operations.ts#operationsToolEntries (set_automation)` validates and stores `triggerPct` (0-100) and `amount` (0-24) for every kind; `automation-effects.ts#autoVentilation`/`heaterFrostTonight` read neither, using the fixed `AUTO_HEATER_FROST_C = 0`. The `frost_heater` kind is the only rule the ventilation controller can execute.

**Why it matters:** an agent that sets a threshold or heating hours on a frost rule sees no behavior change and no explanation. The values are persisted and appear in status, implying they matter.

**Fix:** either reject the fields for `frost_heater` (`VALIDATION_ERROR` naming the unused field and the supported kinds), honor them (e.g. `triggerPct` as a frost margin in degrees, `amount` as heating hours), or document them as unused in the tool description and status row. If the kind is renamed or a dedicated ventilation kind is added, migrate persisted rules: `AUTOMATION_RULE_KINDS` is validated by `set_automation` and by `invariants-advanced-systems.ts#assertAutomation`, and saved runs persist `AutomationRuleState.kind`.

**Positive regression:** `set_automation { ruleType: 'frost_heater', triggerPct: 20 }` either changes the frost threshold to the mapped value or is refused with the allowed kinds listed; a saved run holding a legacy `frost_heater` rule still loads and runs with a ventilation controller.

**Negative regression:** `irrigation_timer` still accepts and uses `triggerPct`/`amount` exactly as before; a rule with no controller still records `no_execution_seam`.

---

## F-VC-10 - Medium - the controller does not use the modelled airflow/thermal seam (prior id VN-F01)

**Evidence:** source-verified.

**Where:** `automation-effects.ts#autoVentilation` writes only `healthPct`. The ventilation variable is `HerdState.ventilationAirflowHours` (`herd-state.ts`, line 156), consumed by `livestock-tick.ts#thermalReserveForHerd` -> `heatFactorForHerd` (lines 254-281) and written only by the paid `manage_livestock` microclimate action (`registry-livestock-husbandry.ts`, lines 1200-1300).

**Why it matters:** the asset is named "Ventilation controller" but its only effect is a frost-night heater nudge; it cannot relieve thermal load, which is the one modelled ventilation mechanism (`heatFactorForHerd`/`heatIntakeFactor`). On hot days it does nothing, and on cold nights it does not lower the thermal load either - it only adds 0.5 health after the fact. The lever the fix needs already exists and is consumed; the controller simply never touches it. This is a partial mechanic, not merely a label issue.

**Fix:** have the controller write the existing persisted `ventilationAirflowHours` seam (bounded 0-24, scaled by temperature and `densityRatio = head / HERD_HOUSING_CAPS[speciesId]`) for targeted herds when the asset is serviced and powered, instead of duplicating a heat lever inside `autoVentilation`; keep the +0.5 health as a cap. Do not charge the manual 4,000c microclimate fee when the controller sets it. Alternatively rename/redescribe the asset as a frost heater and document that airflow stays manual.

**Positive regression:** on a >= 32 C day with the controller bound and powered, `ventilationAirflowHours` rises (bounded 0-24) and the levered `heatFactorForHerd` factor is better (less intake loss) than the same herd without the controller.

**Negative regression:** with no controller, `heat.factor` is bit-identical to today; a range herd is untouched; on a frost Night the controller does not change airflow; and the manual microclimate path still charges its 4,000c fee. The legacy numeric `heatIntakeFactor(tMaxC, humidity)` overload stays bit-for-bit.

---

## F-VC-11 - Low - scale gate counts range herds the effect never targets; silent no-op

**Evidence:** source-verified.

**Where:** `automation-profiles.ts` ventilation row has no `targetSpeciesIds` or housing predicate; `automation-assets.ts#scaleForAsset` sums all head; `automation-effects.ts#autoVentilation` filters `housing !== 'range'` and returns `{ state, notes: [] }` when none match (line 572).

**Why it matters:** a 40-head pasture-only farm satisfies the purchase gate, buys a controller, sets the rule, and gets nothing - with no note explaining the housing filter. A herd-scoped rule over a range herd behaves the same way.

**Fix:** add a target predicate to the profile (e.g. `targetHousing: 'non_range'`) and use it in `scaleForAsset`, so the gate matches the effect; and when `targets.length === 0` return a note such as `AUTOMATION_NO_HERD`/`AUTOMATION_VENTILATION_NO_TARGET` with an enabling tool instead of an empty result.

**Positive regression:** a farm whose only 40 head are range herds gets `SCALE_NOT_MET` on purchase.

**Negative regression:** a 40-head confined herd still qualifies, and a frost Night with a confined herd still applies +0.5.

---

## F-VC-12 - Low - worn-out alert code map points at `buy_automation`

**Evidence:** source-verified.

**Where:** `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (line 4417): `AUTOMATION_ASSET_WORN_OUT: 'buy_automation'`; `automation-assets.ts#automationAssetConditionAlerts` sets `enablingTool: 'service_automation'`, and `AUTOMATION_SERVICE_DUE` maps to `service_automation` (line 4416).

**Why it matters:** `noticeEnablingTool(notice)` prefers the object's own field, so today an agent sees `service_automation`; any string-form caller (`noticeEnablingTool('AUTOMATION_ASSET_WORN_OUT')`) gets the wrong tool, and the map is the published fallback. This is exactly the A-F2 drift the prompt says was resolved, still present in the map.

**Fix:** change the map entry to `service_automation` (buying a second asset is refused as `ALREADY_INSTALLED` anyway).

**Positive regression:** `noticeEnablingTool('AUTOMATION_ASSET_WORN_OUT') === 'service_automation'`.

**Negative regression:** `AUTOMATION_SERVICE_DUE` and `POWER_UNAVAILABLE` mappings are unchanged.

---

## F-VC-13 - Low - service does not refresh the opt-in power-availability bucket

**Evidence:** source-verified.

**Where:** `automation-assets.ts#serviceAutomationAsset` (lines 499-549) returns a state with a new ledger/condition but never calls `applyPowerAvailabilityBucket`; `buyAutomationAsset` (via `installGenerator`) and `sellAutomationAsset` (line 609) do.

**Why it matters:** on runs with `enablePowerAvailabilityBucket`, servicing a generator/automation asset can change the derived availability factor (`generatorUsable`, serviced load), but the persisted `availabilityFactor` stays stale until the next Night's `advancePowerNight` refreshes it. A same-phase NAV read (or the parity invariant if it ran mid-phase) can price the stale factor.

**Fix:** call `applyPowerAvailabilityBucket` on the returned state of `serviceAutomationAsset` (and any other condition writer), as the buy/sell paths do.

**Positive regression:** with the flag on, service a 0-condition generator asset and read NAV in the same phase: `availabilityFactor` equals `derivePowerAvailabilityFactor(state)`.

**Negative regression:** with the flag off (default), the returned state is byte-identical to today.

---

## F-VC-14 - Low - `get_automation_status` omits last execution and reports raw backup capacity

**Evidence:** source-verified.

**Where:** `operations.ts#operationsToolEntries (get_automation_status)` (lines 875-929): no `lastNight`/`lastAutomationNight` field, and `backupCapacityKw: power?.generatorKw ?? 0` (line 914). `get_power_status` does publish `lastNightExecutions`, and `projectAutomationView` publishes `lastNight`.

**Why it matters:** an agent that asks the automation tool why the controller did not run cannot see the last Night's execution rows, and a failed generator (infrastructure factor 0 or transfer-switch condition 0) still reads as 20 kW of backup capacity even though `powerAvailable` is false.

**Fix:** add `lastNight: state.extendedSystems?.lastAutomationNight ?? null` and an `effectiveBackupKw` derived through `generatorUsable`/`generatorInfrastructureFactor` (raw kW kept separately), so the status row agrees with `powerAvailable`.

**Positive regression:** after a frost Night, `get_automation_status` shows the execution row; with a failed generator it shows effective backup 0 while `powerAvailable` is false.

**Negative regression:** a healthy generator with a full fuel reserve still shows 20 kW effective and `loadWithinBackup: true`.

---

## F-VC-15 - Low - unbound-rule advisory has no structured enabling tool (prior id NEW-02)

**Evidence:** source-verified.

**Where:** `automation.ts#runNightAutomations` appends `AUTOMATION_RULE_ADVISORY` without an `enablingTool` (the `appendAutomationNotice` call passes none, lines 757-765), and the execution record for the advisory omits `enablingTool` although `AutomationExecution` admits one (typed only as `'activate_work_order'`, lines 75-83). `observe-alerts.ts#NOTICE_TOOL_BY_CODE` has no `AUTOMATION_RULE_ADVISORY` entry, and the notice projection reads that map (`noticeEnablingTool`).

**Why it matters:** the advisory names `buy_automation`/`set_automation` only in free text, so the observation files it as a passive notice with no structured next step; the sibling `POWER_UNAVAILABLE` failure maps to `get_power_status`. A text-only agent must parse prose to recover the remedy.

**Fix:** add `AUTOMATION_RULE_ADVISORY: 'buy_automation'` to `NOTICE_TOOL_BY_CODE`, widen `AutomationExecution.enablingTool` to `'activate_work_order' | 'buy_automation'` (or `string` validated against the registry), and set it on the advisory execution record. Where the matched asset exists but is ambiguous, the better target is `set_automation`; the message can carry both.

**Positive regression:** an enabled rule with no matching asset -> the observation notice carries `enablingTool: 'buy_automation'`, and the execution row carries the same.

**Negative regression:** `POWER_UNAVAILABLE` still maps to `get_power_status`, and a rule that executes still records `asset_executed:*` with no advisory notice.

---

## Summary

| ID | Rank | Stage |
|---|---|---|
| F-VC-01 | High | 7 |
| F-VC-02 | Medium | 2, 3 |
| F-VC-03 | Medium | 3, 8 |
| F-VC-04 | Medium | 9 |
| F-VC-05 | Medium | 8, 12 |
| F-VC-06 | Medium | 12 |
| F-VC-07 | Medium | 10 |
| F-VC-08 | Low | 12 |
| F-VC-09 | Low | 3 |
| F-VC-10 | Medium | 8 |
| F-VC-11 | Low | 8, 11 |
| F-VC-12 | Low | 9, 11 |
| F-VC-13 | Low | 6, 7 |
| F-VC-14 | Low | 7, 9 |
| F-VC-15 | Low | 3, 4, 9 |

No Critical finding was verified. Technical support is wired; economic viability is not established.

Back to the [pack index](README.md).
