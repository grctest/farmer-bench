# gate (gate infrastructure asset) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | **Partially functional (source-verified).** `gate` is a bounded, uniquely identified registered kind with a 140-day due day; inspection, Night failure, notices, theft uplift, pasture blocking, storm/flood damage, repair and a condition-scaled NAV write-down are all live and source-wired. Gaps: a completed `construct_infrastructure` work order does not itself restore condition (a second, undisclosed `repair_infrastructure_asset` call with `work_order_id` is required), the persisted general field derate has no settlement consumer, the asset-watch projection is thinner than the status tool, and the pasture block names no asset id. |
| Economic viability | **Not verifiable.** No fixed-seed 365-day entity-level run was executed (no runtime probe was authorized). Source arithmetic gives a 100,000c registration basis, 15,000c repair bill and no direct inspection fee, but the avoided theft/pasture-access benefit cannot be quantified without a seeded run. Neither reference profitability nor one seed establishes entity profitability. |

One infrastructure asset: `gate`, a controllable entry point, due on day 140 of each crop year. Access and security are in scope only where a gate action depends on them. Prompt stages 1–11 map onto the 11 stage documents below. **Runtime behavior was not re-probed**; every dynamic claim is labelled **source-verified** or **committed-artifact**, and historical audit claims are labelled **historical**.

Audit date: 2026-12-18. Persona seed `gate-audit-140`, ruleset `standard`, opening `standard` (`CANONICAL_OPENING_ID`), horizon 365 days / 1,460 ticks (yearIndex 0). The seed/scope are recorded for any arithmetic; no dispatcher or provider run was executed.

Findings: **Critical 0, High 0, Medium 2, Low 3**.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, registration and discovery](01-identity-registration.md) | Fully functional |
| 2 | [Inspection and condition decay](02-inspection-condition.md) | Fully functional |
| 3 | [Night failure and notices](03-night-failure-notices.md) | Fully functional |
| 4 | [Field blocking and work gating](04-field-blocking.md) | Partially functional |
| 5 | [Build, repair and condition restoration](05-build-repair.md) | Partially functional |
| 6 | [Interaction with the enterprise it serves](06-enterprise-interaction.md) | Partially functional |
| 7 | [Storm, flood and weather damage](07-storm-flood-weather.md) | Fully functional |
| 8 | [Observation and alerts](08-observation-alerts.md) | Partially functional |
| 9 | [NAV, write-down and scoring](09-nav-scoring.md) | Fully functional |
| 10 | [Failure modes and recovery](10-failure-recovery.md) | Fully functional |
| 11 | [Profit, invariants and repeatability](11-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and paired positive/negative regression scenarios.
- [verification.md](verification.md) — evidence classes, sources inspected, resolved-since-prior-audit items, probes and limits.
