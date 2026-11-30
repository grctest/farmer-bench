# Stage 3 — Rule setup and enabling tools (`egg_collector`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Rule kinds include `overnight_work_continuation` | `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (370–377) | source-verified |
| `set_automation` validates `assetId` | `operations.ts#set_automation` (436–465) | source-verified |
| Asset resolves by rule kind | `automation-assets.ts#assetForRule` (294–309), `#boundAssetIdsForRules` (318–335) | source-verified |

## Complete trace

`set_automation` accepts known rule kinds; an `assetId` must match profile `ruleKind === 'overnight_work_continuation'`, with unknown-id/conflict refusals. `assetForRule` selects the serviced collector (this kind is not skipped in `boundAssetIdsForRules`, unlike `irrigation_timer`). An unbound rule emits `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` naming `buy_automation` (`automation.ts:531–545`). Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 3 — Rule setup and enabling tools (`egg_collector`)** is **fully functional** against current source. Live symbols for this path include `automation-effects.ts#EGG_CENTS_PER_DOZEN/#autoEggCollection`, `species-husbandry.ts#SPECIES_CHORES.collect_eggs`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
