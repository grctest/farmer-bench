# Stage 1 — Identity and profile (`generator_auto_transfer`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Kind published once | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` (line 21) | source-verified |
| 2,800,000¢ / 160,000¢ / 0 kW / 0 h saved / 0.1 h still required / 0 acres / `security` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (148–160) | source-verified |
| generationKw 20 / fuelReserveL 200 | same (150–151) | source-verified |
| Cap 20; scale basis acres with min 0 | `automation-assets.ts#MAX_AUTOMATION_ASSETS` (49), `#scaleFor` (95–102) | source-verified |

## Complete trace

Single kind entry; profile has `generationKw:20`, `fuelReserveL:200`, `powerKw:0`, `hoursSavedPerDay:0`, `labourHoursStillRequiredPerDay:0.1`, `minScale:0`, `scaleBasis:'acres'`, `ruleKind:'security'`. `get_automation_status` reports condition/due/load; `get_power_status` exposes `installedSwitchConditionPct` (`operations.ts:1023–1037`). Invariants: `invariants-extra.ts#assertLeverageState` (319–335). Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and profile (`generator_auto_transfer`)** is **fully functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
