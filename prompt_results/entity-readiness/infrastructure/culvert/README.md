# culvert (culvert infrastructure asset) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The direct loop is source-wired: registration (120-day due day, 100,000c basis, condition 100, unique id), seeded inspection and Night failure with the published risk formulas and 15-point loss, `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices, field/work-order blocking with named ids and repair tool, paid direct repair, storm (40%) and flood (15%+10 runoff) damage into the same condition, persisted drainage derate into soil/yield, and one NAV write-down. The `construct`-work-order restoration path is not reachable through the public tool schema and the completed order itself grants no condition (CU-CONSTRUCT-SCHEMA, CU-CONSTRUCT-COMPLETION-FRICTION); the general persisted field service factor has no live consumer (CU-GENERAL-SERVICE-DEAD-FIELD); observation asset rows are thinner than the status tool (CU-OBSERVATION-FIELD-PARITY). |
| Economic viability | **Not verifiable from source alone.** Source-derived arithmetic gives a 100,000c registration, 15,000c repair, a 30,000c NAV swing at 85% condition + failed, and a 0.55 drainage derate when failed, but no fixed-seed 365-day run was executed, so no profitable seed or cost-vs-lost-production reconciliation is claimed. |

One entity: `culvert`, a water-crossing / access asset under a lane, due every 120 days. Persona recorded for evidence bookkeeping: fixed seed `nav-probe`, ruleset `realism_v1`, opening `standard`, horizon 365 days / `yearIndex 0` (1,460 ticks). **No dispatcher or fixed-seed run was re-probed** by operator instruction; every dynamic claim below is **source-verified** or **historical**, never **runtime-probed**.

Findings this run: **Critical 0, High 1, Medium 1, Low 3** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, registration and discovery](01-identity-registration.md) | Fully functional |
| 2 | [Inspection and condition decay](02-inspection-condition.md) | Fully functional |
| 3 | [Night failure and notices](03-night-failure-notices.md) | Fully functional |
| 4 | [Field blocking and work gating](04-field-blocking.md) | Fully functional |
| 5 | [Build, repair and condition restoration](05-build-repair.md) | Partially functional |
| 6 | [Interaction with the enterprise it serves](06-enterprise-interaction.md) | Partially functional |
| 7 | [Storm, flood and weather damage](07-storm-flood-weather.md) | Fully functional |
| 8 | [Observation and alerts](08-observation-alerts.md) | Partially functional |
| 9 | [NAV, write-down and scoring](09-nav-scoring.md) | Fully functional |
| 10 | [Failure modes and recovery](10-failure-recovery.md) | Fully functional |
| 11 | [Profit, invariants and repeatability](11-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings, exact file/symbol fixes, positive/negative regressions, and the "resolved since prior audit" cross-check.
- [verification.md](verification.md) - evidence classes, sources inspected, probes and limits.
