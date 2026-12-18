# irrigation controller (`irrigation_controller`) - entity readiness audit

**Overall verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

| Result | Summary |
|---|---|
| Technical support | **Partially functional.** The profile, purchase gate, `irrigation_timer` binding, live +2 uniformity/night tuning, separate `needs_activation` irrigate work order, condition wear, service, power gate, observation, NAV and resale are all source-wired. But the irrigate work order the rule creates is not settled by the water-right/energy authority on zoned fields (the opening default), and several provider-schema gaps make advertised controls inexpressible (`set_automation.assetId`, `buy_automation.linkedId`, `report_grid_outage.days`, `inspect_pivot`'s mutating args). |
| Economic viability | **Not viable within the 365-day horizon on source arithmetic.** 1,200,000c capital + 90,000c/yr maintenance + 450c/night residual-labour charge against at most 0.25 net saved h/day of capacity and a bounded pivot-uniformity repair. No seeded run establishes entity profitability. |

One automation asset: `irrigation_controller` (1,200,000c capital, 90,000c/yr maintenance, 2 kW, 0.5 h/day saved, 0.25 h/day still required, 40-acre minimum, rule `irrigation_timer`). Herds, fields, water rights, pivots and power are in scope only as the controller serves them.

Reasoning basis for every document: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. No dispatcher probe was authorised, so no path is claimed to succeed at runtime.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Partially functional |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Partially functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Fully functional (with a caveat) |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Partially functional |
| 6 | [Condition decay and service](06-condition-service.md) | Fully functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Fully functional (with a caveat) |
| 9 | [Observation and alerts](09-observation-alerts.md) | Fully functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Fully functional (with a caveat) |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Not verifiable |

## Finding counts

High 2 - Medium 6 - Low 5 (13 total). Full detail in [findings-and-fixes.md](findings-and-fixes.md).

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings, exact symbol fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.
