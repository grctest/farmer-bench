# robotic milker (`robotic_milker`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | **Partially functional.** The profile, purchase/scale gate, `set_milking` rule authority, powered Night execution, condition wear, service, power gating, observation and resale are source-wired. Three High defects remain: the parlor crew reserve is *added* when only a robot exists (RM-04), the Night milking stamp is overwritten by the livestock tick once `milkingsToday` is defined (RM-05), and an unpowered robot still satisfies the dairy collect gate while bypassing parlor labour (RM-08). Two Medium schema gaps hide the exact-binding arguments the engine validates (RM-06, RM-07). |
| Economic result | **Not established.** Arithmetic on published constants is negative on the labour-saving line: about 1.89M¢/yr fixed (900k maintenance + 985.5k hands-on) plus up to about 3.29M¢/yr of condition repairs and 18M¢ capital against a 2.5 h/day net capacity gain (1.64M¢/yr at the direct-labour rate) that is *reversed* by the parlor reserve. The case improves only if it replaces a parlor plus a hired milker or avoids missed-milking/mastitis losses, and RM-05 undermines even the latter. No 365-day run was executed, so profitability is not claimed either way. |

## Audit frame

No run was executed. Recorded frame for any future fixed-seed run: **seed `1`**, ruleset **`realism_v1`**, opening scenario **`buildStartingState`** (10,000,000¢ cash, one 60-head layer herd, one leased field, no dairy herd and no automation assets), horizon **365 days / year 0** (1,460 phase ticks, 4 phases per day). The persona is an AI agent that acquires 40+ dairy head, buys one robotic milker, binds `set_milking`, keeps power and service, and observes the Night pass.

One automation asset is in scope: `robotic_milker` — 18,000,000¢ capital, 900,000¢/yr maintenance, 6 kW, 4 h/day saved, 1.5 h/day still required, 40-head minimum, rule kind `set_milking`. The dairy herd, parlor, tank, power and scheduler are audited only where the milker depends on them.

Evidence classes: **source-verified** (read from current `src/`), **committed-artifact** (catalog/checked-in artifact), **runtime-probed** (none), **historical** (earlier audit or prompt note). Three static in-process evaluations of the exported schema/validation functions were used (not simulation runs) and are listed in [verification.md](verification.md).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Partially functional |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Partially functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Partially functional |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Partially functional |
| 6 | [Condition decay and service](06-condition-service.md) | Fully functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Partially functional |
| 9 | [Observation and alerts](09-observation-alerts.md) | Partially functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Not verifiable (economics not established) |

## Findings at a glance

18 findings tracked: 16 open (**High 3**, **Medium 8**, **Low 5**) and 2 resolved/refuted (RM-01, RM-03). See [findings-and-fixes.md](findings-and-fixes.md).

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, inspected corpus, static evaluations and limits.
