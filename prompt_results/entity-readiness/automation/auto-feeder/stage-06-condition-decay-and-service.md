# Stage 6 — Condition decay and service (auto feeder, rerun3)

Verified current: `useAutomationAsset` decrements condition by 1 per executed night and returns undefined at 0; `serviceAutomationAsset` restores to 100 at 180,000¢; `AUTOMATION_SERVICE_DUE_CONDITION_PCT=10` drives alerts. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wear 1/night | `automation-assets.ts#useAutomationAsset` (`:227-250`) | source-verified | pass |
| Service restore | `automation-assets.ts#serviceAutomationAsset` (`:444-485`) | source-verified | pass |
| Due threshold | `AUTOMATION_SERVICE_DUE_CONDITION_PCT=10` (`:488`) | source-verified | pass |
| Worn stops executing | `assetForRule` filters `conditionPct>0` | source-verified | pass |

## Full trace

- **Tool/action:** `service_automation`.
- **Handler:** posts equipment/cash once, resets condition; insufficient funds returns `INSUFFICIENT_FUNDS`.
- **Night:** wear applied only on `didWork`; alerts published via `automationAssetConditionAlerts`.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 6 — Condition decay and service (auto feeder, rerun3)** is **fully functional** against current source. Live symbols for this path include `automation-profiles.ts#PROFILES`, `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation.ts#executeAutomationAsset`, `automation-effects.ts#autoFeed`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
