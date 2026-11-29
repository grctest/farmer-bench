# Findings and fixes — Generator auto-transfer (`generator_auto_transfer`)

Re-derived from current `src/`. All findings **source-verified**; no runtime probe.

## Current findings (still reproducing)

### G-F1 [Medium] — Transfer-switch condition never decays; service obligation inert

**Evidence (source-verified).** `executeAutomationAsset` (`automation.ts` 134–140) calls `useAutomationAsset` only when `didWork` is true. The generator effect returns state unchanged with its sole note `AUTOMATION_GENERATOR_READY` (`automation-effects.ts:539–549`), which is in `NO_OP_EFFECT_CODES` (`automation.ts:59`). Therefore `didWork` is always false, `useAutomationAsset` never wears the switch, `conditionPct` stays 100 forever, and `generatorUsable` (`power-system.ts:135–140`) always sees a serviced switch. No `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` alert can fire despite the 160,000¢ service price and 10% due threshold.

**Exact fix.** Treat a carried outage night as real work for the switch — e.g. pass a `didWork` predicate from `applyAutomationEffect`, or remove `AUTOMATION_GENERATOR_READY` from `NO_OP_EFFECT_CODES` when an outage is active — so `useAutomationAsset` decays condition and service alerts fire.

**Regression — positive.** After ten carried outage nights, switch condition falls by ten points and a service-due alert names `service_automation`. **Negative:** with no outage carried, the switch stays at 100 and no condition charge or service alert appears.

### A-F1 [Low] — `get_power_status` exported closed schema omits `generatedKwh`

**Evidence (source-verified).** `operations.ts:1009` reads `generatedKwh`; generated closed `inputSchema` (`registry.ts#fallbackInputSchema` 256–269, built 588–632) uses `input-schema-fallbacks.json#tools["get_power_status"]=["action"]` with `additionalProperties:false`.

**Exact fix.** Add `generatedKwh` to that JSON row or declare via `schemaWithExtraArgs`.

**Regression — positive.** Provider calls with `{generatedKwh:100}` and receives `standaloneSurplus`. **Negative:** unknown key → VALIDATION_ERROR.

### A-F3 [Low] — No cash-resale path for automation capital

**Evidence (source-verified).** `scoring.ts#automationCapitalCents` (220–229) marks capital into one `automation` NAV bucket (588, 672); no `sell_automation` action exists in `src/farmbench/tools`.

**Exact fix.** Add an engine-quoted `sell_automation` handler, or document automation as sunk NAV-only capital in `lat.md/scheduler.md#Capital automation`.

**Regression — positive.** Selling a serviced asset returns condition-scaled residual and removes it from NAV. **Negative:** selling a worn asset returns 0 or a specific no-post refusal.

## Resolved / now-fixed (verified; not counted)

- **Worn-out alert enabling tool (was A-F2 [Medium]).** `automationAssetConditionAlerts` (566–593) now emits both alert kinds with `enablingTool:'service_automation'` (579, 588). Old `buy_automation` wording does not reproduce. [source-verified]
- **"Test-only caller" claim refuted.** Live callers for `automationServiceObservation`/`automationAssetConditionAlerts` (`operations.ts:959–960`, `observe-views.ts:2695`) and `lowGeneratorReserveAlert` (`operations.ts:1039`, `observe-views.ts:2656`). [source-verified]
- **"Empty provider schema" resolved.** `registry.ts` (588–632) injects a generated closed schema; A-F1 is one missing argument, not an empty schema. [source-verified]
- **Rule-layer / labour docs.** `lat.md/scheduler.md#Capital automation` now states unbound assets record `no_enabled_rule` and still-required hands are published; stale claims resolved. [source-verified]
- **Upkeep posting.** `chargeAutomationAnnualMaintenance` + `chargeAutomationLabourNight` called at `automation.ts:390–391`; "no upkeep cost" resolved. [source-verified]
- **Remediation history.** `CHANGELOG.md` (Unreleased) records the readiness waves; dated evidence only. [committed-artifact]
