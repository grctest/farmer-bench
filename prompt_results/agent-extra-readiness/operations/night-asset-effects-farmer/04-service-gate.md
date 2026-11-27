# Stage 4 — Service gate

Question: does `serviceAutomationAsset` keep an asset serviced and eligible for its effect?

## Source-verified chain

`src/farmbench/engine/automation-assets.ts#serviceAutomationAsset:444-476` requires a known asset id and cash ≥ `AUTOMATION_ASSET_PROFILES[kind].annualMaintenanceCents`, posts a balanced `equipment`/`cash` ledger pair, and sets `conditionPct = 100`. Callers: `src/farmbench/tools/registry/operations.ts:904` (`service_automation` tool) and tests; `buyAutomationAsset` installs at full condition (`automation-assets.ts:116-148`).

Eligibility is enforced by `src/farmbench/engine/automation-assets.ts#assetForRule:294-309`: `asset.conditionPct > 0` is required, and `#boundAssetIdsForRules:318-332` uses the same helper. At Night, `runNightAutomations:586-598` skips assets not in that bound set.

## Runtime probe [runtime-probed]

`state.ts`: an asset worn to 99 was serviced back to 100 (`serviceRestores: 100`). With grid down the rule/asset executions were `power_unavailable`, so service alone is not sufficient. `state2.ts`: with grid up and two rules bound to the same camera, only one wore it (99).

## What works / what is missing

Service restores eligibility and posts a real cost; worn-out assets (`conditionPct <= 0`) are filtered out of rule binding, so upkeep is an obligation. The mismatch is **F1**: the documentation says a serviced, powered asset acts every Night without a rule, but `boundAssetIdsForRules` makes the rule mandatory. An agent that buys and services an asset but never sets a standing rule sees `no_enabled_rule` forever.

## Fix

Either (a) change `lat.md/scheduler.md#Capital automation` to say "asset executes only when bound by an enabled rule", and surface `needsRule` in `get_automation_status`; or (b) change `runNightAutomations:588-598` to execute every serviced, powered asset with a default rule binding, keeping `wornAssets` once-per-Night dedup. Option (a) is smaller and preserves run hashes.
