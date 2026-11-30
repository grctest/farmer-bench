# Stage 6 — Condition decay and service (`egg_collector`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| −1/working night; worn-out undefined | `automation-assets.ts#useAutomationAsset` (227–250) | source-verified |
| Restore 100 for 200,000¢ | `#serviceAutomationAsset` (444–485) | source-verified |
| Due 10%; alerts name `service_automation` | `#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (488), `#automationAssetConditionAlerts` (566–593) | source-verified |

## Complete trace

A night that collects eggs changes state and emits `AUTOMATION_EGGS_COLLECTED` (non-NO_OP), so `executeAutomationAsset` (`automation.ts` 134–140) wears condition by 1. A night with no accrued eggs produces no notes and no wear. Worn asset excluded by `assetForRule` (304). `service_automation` posts 200,000¢ and restores to 100; failures non-destructive. Alerts live via `operations.ts#get_automation_status` (959–960) and `observe-views.ts` (2695) — not test-only. Year-boundary maintenance posts once (383–441, `automation.ts:390`). Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 6 — Condition decay and service (`egg_collector`)** is **fully functional** against current source. Live symbols for this path include `automation-effects.ts#EGG_CENTS_PER_DOZEN/#autoEggCollection`, `species-husbandry.ts#SPECIES_CHORES.collect_eggs`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
