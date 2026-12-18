# generator (generator infrastructure asset) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Mostly present and source-wired: unique `generator` registration at the published 100-day/100,000c basis, seeded inspection (0.95 cap) and Night failure (0.9 cap) with notices, construct/repair restoration, the registered 20 kW / 100 L power seam, `generatorUsable`/`powerAvailable`, 0.05 L/kW-night burn, two-night low-reserve alert, grid-outage response, observation, NAV and recovery. Gaps: `report_grid_outage`'s advertised `extend`/`cause` arguments are unreachable through the tool surface (GN-01), the general `field.infrastructureServiceFactor` derate written for a failed generator has no live reader (GN-02), and observation asset rows are thinner than `get_infrastructure_status` (GN-03). |
| Economic viability | **Not verifiable.** No fixed-seed 365-day dispatcher run was executed; registration/repair/fuel cost was not reconciled against avoided automation/theft/outage loss on a committed seed. Source arithmetic is reported, not runtime success. |

One infrastructure asset: `generator`, due every 100 days, distinct from the `generator_auto_transfer` automation purchase. Powered systems, housing, storage and security are in scope only where a generator action directly depends on them. Prompt stages 1–11 map to the 11 stage documents below.

**Persona and record (audit stance).** Seed `generator-audit-2026` (recorded for reference only — **not re-probed**); ruleset `standard`; opening scenario `standard` (`CANONICAL_OPENING_ID`, no generator at opening, so the agent must register one); horizon one crop year, day 1–365 / `yearIndex 0`, 1,460 ticks. The agent inspects on the 100-day clock, keeps fuel above the two-night reserve, survives a seeded grid outage, restores the unit with a `construct` work order and checks that powered automation resumes. This is source-first: no `bun test`, no check chain, no live model provider, no fixed-seed dispatcher probe.

**Runtime behavior was not re-probed.** All claims are **source-verified** (current `src/`), **committed-artifact** (dated docs/releases) or **historical** (prior report). Nothing here claims a dispatcher path succeeds today.

Findings: **High 0, Medium 2, Low 1.**

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, registration and discovery](01-identity-registration.md) | Fully functional |
| 2 | [Inspection and condition decay](02-inspection-condition.md) | Fully functional |
| 3 | [Night failure and notices](03-night-failure-notices.md) | Fully functional |
| 4 | [Field blocking and work gating](04-field-blocking.md) | Fully functional (generator is a service asset; field block is drainage-only by design) |
| 5 | [Build, repair and condition restoration](05-build-repair.md) | Fully functional |
| 6 | [Interaction with the enterprise it serves](06-enterprise-interaction.md) | Partially functional (GN-02) |
| 7 | [Storm, flood and weather damage](07-storm-flood-weather.md) | Fully functional |
| 8 | [Observation and alerts](08-observation-alerts.md) | Partially functional (GN-03) |
| 9 | [NAV, write-down and scoring](09-nav-scoring.md) | Fully functional |
| 10 | [Failure modes and recovery](10-failure-recovery.md) | Partially functional (GN-01) |
| 11 | [Profit, invariants and repeatability](11-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive and negative regression scenarios.
- [verification.md](verification.md) — evidence classes, inspected sources, "Resolved since prior audit" reconciliation, probes and limits.

Back to top.
