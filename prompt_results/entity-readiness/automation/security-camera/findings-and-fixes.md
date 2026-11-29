# Findings and fixes — Security camera (`security_camera`)

Re-derived from current `src/`. All findings **source-verified**; no runtime probe.

## Current findings (still reproducing)

### C-F1 [Medium] — Camera condition never decays; deterrence permanent after purchase

**Evidence (source-verified).** `executeAutomationAsset` (`automation.ts` 134–140) wears an asset only when `didWork`. The camera effect returns state unchanged with sole note `AUTOMATION_SECURITY_MONITORED` (`automation-effects.ts:528–538`), which is in `NO_OP_EFFECT_CODES` (`automation.ts:58`), so `didWork` is false every night. `useAutomationAsset` is never called; `conditionPct` stays 100. `installedSecurityCameras` (`automation-assets.ts:277–284`) checks `conditionPct > 0`, which therefore always passes while powered, so `theftDeterrenceFactor` (`farm-security.ts:463–467`) keeps applying `CAMERA_LOSS_SHARE = 0.25` indefinitely. The 30,000¢ service price and 10% due threshold are inert.

**Exact fix.** Count a monitored/powered night as real work for a camera (remove `AUTOMATION_SECURITY_MONITORED` from `NO_OP_EFFECT_CODES`, or pass a `didWork` flag from the effect) so `useAutomationAsset` decays condition and service alerts fire.

**Regression — positive.** After enough monitored nights, condition reaches the due threshold and an alert offers `service_automation`. **Negative:** an unpowered camera is not counted by `installedSecurityCameras` and does not reduce theft loss even at 100% condition.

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
