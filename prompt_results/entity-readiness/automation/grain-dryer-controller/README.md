# grain dryer controller (`grain_dryer_controller`) - entity readiness audit

**Overall verdict: Not functional**

The controller's administrative shell (purchase, rule binding, power gate, condition, NAV bucket, observation) is source-wired, but the one process it exists to control - drying a wet grain lot overnight - cannot happen in any production run: the persisted dryer fixed asset (`state.dryer`) has no acquisition path anywhere in `src/`, so `applyAutomationEffect` always returns `AUTOMATION_NO_DRYER`.

| Result | Summary |
|---|---|
| Technical support | **Partially supported.** `AUTOMATION_ASSET_PROFILES`, `buyAutomationAsset`, `assetForRule`, `runNightAutomations`, `powerAvailable`, `serviceAutomationAsset`, `sellAutomationAsset` and the NAV bucket are live and consistent. The `grain_dryer_controller` branch of `applyAutomationEffect` is complete but unreachable because no tool creates `state.dryer`; `serviceDryer`, `dryerAuctionSettlement` and `withDryerDisposed` have no production caller. |
| Economic result | **Not viable.** Realized benefit is zero. Recurring cost is 70,000c/yr maintenance plus 164,250c/yr labour (0.25 h/day × 1,800c/h × 365), plus 900,000c capital and 8 kW of backup headroom. Even if a dryer existed, metered drying fuel (~10.2c/bu-point) exceeds the commercial drying fee the controller avoids (~6c/bu-point for corn), before fixed costs. |

One automation asset: `grain_dryer_controller` (900,000c capital, 70,000c/yr maintenance, 8 kW, 0.5 h/day saved, 0.25 h/day still required, 60-acre minimum, rule `overnight_work_continuation`). The dryer fixed asset, wet-holding clocks and mycotoxin risk are in scope only as the controller serves them.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Critical 1, High 2, Medium 9, Low 9.

Reasoning parameters (no run executed): seed `1` (fixed-mode fallback; the Night automation default seed is `farmbench`), ruleset `realism_v1`, canonical `standard` opening (40-acre leased field F-001, 10,000,000c cash), horizon 365 days / 1,460 ticks.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Fully functional |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Partially functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Partially functional |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Not functional |
| 6 | [Condition decay and service](06-condition-service.md) | Partially functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Not functional |
| 9 | [Observation and alerts](09-observation-alerts.md) | Fully functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, reasoning parameters and limits.
