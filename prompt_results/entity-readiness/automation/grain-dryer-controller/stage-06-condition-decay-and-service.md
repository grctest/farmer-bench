# Stage 6 — Condition decay and service (`grain_dryer_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| −1/working night; worn-out undefined | `automation-assets.ts#useAutomationAsset` (227–250) | source-verified |
| Restore 100 for 70,000¢ | `#serviceAutomationAsset` (444–485) | source-verified |
| Due threshold 10%; alerts name `service_automation` | `#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (488), `#automationAssetConditionAlerts` (566–593) | source-verified |

## Complete trace

A drying night that accepts bushels changes state and emits `AUTOMATION_GRAIN_DRIED` (a non-NO_OP note), so `executeAutomationAsset` (`automation.ts` 134–140) calls `useAutomationAsset` and wears condition by 1. A night with no wet lot produces no notes and no wear. Worn asset is excluded by `assetForRule` (304). `service_automation` posts 70,000¢ and restores to 100; insufficient funds/known-id fail non-destructively. Alerts are live via `operations.ts#get_automation_status` (959–960) and `observe-views.ts` (2695) — not test-only. Year-boundary maintenance posts once (383–441, called at `automation.ts:390`). Evidence: source-verified; runtime not probed.

No finding for this stage.
