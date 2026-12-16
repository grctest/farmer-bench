# security camera (security_camera) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Profile, purchase, rule binding, the `installedSecurityCameras` power/condition gate, the 0.25 deterrence input, condition wear, service and resale are source-wired; an unbound camera still deters without wearing and a second camera adds nothing. |
| Economic viability | Not established: 400,000c capital plus 30,000c/yr service against 0.1 h/day saved and an indirect theft-loss reduction was never run for a season. |

One automation asset: `security_camera` (400,000c capital, 30,000c/yr service, 0.5 kW, 0.1 h/day saved, rule `security`). The theft Night and other security controls are in scope only as the camera's deterrence seam depends on them. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Low 1, Medium 1.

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


