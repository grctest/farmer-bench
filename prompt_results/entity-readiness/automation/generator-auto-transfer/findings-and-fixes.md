# Findings and fixes — Generator auto-transfer (`generator_auto_transfer`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/friction), Low (localized schema/document/helper drift). Every finding below is **source-verified**; no runtime probe was run.

## 1. A-F1 [Low] — get_power_status exported schema omits generatedKwh

**A-F1 — [Low] get_power_status exported schema omits generatedKwh**

**Evidence (source-verified).** `operations.ts#get_power_status` reads `generatedKwh` (line 1004); the generated closed schema comes from `TOOL_ARG_KEYS_BY_NAME["get_power_status"]` = `["action"]` plus `COMMON_TOOL_ARG_KEYS`, neither of which contains `generatedKwh` (it is only in `ALL_TOOL_ARG_KEYS`, line 662). A schema-following provider cannot pass the surplus-preview argument although dispatch validation accepts it.

**Exact fix.** Add `generatedKwh` to the `get_power_status` row of `input-schema-fallbacks.json` (or call `schemaWithExtraArgs("get_power_status","operations",{generatedKwh:{type:"number",minimum:0}})` in `operations.ts`).

**Regression — positive.** A provider calls `get_power_status` with `{generatedKwh:100}` and receives a `standaloneSurplus` quote backed by `standalonePowerSurplusKwh`.

**Regression — negative.** An unknown key such as `generatedKwhbogus` is rejected at the closed-schema boundary with VALIDATION_ERROR.

## 2. A-F2 [Medium] — Worn-out alert names the wrong enabling tool

**A-F2 — [Medium] Worn-out alert names the wrong enabling tool**

**Evidence (source-verified).** `automation-assets.ts#automationAssetConditionAlerts` (lines 574-583) emits `AUTOMATION_ASSET_WORN_OUT` with `enablingTool: "buy_automation"` and "buy_automation replaces it". But `serviceAutomationAsset` (lines 444-485) has no condition floor: it restores a 0% asset to 100 for the annual fee. The alert steers the agent to a purchase that is refused by the `ALREADY_INSTALLED` duplicate guard.

**Exact fix.** In `automation-assets.ts#automationAssetConditionAlerts`, set the worn-out branch `enablingTool` to `service_automation` (or return both tools), and reword the message to say servicing restores a worn asset.

**Regression — positive.** A 0%-condition asset produces an alert naming `service_automation`, and calling that tool restores condition to 100.

**Regression — negative.** Calling `buy_automation` for the same kind while the asset is installed returns `PRECONDITION_FAILED` / reason `ALREADY_INSTALLED` with no cash post.

## 3. A-F3 [Low] — No resale/liquidation tool for automation capital

**A-F3 — [Low] No resale/liquidation tool for automation capital**

**Evidence (source-verified).** `scoring.ts#automationCapitalCents` (line 220) marks capital to condition into a dedicated `automation` NAV bucket, but no `sell_automation` action is registered anywhere in `src/farmbench/tools`. Capital is recoverable in NAV only, never as cash.

**Exact fix.** Add an engine-quoted `sell_automation` handler that debits cash and credits `equipment` at the condition-scaled residual and removes the asset record, or document automation as a sunk capital bucket in `lat.md/scheduler.md#Capital automation`.

**Regression — positive.** A serviced asset sold at 100% returns profile capital less an engine-derived commission and disappears from NAV.

**Regression — negative.** Selling a 0% asset returns the condition-scaled residual (0), or is refused with a specific code and posts nothing.

## 4. G-F1 [Medium] — Transfer-switch condition never decays, so the service obligation is inert

**G-F1 — [Medium] Transfer-switch condition never decays, so the service obligation is inert**

**Evidence (source-verified).** `executeAutomationAsset` in `automation.ts` (lines 134-140) calls `useAutomationAsset` only when `didWork` is true. The generator effect returns the state unchanged and its only note is `AUTOMATION_GENERATOR_READY`, which is listed in `NO_OP_EFFECT_CODES` (line 59). Therefore `didWork` is always false, `useAutomationAsset` is never called for a generator switch, condition stays at 100 forever, and no `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` alert can ever fire for it.

**Exact fix.** Treat a carried outage night as real work for the switch: have `executeAutomationAsset` account for generator-backed nights (for example via a didWork predicate passed from `applyAutomationEffect`, or by removing the generator note from NO_OP_EFFECT_CODES), so condition decays and service becomes an upkeep obligation.

**Regression — positive.** After ten carried outage nights, switch condition falls by ten points and a service-due alert names `service_automation`.

**Regression — negative.** With no outage carried, the switch stays at 100 and no condition charge or service alert appears.

## Resolved / now-fixed (not counted as current findings)

- Automation asset helpers are **not test-only any more**: `automation-assets.ts#automationServiceObservation` / `#automationAssetConditionAlerts` are called live by `operations.ts#get_automation_status` (lines 954-955) and by `observe-views.ts` (line 2954); `power-system.ts#lowGeneratorReserveAlert` is called live by `operations.ts#get_power_status` (line 1034) and `observe-views.ts` (line 2915). The stale "test-only caller" claim is resolved. [source-verified]
- Provider-facing exported schemas are **no longer empty closed objects**: `registry.ts` (lines 590-630) injects a generated closed `inputSchema` at registry construction, and `input-schema-fallbacks.json` now carries the automation handler keys (`buy_automation`: assetKind/kind/linkedId; `set_automation`: ruleType/rule_type/triggerPct/amount/kind; `release_beneficials`: beneficialId/beneficial_id/fieldId/field_id). The stale "schema hides every argument" claim is resolved. [source-verified]
- `lat.md/scheduler.md#Capital automation` now states the rule layer is authoritative (an unbound asset records `no_enabled_rule`) and that saved labour changes schedulable capacity, not cash. The stale "continuous without a rule" and "saved labour never used" doc claims are resolved. [source-verified]
- Year-boundary maintenance is now posted once per asset by `automation-assets.ts#chargeAutomationAnnualMaintenance`, called from `automation.ts#runNightAutomations` (line 390); and the still-required hands are charged nightly by `#chargeAutomationLabourNight` (line 391). Earlier "no upkeep cost" claims are resolved. [source-verified]
- CHANGELOG.md (committed artifact, Unreleased) records the readiness remediation waves that wired dead helpers, posted NAV buckets and refreshed provider schemas. Treated as dated, not as proof of today's behaviour. [committed-artifact]
