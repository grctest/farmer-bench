# egg collector (egg_collector) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Supported in source end to end: profile, flock-size gate, rule binding, powered Night execution, the real 0.08 dozen/head egg lot, condition wear, service, power gating, observation, resale and persistence are all wired. No runtime path was probed, so success is not claimed. Four Medium and nine Low findings are recorded. |
| Economic viability | Not established. On the fixed scenario below, continuous operation costs 200,000c annual fee + 730,000c wear repair + 328,500c residual-labour charge = 1,258,500c/yr against a notional 492,750c/yr of capacity value; the manual `collect_eggs` chore costs 255,500c/yr with no capital. The 200-head minimum does not make the asset economically dominant. |

One automation asset: `egg_collector` (3,200,000c capital, 200,000c/yr service, 2 kW, 1.25 h/day saved, 200-head minimum, rule `overnight_work_continuation`). Layer housing, labour and egg grading are in scope only as the collector serves them.

**Fixed scenario (recorded for every claim):** seed `farmbench` (the `runNightAutomations` default), ruleset `realism_v1`, opening scenario `buildStartingState(catalog)` plus one layer herd of 200 head and 10,000,000c cash, collector bought on day 1 morning and bound to an `overnight_work_continuation` rule, horizon 365 days (1,460 ticks), second season `yearIndex: 1`.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. No `bun test`, no check chain and no live model provider were run.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Fully functional |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Partially functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Fully functional |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Fully functional |
| 6 | [Condition decay and service](06-condition-service.md) | Partially functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Partially functional |
| 9 | [Observation and alerts](09-observation-alerts.md) | Fully functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - 13 ranked findings (0 Critical, 0 High, 4 Medium, 9 Low) with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes (none) and limits.
