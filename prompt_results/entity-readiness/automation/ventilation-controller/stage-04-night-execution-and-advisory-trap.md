# Stage 4 — Night execution and the advisory trap (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Night caller is the scheduler at night | `scheduler/index.ts#createSchedulerSystem` (1869–1876) | source-verified |
| Default seed `'farmbench'` | `automation.ts#runNightAutomations` (379) | source-verified |
| Advisory-only rule changes no state except notice | `automation.ts` (531–545) | source-verified |
| Rule-bound asset executes once | `automation.ts` (522–581), asset loop (588–626) | source-verified |

## Complete trace

- **Executed:** at Night the scheduler calls `runNightAutomations(state, clock, seed)`. For a `frost_heater` rule the non-irrigation branch runs: `assetForRule(...)`; if absent → `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` notice, `continue` (no mutation). If present but `!powerAvailable || !automationLoadWithinBackup` → `power_unavailable` + `POWER_UNAVAILABLE` notice. Otherwise `executeAutomationAsset` runs and `wornAssets` prevents a second execution the same Night.
- **Effective:** the asset loop then skips assets already executed or not in `boundAssetIdsForRules`; an unbound asset records `no_enabled_rule`. So an advisory-only rule is never counted as a working loop — it changes no production state.
- **Settled:** `advancePowerNight` runs after rule evaluation (line 640), so a reported outage night is seen as down by all consumers.
- **Repeatable:** the control case (no asset, no power, no rule) leaves state unchanged: `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight` and `advancePowerNight` each return the state untouched when their seams are absent.
- **Evidence:** source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
