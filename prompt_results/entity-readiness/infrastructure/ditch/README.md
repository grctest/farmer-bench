# ditch (ditch infrastructure asset) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Registration, 90-day inspection, seeded night failure, field blocking, construct/repair restoration, storm/flood damage, observation, NAV write-down and recovery are source-wired; the observation projection is thinner than the status tool and no entity-level economics were measured. |
| Economic viability | Not established: registration, inspection and repair cost was never reconciled against the field access and drainage service the ditch protects. |

One infrastructure asset: `ditch`, a drainage conveyance asset due every 90 days. Machinery, buildings, storage and security are in scope only where a ditch action depends on them. Prompt stages 1-11 map onto the 11-stage infrastructure skeleton. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Low 1.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, registration and discovery](01-identity-registration.md) | Fully functional |
| 2 | [Inspection and condition decay](02-inspection-condition.md) | Fully functional |
| 3 | [Night failure and notices](03-night-failure-notices.md) | Fully functional |
| 4 | [Field blocking and work gating](04-field-blocking.md) | Fully functional |
| 5 | [Build, repair and condition restoration](05-build-repair.md) | Fully functional |
| 6 | [Interaction with the enterprise it serves](06-enterprise-interaction.md) | Fully functional |
| 7 | [Storm, flood and weather damage](07-storm-flood-weather.md) | Fully functional |
| 8 | [Observation and alerts](08-observation-alerts.md) | Fully functional |
| 9 | [NAV, write-down and scoring](09-nav-scoring.md) | Fully functional |
| 10 | [Failure modes and recovery](10-failure-recovery.md) | Fully functional |
| 11 | [Profit, invariants and repeatability](11-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.


