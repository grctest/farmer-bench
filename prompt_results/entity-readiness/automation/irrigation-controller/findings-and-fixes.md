# Findings and fixes — Irrigation controller (`irrigation_controller`)

Re-derived from current `src/`. Severity rubric per prompt. All findings **source-verified**; no runtime probe.

## Current findings (still reproducing)

### I-F1 [Critical] — `autoIrrigationTuning` (+2 uniformity/night) is unreachable at Night

**Evidence (source-verified).** `AUTOMATION_ASSET_PROFILES.irrigation_controller.ruleKind = 'irrigation_timer'` (`automation-profiles.ts:123`). In `automation.ts#runNightAutomations`, the `irrigation_timer` branch (397–521) creates an `irrigate_run` work order and `continue`s at 521 before `assetForRule` (525). The asset loop (588–626) executes only assets in `boundAssetIdsForRules(next)`, and `automation-assets.ts#boundAssetIdsForRules` explicitly skips `irrigation_timer` rules (line 323). Grep shows `applyAutomationEffect`'s only caller is `executeAutomationAsset`, so `autoIrrigationTuning` (`automation-effects.ts#...` 325–373, `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` at 322) has no live path. The advertised +2/night never persists.

**Exact fix.** In `boundAssetIdsForRules`, stop skipping `irrigation_timer` rules so an enabled timer with a valid `assetId` (or legacy scope match) binds the controller; make the timer branch execute the bound controller's tuning effect (e.g. call `executeAutomationAsset` for that asset without suppressing the work order).

**Regression — positive.** Buy a pivot controller, bind an enabled timer to its `assetId`, run a Night, observe `pivotUniformityPct` rise by 2 (capped 100) with `AUTOMATION_IRRIGATION_TUNED`, plus the proposed `irrigate_run` order.

**Regression — negative.** No enabled rule or a dryland/no-pivot field → `no_enabled_rule` / `AUTOMATION_NO_PIVOT`, `pivotUniformityPct` unchanged.

### I-F2 [Medium] — `set_automation` accepts an `irrigation_timer` `assetId` the Night loop ignores

**Evidence (source-verified).** `operations.ts#set_automation` (436–465) validates `assetId` against `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind` and stores it (471). `runNightAutomations` never reads `rule.assetId` in the timer branch, and `boundAssetIdsForRules` skips the kind (323). The binding is inert and materially misleads the agent into believing the controller is connected.

**Exact fix.** With I-F1, make the timer branch consume `rule.assetId`; otherwise reject `assetId` on `irrigation_timer` rules in `set_automation` with a specific `VALIDATION_ERROR`.

**Regression — positive.** After the fix, a timer rule with a valid controller `assetId` produces both the work order and the tuning effect.

**Regression — negative.** A mismatched/unknown `assetId` is refused before any rule is persisted.

### A-F1 [Low] — `get_power_status` exported closed schema omits `generatedKwh`

**Evidence (source-verified).** Handler reads `generatedKwh` (`operations.ts:1009`); generated closed `inputSchema` comes from `registry.ts#fallbackInputSchema` (256–269, built at 588–632) using `input-schema-fallbacks.json#tools["get_power_status"] = ["action"]`, `additionalProperties:false`. A schema-following provider cannot pass the surplus-preview argument.

**Exact fix.** Add `generatedKwh` to that JSON row or declare it via `schemaWithExtraArgs`.

**Regression — positive.** Provider calls with `{generatedKwh:100}` and receives `standaloneSurplus`. **Negative:** unknown key `generatedKwhBogus` → VALIDATION_ERROR.

### A-F3 [Low] — No cash-resale path for automation capital

**Evidence (source-verified).** `scoring.ts#automationCapitalCents` (220–229) marks capital to condition into one `automation` NAV bucket (588, 672); no `sell_automation` action exists anywhere in `src/farmbench/tools`. Capital is NAV-only.

**Exact fix.** Add an engine-quoted `sell_automation` handler, or document automation as sunk NAV-only capital in `lat.md/scheduler.md#Capital automation`.

**Regression — positive.** Selling a serviced asset returns condition-scaled residual and removes it from NAV. **Negative:** selling a worn asset returns 0 or a specific no-post refusal.

## Resolved / now-fixed (verified; not counted)

- **Worn-out alert enabling tool (was A-F2 [Medium]).** `automationAssetConditionAlerts` (566–593) now emits both alert kinds with `enablingTool:'service_automation'` (579, 588). Old `buy_automation` wording does not reproduce. [source-verified]
- **"Test-only caller" claim refuted.** Live callers confirmed for `automationServiceObservation`/`automationAssetConditionAlerts` (`operations.ts:959–960`, `observe-views.ts:2695`) and `lowGeneratorReserveAlert` (`operations.ts:1039`, `observe-views.ts:2656`). [source-verified]
- **"Empty closed provider schema" resolved.** `registry.ts` (588–632) injects a generated closed schema with handler keys; A-F1 is a single missing argument, not an empty schema. [source-verified]
- **Rule-layer / labour docs.** `lat.md/scheduler.md#Capital automation` and `#Standing night automations` now state unbound assets record `no_enabled_rule` and saved labour is still-required hands; stale doc claims resolved. [source-verified]
- **Upkeep posting.** `chargeAutomationAnnualMaintenance` and `chargeAutomationLabourNight` are called at `automation.ts:390–391`; earlier "no upkeep cost" claims resolved. [source-verified]
- **Remediation history.** `CHANGELOG.md` (Unreleased) records the readiness waves; dated evidence only. [committed-artifact]
