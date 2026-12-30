# Stage 06 — Condition decay and service

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| One executed Night wears the asset by 1 | `automation-assets.ts#useAutomationAsset` | source-verified |
| Worn-out (`conditionPct <= 0`) returns `undefined` | `automation-assets.ts#useAutomationAsset` | source-verified |
| Worn-out asset stops being returned to the Night rule | `automation-assets.ts#assetsForRuleKind` filters `conditionPct > 0` | source-verified |
| Service restores to 100 at pro-rated cost | `automation-assets.ts#serviceAutomationAsset` + `automation-profiles.ts#automationRepairCostCents` | source-verified |
| Cost = annual maintenance × condition restored/100 (max 70,000¢ for the controller) | `automation-profiles.ts#automationRepairCostCents` (70,000 at 0 %) | source-verified |
| Service at full condition is refused, not charged | `automation-assets.ts#serviceAutomationAsset` (`NO_REPAIR_NEEDED`) | source-verified |
| Due-service threshold = 10 % | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` | source-verified |
| Alert driver names service_automation and the cost | `automation-assets.ts#automationAssetConditionAlerts` (`AUTOMATION_SERVICE_DUE`, `AUTOMATION_ASSET_WORN_OUT`) | source-verified |
| Alert map points at `service_automation` | `observe-alerts.ts` `NOTICE_TOOL_BY_CODE.AUTOMATION_ASSET_WORN_OUT` | source-verified |
| Exposure through status tool | `get_automation_status` (`assets[].conditionPct`, `serviceDue`, `enablingTool`, `service`) | source-verified |

## Complete trace

- Night wear path: `executeAutomationAsset` computes the effect first. If
  `didWork` is true (state changed or a non-no-op note code), it calls
  `useAutomationAsset(next, asset.id)` which decrements `conditionPct` by 1,
  stopping at 0 (returns `undefined` once already 0). No wear on an idle/no-op
  Night (dry lots, missing dryer, no cash, etc.).
- Service tool: `service_automation` (order 77, domain `operations`, phase
  M/A/E) reads `assetId` only, calls `serviceAutomationAsset`, and returns
  `costCents`, `conditionBefore`, `conditionAfter: 100`,
  `serviceDueThresholdPct: 10`, `annualMaintenanceCents`. `NO_REPAIR_NEEDED`
  maps to `PRECONDITION_FAILED` with `reason`.
- Money path: `serviceAutomationAsset` computes
  `automationRepairCostCents(profile, condition)` =
  `round(70000 × (100 − condition)/100)`, refuses if `state.finance.cashCents <
  costCents` (`INSUFFICIENT_FUNDS`), then posts
  `Automation service: grain_dryer_controller` debiting `equipment` (capital
  improvement) and crediting `cash`, recomputing `finance.cashCents`.
- State invariants: `assertLeverageState` requires `conditionPct` finite in
  `[0, 100]`; the service sets exactly 100 and the wear sets down to 0.
- Service-due alert: `automationAssetConditionAlerts` returns
  `AUTOMATION_SERVICE_DUE` when `0 < condition <= 10` and
  `AUTOMATION_ASSET_WORN_OUT` at 0; both carry
  `enablingTool: 'service_automation'` and the exact cost. It is fed into the
  main observation alert fan-in (`observe-views.ts` line ~7643) and into
  `get_automation_status.conditionAlerts`.
- `serviceDueDay` = `day + max(0, condition − 10)` (optimistic, 1 condition/night).

## Notes

- The `AUTOMATION_ASSET_WORN_OUT` notice-code map now resolves to
  `service_automation` (the prior caveat about `buy_automation` is no longer
  reproducible in the current tree).
- A worn-out asset goes 0 → `assetForRule` returns `undefined` → Night emits
  `no_execution_seam` with the worn-out advisory text and no state mutation;
  `service_automation` restores execution on the next Night.
