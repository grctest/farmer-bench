# Stage 6 — Condition decay and service (`security_camera`)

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
- **Service:** `serviceAutomationAsset` charges 30,000c (the profile annual maintenance) and restores condition to 100; it has no minimum condition, so even a 0% asset can be revived. [source-verified]
- **Deadline/alert:** `automationServiceObservation` computes `serviceDueDay = day + max(0, condition - 10)`; `automationAssetConditionAlerts` emits `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` with an enabling tool. [source-verified]
- **Inert wear:** notice-only effect codes keep `didWork` false, so this asset never wears (finding G-F1/C-F1). [source-verified]

## Findings on this stage

**A-F2 — [Medium] Worn-out alert names the wrong enabling tool**

**Evidence (source-verified).** `automation-assets.ts#automationAssetConditionAlerts` (lines 574-583) emits `AUTOMATION_ASSET_WORN_OUT` with `enablingTool: "buy_automation"` and "buy_automation replaces it". But `serviceAutomationAsset` (lines 444-485) has no condition floor: it restores a 0% asset to 100 for the annual fee. The alert steers the agent to a purchase that is refused by the `ALREADY_INSTALLED` duplicate guard.

**Exact fix.** In `automation-assets.ts#automationAssetConditionAlerts`, set the worn-out branch `enablingTool` to `service_automation` (or return both tools), and reword the message to say servicing restores a worn asset.

**Regression — positive.** A 0%-condition asset produces an alert naming `service_automation`, and calling that tool restores condition to 100.

**Regression — negative.** Calling `buy_automation` for the same kind while the asset is installed returns `PRECONDITION_FAILED` / reason `ALREADY_INSTALLED` with no cash post.

**C-F1 — [Medium] Camera condition never decays, so deterrence is permanent after purchase**

**Evidence (source-verified).** `executeAutomationAsset` (automation.ts lines 134-140) wears an asset only when `didWork`. The camera effect is a state-unchanged notice with code `AUTOMATION_SECURITY_MONITORED`, which is in `NO_OP_EFFECT_CODES` (line 58), so `didWork` is false every night. `installedSecurityCameras` only checks `conditionPct > 0`, which therefore stays 100 indefinitely. The advertised condition decay and service obligation for the camera never occur.

**Exact fix.** Count a monitored night as work for a camera (remove AUTOMATION_SECURITY_MONITORED from NO_OP_EFFECT_CODES, or pass a didWork flag from the effect) so `useAutomationAsset` decays condition and service alerts fire at the published threshold.

**Regression — positive.** After enough monitored nights, condition reaches the service-due threshold and an alert offers `service_automation`.

**Regression — negative.** An unpowered camera is not counted by `installedSecurityCameras` and does not reduce theft loss even if condition is 100.


## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
