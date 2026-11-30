# Stage 6 — Condition decay and service (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| −1 condition per working night; worn-out returns undefined | `automation-assets.ts#useAutomationAsset` (227–250) | source-verified |
| Restore to 100 for 120,000¢ | `#serviceAutomationAsset` (444–485) | source-verified |
| Due threshold 10% | `#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (488) | source-verified |
| Worn asset stops executing | `#assetForRule` condition check (304) | source-verified |
| Alerts name `service_automation` | `#automationAssetConditionAlerts` (566–593) | source-verified |

## Complete trace

- **Executed:** `executeAutomationAsset` wears the asset only on a night that did work (`effect.state !== state` or a non-NO_OP note). For ventilation the health delta guarantees `didWork`. `useAutomationAsset` decrements `conditionPct` by 1 and returns `undefined` at ≤0.
- **Effective:** `assetForRule` and `boundAssetIdsForRules` exclude `conditionPct <= 0`, so a worn-out controller stops executing until serviced.
- **Recoverable:** `service_automation` charges the profile's 120,000¢ (balanced equipment/cash post) and restores condition to 100; insufficient funds → `INSUFFICIENT_FUNDS`, unknown id → `UNKNOWN_ID`, both non-destructive.
- **Observable:** `automationServiceObservation` (513–553) publishes condition, serviceDue, wornOut, cost and `serviceDueDay`; `automationAssetConditionAlerts` emits `AUTOMATION_ASSET_WORN_OUT` / `AUTOMATION_SERVICE_DUE` both with `enablingTool:'service_automation'` (lines 579, 588). These are consumed live by `operations.ts#get_automation_status` (959–960) and `observe-views.ts` (2695) — **not test-only**.
- **Settled:** year-boundary maintenance is charged once per asset by `chargeAutomationAnnualMaintenance` (383–441), called at `automation.ts:390`.
- **Evidence:** source-verified; runtime not probed.

No finding for this stage. The previously reported "worn-out alert names `buy_automation`" defect is **resolved** in current source.

## Renewal (current source, 2026-11-30)

**Stage 6 — Condition decay and service (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
