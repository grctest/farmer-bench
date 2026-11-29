# Findings and fixes — Auto scraper (`auto_scraper`) — rerun3 2026-11-28

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/friction), Low (localized schema/document/helper drift). Every current finding is **source-verified**; no runtime probe was run.

## A-F1 — `get_power_status` exported schema omits `generatedKwh` (Low)

`operations.ts#get_power_status` reads and validates `generatedKwh` (`:1009-1019`) and uses it for `standalonePowerSurplusKwh` (`:1046-1049`), but the generated closed schema comes from `fallbackArgKeysFor('get_power_status')` = `TOOL_ARG_KEYS_BY_NAME['get_power_status']` (`['action']`) plus `COMMON_TOOL_ARG_KEYS`, neither of which contains `generatedKwh` (it is only in `ALL_TOOL_ARG_KEYS`, `input-schema-fallbacks.ts:682`). A schema-following provider cannot pass the surplus-preview argument although dispatch validation accepts it.
- **Exact fix:** add `generatedKwh` to the `get_power_status` row of `input-schema-fallbacks.json` (or merge it via the per-tool schema-extra mechanism).
- **Positive:** provider calls `get_power_status` with `{generatedKwh:100}` and receives a surplus quote backed by `standalonePowerSurplusKwh`.
- **Negative:** an unknown key such as `generatedKwhbogus` is rejected at the closed-schema boundary with `VALIDATION_ERROR`.

## A-F3 — No resale/liquidation tool for automation capital (Low)

`scoring.ts#automationCapitalCents` marks capital to condition into a dedicated automation NAV bucket, but no `sell_automation` action is registered anywhere in `src/farmbench/tools` (verified by grep). Capital is recoverable in NAV only, never as cash.
- **Exact fix:** add an engine-quoted `sell_automation` handler that debits cash and credits equipment at the condition-scaled residual and removes the asset record, or document automation as a sunk capital bucket in `lat.md/scheduler.md#Capital automation`.
- **Positive:** a serviced asset sold at 100% returns profile capital less an engine-derived commission and disappears from NAV.
- **Negative:** selling a 0% asset returns the condition-scaled residual (0), or is refused with a specific code and posts nothing.

## Resolved / now-fixed (not counted as current findings)

- **A-F2 (formerly Medium) — RESOLVED.** `automation-assets.ts#automationAssetConditionAlerts:574-583` now emits `AUTOMATION_ASSET_WORN_OUT` with `enablingTool:'service_automation'` and message "service_automation restores it for ${serviceCostCents} cents". The stale "buy_automation replaces it" guidance is gone, so the collision with the `ALREADY_INSTALLED` duplicate guard no longer applies. Prior claim: **historical/committed-artifact**. Current: **source-verified**, no runtime probe.
- Automation asset helpers are **not test-only**: `automationServiceObservation`/`automationAssetConditionAlerts` are called live by `operations.ts#get_automation_status` and `observe-views.ts`; `lowGeneratorReserveAlert` is called live by `get_power_status` and `observe-views.ts`. [source-verified]
- Provider-facing exported schemas are **no longer empty closed objects**: `registry.ts` injects a generated closed `inputSchema`, and `input-schema-fallbacks.json` carries automation handler keys (`buy_automation`, `set_automation`, etc.). [source-verified]
- `lat.md/scheduler.md#Capital automation` states the rule layer is authoritative (`no_enabled_rule` for unbound assets) and saved labour changes schedulable capacity, not cash. [source-verified]
- Year-boundary maintenance is posted once per asset by `chargeAutomationAnnualMaintenance`, called from `runNightAutomations`; still-required hands are charged nightly by `chargeAutomationLabourNight`. [source-verified]
- CHANGELOG.md (committed artifact, Unreleased) records the readiness remediation waves; treated as dated evidence, not proof of today's behavior. [committed-artifact]

## Verified as current (no finding)

- Profile values (4,000,000¢, 240,000¢/yr, 2 kW, 1 h saved, 0.25 h required, 60-head min, `ruleKind:'overnight_work_continuation'`) are live in `automation-profiles.ts`.
- `autoScraping` multiplies accumulated manure by 0.6 (`automation-effects.ts:266`) from real persisted herd state.
- Purchase gates, condition wear/service, power gating and Night work-order activation are live; unbound assets record `no_enabled_rule` rather than executing.
