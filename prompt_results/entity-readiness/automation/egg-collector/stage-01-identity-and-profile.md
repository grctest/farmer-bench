# Stage 1 — Identity and profile (`egg_collector`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Kind published once | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` (line 20) | source-verified |
| 3,200,000¢ / 200,000¢ / 2 kW / 1.25 h / 0.5 h / 200 head / `overnight_work_continuation` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (136–147) | source-verified |
| `targetSpeciesIds:['layer']` scopes flock | same (145), `automation-assets.ts#scaleForAsset` (117–124) | source-verified |
| Cap 20; status exposes condition/due/load | `automation-assets.ts#MAX_AUTOMATION_ASSETS` (49), `operations.ts#get_automation_status` (927–969) | source-verified |

## Complete trace

Single kind entry; profile is `scaleBasis:'head'`, `minScale:200`, `targetSpeciesIds:['layer']`, `ruleKind:'overnight_work_continuation'`, `powerKw:2`, `hoursSavedPerDay:1.25`, `labourHoursStillRequiredPerDay:0.5`. `scaleForAsset` counts only layer head (117–124), so a beef herd cannot qualify. Invariants: `invariants-extra.ts#assertLeverageState` (319–335) via `invariants.ts:133`. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and profile (`egg_collector`)** is **fully functional** against current source. Live symbols for this path include `automation-effects.ts#EGG_CENTS_PER_DOZEN/#autoEggCollection`, `species-husbandry.ts#SPECIES_CHORES.collect_eggs`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
