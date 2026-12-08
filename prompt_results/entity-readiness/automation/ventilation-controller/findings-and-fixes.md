# Findings and fixes - ventilation controller

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| VN-F01 | Medium | Ventilation adds a flat +0.5 health/night and ignores temperature, humidity and density |
| VN-F02 | Low | The controller is enabled by a `frost_heater` rule, a semantic mismatch |
| VN-F03 | Low | Prompt's "test-only callers" suspicion refuted (no fix) |
| NEW-01 | Low | Ventilation wears condition on nights where it changes nothing |
| NEW-02 | Low | Unbound-rule advisory notice has no structured enabling tool |

## VN-F01 - Thermal outcome not changed (Medium)

- Where: `src/farmbench/engine/automation-effects.ts#autoVentilation`.
- Fix: feed persisted airflow/density/temperature into the effect and lower the thermal load (`heatFactorForHerd` input) instead of only adding health.
- Positive regression: heatwave with controller -> lower thermal load than without.
- Negative regression: no controller -> unchanged factor.
- Re-verified: `autoVentilation` still only raises `healthPct` (`automation-effects.ts:327-357`, source-verified). The thermal lever the fix asks for already exists and is consumed: `herd.ventilationAirflowHours` -> `heatFactorForHerd`/`heatIntakeFactor` (`src/farmbench/engine/livestock-tick.ts:262-289`, `src/farmbench/engine/livestock-ration.ts:970-980`), and the only writer is the paid microclimate action (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1182-1260`).
- Improved fix: have the controller write the existing persisted `ventilationAirflowHours` seam (scaled by temperature and `densityRatio = head / HERD_HOUSING_CAPS[speciesId]`) instead of duplicating a heat lever inside `autoVentilation`; keep `+0.5` health as the cap. Do not charge the manual 4,000c microclimate fee when the controller sets it.
  - Positive regression: heatwave night (`tMaxC >= 32`) with a serviced, powered controller -> the herd's levered `heatFactorForHerd` factor is higher (less intake loss) than the same herd without the controller.
  - Negative regression: no controller -> `heat.factor` bit-identical to today; a range herd is untouched.
  - Other-consumer check: the manual microclimate path must still charge its fee, and the legacy numeric `heatIntakeFactor(tMaxC, humidity)` overload must stay bit-for-bit.

## VN-F02 - Rule label (Low)

- Where: `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.ventilation_controller.ruleKind`.
- Fix: neutral rule name or dedicated ventilation rule.
- Positive regression: enabling the rule runs ventilation.
- Negative regression: no asset -> advisory.
- Re-verified: `frost_heater` is the ventilation controller's rule kind (`automation-profiles.ts:102-112`) and the only asset bound to it; `runNightAutomations` never reads `rule.triggerPct`/`rule.amount` for non-irrigation kinds (`automation.ts:682-739`; irrigation reads them at `543` and `644`), so the "frost" in the name is purely a label (source-verified).
- Improved fix: if the kind is renamed or a `ventilation` kind is added, migrate persisted rules - `AUTOMATION_RULE_KINDS` is validated by `set_automation` (`src/farmbench/tools/registry/operations.ts:370`) and by state invariants (`src/farmbench/engine/state/invariants-advanced-systems.ts:180`), and saved runs persist `AutomationRuleState.kind`.
  - Positive regression: a saved run holding a legacy `frost_heater` rule still loads, and with a ventilation controller the rule runs ventilation.
  - Negative regression: no controller -> `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`.

## VN-F03 - Observation callers (Low, note)

- Where: `src/farmbench/tools/registry/operations.ts`, `src/farmbench/engine/observe-views.ts`.
- Fix: none.
- Re-verified: all three helpers are live - `automationServiceObservation`/`automationAssetConditionAlerts` in `get_automation_status` (`operations.ts:768-769`) and condition alerts in `buildObservation` (`observe-views.ts:3431`), `lowGeneratorReserveAlert` in `get_power_status` (`operations.ts:866`) and `observe-views.ts:3391` (source-verified). Confirmed, no fix.

## New findings (enhancement pass)

## NEW-01 - Ventilation wears condition on nights where it changes nothing (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoVentilation` (327-357); `src/farmbench/engine/automation.ts#executeAutomationAsset` (185-219), `NO_OP_EFFECT_CODES` (115-123).
- Why: whenever any non-range herd exists, `autoVentilation` rebuilds the livestock array with new herd objects, so `effect.state !== state` is always true, and `AUTOMATION_VENTILATION_DONE` is not a no-op code. `didWork` is therefore true even when every targeted herd is already at health 100, and `useAutomationAsset` removes one condition point for a night with zero effect - contrary to the function's own contract ("charging wear only when it did real work").
- Fix: return the original herd objects when `healthPct` is already 100 (or treat `AUTOMATION_VENTILATION_DONE` as a no-op when the state is unchanged), so a capped herd does not wear the asset.
- Positive regression: herd at 100 health, one Night with a serviced/powered controller -> condition unchanged.
- Negative regression: herd at 80 health -> health 80.5 and condition -1.

## NEW-02 - Unbound-rule advisory is a passive notice without a structured enabling tool (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/automation.ts#runNightAutomations` (688-702); `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:3252`), `mappedNoticeTool` (3396), `noticeEnablingTool` (3406-3424); notice projection in `src/farmbench/engine/observe-views.ts:3495-3513`.
- Why: the advisory notice names `buy_automation` only inside its message text; `AUTOMATION_RULE_ADVISORY` has no entry in the notice-to-tool map, and the observation projection reads only that map (`observe-views.ts:3496`), so the notice is filed under passive notices. `POWER_UNAVAILABLE` (the sibling failure) maps to `get_power_status` (`observe-alerts.ts:3311`), and the advisory execution record omits `enablingTool` even though `AutomationExecution` admits one (currently typed only as `'activate_work_order'`, `automation.ts:72-80`). Stage 8's claim that advisory/power notices carry the enabling tool is wrong for the advisory.
- Fix: add `AUTOMATION_RULE_ADVISORY: 'buy_automation'` to `NOTICE_TOOL_BY_CODE`; widen `AutomationExecution.enablingTool` to `'activate_work_order' | 'buy_automation'` and set it on the advisory execution record.
- Positive regression: an enabled rule with no matching asset -> the observation notice carries `enablingTool: buy_automation`.
- Negative regression: `POWER_UNAVAILABLE` still maps to `get_power_status`, and a rule that executes still records `asset_executed:*`.

## Enhancement pass summary

| ID | Disposition | Fix assessment |
|---|---|---|
| VN-F01 | Confirmed (Medium) | Needs improvement - improved to drive the existing `ventilationAirflowHours`/`heatFactorForHerd` seam |
| VN-F02 | Confirmed (Low) | Needs improvement - migration note added for persisted rule kinds |
| VN-F03 | Confirmed (Low note) | No fix (helpers have live callers) |
| NEW-01 | New - Low, source-verified (condition wear without effect) | Fix proposed (skip wear when the herd is capped) |
| NEW-02 | New - Low, source-verified (advisory notice without structured enabling tool) | Fix proposed (map the code; widen the execution type) |
