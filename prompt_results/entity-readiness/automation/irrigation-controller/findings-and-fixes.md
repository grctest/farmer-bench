# Findings and fixes — Irrigation controller (`irrigation_controller`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/friction), Low (localized schema/document/helper drift). All findings below are **source-verified**; no runtime probe was executed.

## 1. [Critical] F-IRR-01 — `irrigation_controller` tuning effect is unreachable in the Night loop

**Evidence (source-verified):** `automation-effects.ts#autoIrrigationTuning` is only reached from `automation.ts#executeAutomationAsset`. The `irrigation_timer` branch in `runNightAutomations` (line 395) handles the rule without calling `assetForRule`, and `automation-assets.ts#boundAssetIdsForRules` explicitly `continue`s on `irrigation_timer` (line 323). No rule can add the controller id to `boundAssetIds`, so the second asset loop reports `no_enabled_rule` and `pivotUniformityPct` is never raised.

**Exact fix:** In `boundAssetIdsForRules`, stop skipping `irrigation_timer` and bind a serviced `irrigation_controller` by `assetId`/linked field, or call `applyAutomationEffect(state,'irrigation_controller',clock,fieldId)` from the irrigation branch after the work order is proposed.

**Regression scenarios:** Positive: buy a controller on a pivot field below 100 uniformity, bind `irrigation_timer`, run Night, observe +2 `pivotUniformityPct` and `AUTOMATION_IRRIGATION_TUNED`. Negative: no controller or no pivot yields `AUTOMATION_NO_PIVOT`/`no_enabled_rule` and no uniformity change.

## 2. [High] F-01 — Exposed — exported schema hides every automation tool argument

**Evidence (source-verified):** All six `operations` entries in `src/farmbench/tools/registry/operations.ts#operationsToolEntries` omit `inputSchema`; `registry.ts#toolViewFor` and `#exportToolSchemas` therefore publish an empty closed object. Handlers read `assetKind`/`kind`, `linkedId`, `assetId`, `ruleType`/`rule_type`/`kind`, `triggerPct`, `amount`, `days`.

**Exact fix:** Add closed `inputSchema` objects with `properties`/`required` for every key each handler reads in `operations.ts`, keeping aliases accepted via `stringArgAny`.

**Regression scenarios:** Positive: a provider calls `buy_automation` with `{assetKind:'<kind>'}` and gets OK. Negative: an unknown key is rejected at `validateToolArgs` instead of reaching the handler.

## 3. [Medium] F-02 — Documentation drift — rule-less assets are not continuous

**Evidence (source-verified):** `lat.md/scheduler.md#Capital automation` says a serviced, powered asset 'acts every Night without any rule (continuous automation)', but `automation-assets.ts#boundAssetIdsForRules` plus `automation.ts#runNightAutomations` line 590 return `no_enabled_rule` for unbound assets.

**Exact fix:** Update the `Capital automation` paragraph to state the rule layer is authoritative: an enabled rule must bind the asset (`assetId` or legacy kind/scope) before Night execution.

**Regression scenarios:** Positive: buy asset, bind an enabled rule, observe `asset_executed:<kind>`. Negative: buy asset with no rule, observe `no_enabled_rule` and unchanged effect state.

## 4. [Medium] F-03 — Economic claim — saved labour never becomes cash

**Evidence (source-verified):** `automation.ts#chargeAutomationLabourNight` books only `hoursStillRequiredPerDay * DIRECT_LABOUR_CENTS_PER_HOUR`; `automationLabourHoursForState().netHoursSavedPerDay` feeds `scheduler/capacity.ts#overheadReserveHoursForState` only, never cash or NAV.

**Exact fix:** Either post the published net saving at the direct-labour rate in `chargeAutomationLabourNight`, or document explicitly that the benefit is capacity headroom, not revenue.

**Regression scenarios:** Positive: after a Night with a serviced asset, cash reflects the booked still-required cost and the capacity reserve drops by net hours. Negative: with zero assets, no labour posting occurs.

## 5. [Low] F-04 — No resale/liquidation tool for automation capital

**Evidence (source-verified):** `scoring.ts#automationCapitalCents` marks capital to condition, but the registry exposes no `sell_automation` action; capital is only recoverable through NAV, not cash.

**Exact fix:** Add an engine-quoted `sell_automation` handler that debits cash and credits `equipment` at the condition-scaled residual, or document automation as a sunk capital bucket.

**Regression scenarios:** Positive: selling a 100% asset returns profile capital less an engine-derived commission. Negative: selling a worn-out asset returns the condition-scaled residual or is refused.

## Refuted suspicions (no defect)

- `automation-assets.ts#automationServiceObservation` / `#automationAssetConditionAlerts` are called live from `operations.ts#get_automation_status` (lines 954-955); they are not test-only.
- `power-system.ts#lowGeneratorReserveAlert` is called live from `operations.ts#get_power_status` (line 1034).
- No caller-supplied capital/maintenance/kW value reaches the profile; all figures are profile-derived.
