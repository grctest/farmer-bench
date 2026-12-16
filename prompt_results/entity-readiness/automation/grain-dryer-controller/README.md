# grain dryer controller (grain_dryer_controller) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Profile, acreage gate, `overnight_work_continuation` binding, powered Night execution, batch drying toward 15% with the 5,000 bu cap, fuel pricing, condition wear, service, power gating and resale are source-wired; two Low drifts remain around the absent dryer asset and one notice-code map. |
| Economic viability | Not established: 900,000c capital plus 70,000c/yr service against 0.5 h/day saved was never run for a season. |

One automation asset: `grain_dryer_controller` (900,000c capital, 70,000c/yr service, 8 kW, 0.5 h/day saved, 60-acre minimum, rule `overnight_work_continuation`). The dryer fixed asset and wet-holding clocks are in scope only as the controller serves them. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Low 2.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Fully functional |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Fully functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Partially functional |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Fully functional |
| 6 | [Condition decay and service](06-condition-service.md) | Fully functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Fully functional |
| 9 | [Observation and alerts](09-observation-alerts.md) | Fully functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.


