# Stage 6 — Condition decay and service

**Stage result: Functional (source-verified).** Wear is once per executed Night, service restores to 100% at a condition-prorated share of the annual maintenance (full 90,000¢ only from 0%), the 10% service-due threshold drives a service alert, and a worn-out controller no longer executes its tuning effect. The repair is not a flat 90,000¢ fee — the prompt's wording describes only the 0% endpoint (verified correction, not a defect).

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| `useAutomationAsset` decrements condition by 1 and returns `undefined` when worn out | source-verified | `src/farmbench/engine/automation-assets.ts:268-290` | Pass |
| Wear occurs once per asset per Night and only when the effect did work | source-verified | `src/farmbench/engine/automation.ts:228-261` (`executeAutomationAsset` `didWork`), `598`, `816` | Pass |
| `serviceAutomationAsset` restores 100% and charges `automationRepairCostCents` | source-verified | `automation-assets.ts:549-600`; `automation-profiles.ts:157-164` | Pass |
| Exact price: `round(90,000 * (100 - condition) / 100)`; 0% → 90,000¢, 10% → 81,000¢ | source-verified | `automation-profiles.ts:157-164` | Pass |
| Already-full service refused `NO_REPAIR_NEEDED` → tool `PRECONDITION_FAILED` | source-verified | `automation-assets.ts:556-557`; `operations.ts:898-920` | Pass |
| Service with insufficient cash refused `INSUFFICIENT_FUNDS` before posting | source-verified | `automation-assets.ts:559-561` | Pass |
| `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` | source-verified | `automation-assets.ts:700` | Pass |
| Service-due/worn-out alerts with `service_automation` enabling tool | source-verified | `automation-assets.ts:844-871`; `observe-alerts.ts:5576-5577`; `observe-views.ts:7643` | Pass (A-F2 resolved) |
| Worn-out asset excluded from execution candidates | source-verified | `automation-assets.ts:356-379` (`conditionPct > 0`) | Pass |
| Worn-out asset load excluded from backup sizing | source-verified | `power-system.ts:194-201` | Pass |
| Service cost is posted once to `equipment`/`cash` | source-verified | `automation-assets.ts:562-598` | Pass |
| Worn-out asset cannot be sold (0% residual) | source-verified | `automation-assets.ts:609-612` | Low friction — IC-12 |
| Annual maintenance charge (separate from repair), once per year stamp | source-verified | `automation-assets.ts:471-547` | Pass; mid-year proration IC-13 |

## Trace

1. Night: `executeAutomationAsset` evaluates the effect first. `didWork` is true only when `effect.state !== state` or a note is not in `NO_OP_EFFECT_CODES` (`automation.ts:230-247`). If so it calls `useAutomationAsset(next, asset.id)` (`automation.ts:248-251`), which mutates `automationAssets.assets[i].conditionPct` to `conditionPct - 1` and returns `undefined` at 0.
2. After enough executed Nights, `conditionPct` reaches ≤10; `automationServiceObservation` marks `serviceDue`, computes `serviceCostCents` and a `serviceDueDay = day + (condition - 10)`, and `automationAssetConditionAlerts` emits `AUTOMATION_SERVICE_DUE`; at 0% it emits `AUTOMATION_ASSET_WORN_OUT`. Both carry `enablingTool: 'service_automation'`.
3. The agent calls `service_automation { assetId }` during `M/A/E`. The engine charges `round(90,000 * (100 - condition) / 100)` through `postLedgerEntry` and sets condition to 100. The tool returns `conditionBefore`, `conditionAfter: 100`, `costCents`, `serviceDueThresholdPct: 10`.
4. A worn-out controller is filtered out of `assetsForRuleKind`, so `assetForRule` returns `undefined`: the tuning effect stops. The irrigation_timer rule still creates a proposed water order (documented in `lat.md/scheduler.md` and IC-04).
5. `get_automation_status` and the observation project condition, `serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay` and `enablingTool`.

## Findings

- **IC-12 (Low):** `sellAutomationAsset` returns `PRECONDITION_FAILED` for a 0% asset, so a worn-out controller cannot be disposed of without first paying the 90,000¢ service.
- **IC-13 (Low):** `chargeAutomationAnnualMaintenance` prorates a mid-year purchase on its first Night; the purchase result does not disclose it.
- Verified correction: the prompt's "restores to 100 at 90,000¢" is the 0%-condition endpoint; the tool prices proportionally from the 90,000¢ annual maintenance.

## Regression scenarios

- **Positive:** a 90% controller with a bound, powered rule and a field below 100% uniformity wears to 89% on one Night; calling `service_automation` costs 9,000¢ and restores 100%.
- **Negative:** (a) servicing a 100% controller returns `PRECONDITION_FAILED` (`NO_REPAIR_NEEDED`) with no cash movement; (b) a 0% controller is skipped by `assetForRule`, does not run tuning, and is reported worn out with `service_automation`; (c) `service_automation` with cash 0 returns `INSUFFICIENT_FUNDS` and condition stays unchanged.
