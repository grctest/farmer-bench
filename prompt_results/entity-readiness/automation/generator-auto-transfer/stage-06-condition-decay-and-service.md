# Stage 6 — Condition decay and service (`generator_auto_transfer`)

**Gate: FAIL — G-F1 (Medium).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Wear only on real work | `automation.ts#executeAutomationAsset` (134–140) | source-verified |
| Generator note is a NO_OP code | `automation.ts#NO_OP_EFFECT_CODES` (line 59), `automation-effects.ts` (539–549) | source-verified |
| Service restores 100 for 160,000¢ but never needed | `automation-assets.ts#serviceAutomationAsset` (444–485), `#automationAssetConditionAlerts` (566–593) | source-verified |

## Complete trace

`executeAutomationAsset` calls `useAutomationAsset` only when `didWork` (`effect.state !== state` or a non-NO_OP note). The generator effect returns state unchanged and its only note `AUTOMATION_GENERATOR_READY` is listed in `NO_OP_EFFECT_CODES` (line 59), so `didWork` is always false. `useAutomationAsset` is never called for the switch; `conditionPct` stays 100 indefinitely. `generatorUsable` therefore always sees a serviced switch (135–140), and no `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` alert can fire for it despite the 160,000¢ service price and 10% due threshold. The advertised condition-decay/service obligation is inert. See G-F1 in `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 6 — Condition decay and service (`generator_auto_transfer`)** is **mostly functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. Fully functional now: carried-outage nights wear the switch, closing G-F1. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
