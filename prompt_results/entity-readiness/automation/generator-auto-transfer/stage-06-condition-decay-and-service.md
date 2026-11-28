# Stage 6 — Condition decay and service (`generator_auto_transfer`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| useAutomationAsset decrements condition by 1 when work is done | automation-assets.ts#useAutomationAsset (lines 227-250) | source-verified | pass |
| worn asset returns undefined and is filtered from assetForRule | automation-assets.ts#assetForRule / #useAutomationAsset | source-verified | pass |
| service restores 100 for profile maintenance fee | automation-assets.ts#serviceAutomationAsset (lines 444-485) | source-verified | pass |
| SERVICE_DUE threshold = 10 | automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT | source-verified | pass |
| worn-out alert names buy_automation (finding A-F2) | automation-assets.ts#automationAssetConditionAlerts (lines 574-583) | source-verified | gap |

## Complete trace

- **Wear:** `executeAutomationAsset` calls `useAutomationAsset` only when `didWork` = state changed OR a non-no-op note was emitted. Condition falls one point per worked night; a <= 0 asset returns undefined and is excluded by `assetForRule`. [source-verified]
- **Service:** `serviceAutomationAsset` charges 160,000c (the profile annual maintenance) and restores condition to 100; it has no minimum condition, so even a 0% asset can be revived. [source-verified]
- **Deadline/alert:** `automationServiceObservation` computes `serviceDueDay = day + max(0, condition - 10)`; `automationAssetConditionAlerts` emits `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` with an enabling tool. [source-verified]
- **Inert wear:** notice-only effect codes keep `didWork` false, so this asset never wears (finding G-F1/C-F1). [source-verified]

## Findings on this stage

**A-F2 — [Medium] Worn-out alert names the wrong enabling tool**

**Evidence (source-verified).** `automation-assets.ts#automationAssetConditionAlerts` (lines 574-583) emits `AUTOMATION_ASSET_WORN_OUT` with `enablingTool: "buy_automation"` and "buy_automation replaces it". But `serviceAutomationAsset` (lines 444-485) has no condition floor: it restores a 0% asset to 100 for the annual fee. The alert steers the agent to a purchase that is refused by the `ALREADY_INSTALLED` duplicate guard.

**Exact fix.** In `automation-assets.ts#automationAssetConditionAlerts`, set the worn-out branch `enablingTool` to `service_automation` (or return both tools), and reword the message to say servicing restores a worn asset.

**Regression — positive.** A 0%-condition asset produces an alert naming `service_automation`, and calling that tool restores condition to 100.

**Regression — negative.** Calling `buy_automation` for the same kind while the asset is installed returns `PRECONDITION_FAILED` / reason `ALREADY_INSTALLED` with no cash post.

**G-F1 — [Medium] Transfer-switch condition never decays, so the service obligation is inert**

**Evidence (source-verified).** `executeAutomationAsset` in `automation.ts` (lines 134-140) calls `useAutomationAsset` only when `didWork` is true. The generator effect returns the state unchanged and its only note is `AUTOMATION_GENERATOR_READY`, which is listed in `NO_OP_EFFECT_CODES` (line 59). Therefore `didWork` is always false, `useAutomationAsset` is never called for a generator switch, condition stays at 100 forever, and no `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` alert can ever fire for it.

**Exact fix.** Treat a carried outage night as real work for the switch: have `executeAutomationAsset` account for generator-backed nights (for example via a didWork predicate passed from `applyAutomationEffect`, or by removing the generator note from NO_OP_EFFECT_CODES), so condition decays and service becomes an upkeep obligation.

**Regression — positive.** After ten carried outage nights, switch condition falls by ten points and a service-due alert names `service_automation`.

**Regression — negative.** With no outage carried, the switch stays at 100 and no condition charge or service alert appears.


## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
