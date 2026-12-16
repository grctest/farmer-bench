# Findings and fixes — Night asset effects

Verdict **READY-WITH-GAPS**: effects are power- and service-gated and wear is once per night,
but advisory assets wear and the wear record is not auditable.

## F1 [Medium] Notice-only assets wear for doing nothing

- **Where:** `src/farmbench/engine/automation.ts#executeAutomationAsset` counts an advisory note as work (`didWork`, automation.ts:236-252) and calls `useAutomationAsset` (:254-261); `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` returns the same state for `security_camera` and `generator_auto_transfer` (:1024-1045); both are `notice_only` in `automation-assets.ts#AUTOMATION_ASSET_EFFECTS` (:718-719).
- **Why:** capital wears out from a note that changes no state, so automation is punitive for advisory kinds.
- **Fix:** exclude `notice_only` kinds from wear, or set `wearPerNight: 0` for them in the profile.
- **Evidence:** source-verified.

## F2 [Low] Wear rate is a code constant, not a profile field

- **Where:** `automation-assets.ts#useAutomationAsset` always subtracts 1 (:247-262).
- **Fix:** add `wearPerNight` to `AUTOMATION_ASSET_PROFILES` and read it.
- **Evidence:** source-verified.

## F3 [Low] `wornAssets` records attempts, not wear

- **Where:** `automation.ts:786` adds the asset id even when `outcome.didWork` is false.
- **Why:** a later rule cannot retry an asset that did no work.
- **Fix:** add to the set only when wear was charged (or keep a separate `attemptedAssets`).
- **Evidence:** source-verified.

## F4 [Low] Repeated power refusals per asset per night

- **Where:** `automation.ts:757-775` (and the asset loop :811-830) check power per rule without marking the asset attempted.
- **Fix:** dedupe refusals with a `refusedAssets` set.
- **Evidence:** source-verified.

## F5 [Low] No usage counter for the once-per-night guarantee

- **Where:** `AutomationAssetState` has only `conditionPct`; `lastAutomationNight` records executions (:850-870).
- **Why:** the agent cannot audit one wear per night from settled state.
- **Fix:** persist `lastWornDay`/`nightsUsed` per asset.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `powerAvailable` (power-system.ts:233-242) gates rule-bound assets before execution, with a `POWER_UNAVAILABLE` notice.
- **source-verified** wear is charged at most once per asset per Night by the `wornAssets` guard (automation.ts:564-575,777-786).
- **source-verified** servicing restores condition to 100 and posts one priced `equipment`/`cash` entry (automation-assets.ts:499-545).
- **source-verified** worn-out assets become ineligible (`assetForRule`, automation-assets.ts:330-345) and the Night log records the reason.
