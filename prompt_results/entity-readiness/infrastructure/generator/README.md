# generator (generator infrastructure asset) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Registration, 100-day inspection, seeded night failure, construct/repair restoration, the registered 20 kW / fuel basis, `generatorUsable`/`powerAvailable`, nightly 0.05 L/kW fuel burn, reserve alerts, grid-outage response, observation, NAV and recovery are source-wired; the observation projection is thinner than the status tool and no entity-level economics were measured. |
| Economic viability | Not established: registration, inspection, fuel and repair cost was never reconciled against the powered automation an outage would have stopped. |

One infrastructure asset: `generator`, due every 100 days, distinct from the `generator_auto_transfer` automation purchase. Powered systems are in scope only as a generator action depends on them. Prompt stages 1-11 map onto the 11-stage infrastructure skeleton. No runtime probe was performed.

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


