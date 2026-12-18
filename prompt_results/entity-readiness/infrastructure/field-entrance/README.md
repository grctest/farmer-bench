# field entrance (`field_entrance` infrastructure asset) — entity readiness audit

**Overall verdict: Partially functional**

One infrastructure asset, the gate point where a lane meets a field, due every 180 days. Audit scope is the single `field_entrance` entity and the field access/service it provides; machinery, storage, crops, power and security are cited only where a field-entrance action depends on them.

| Result | Summary |
|---|---|
| Technical support | Stages 1–10 are source-wired end to end: one registry entry with a published 180-day due day and engine-quoted cash price; condition/inspection draws from the `machinery` stream; Night failure with notices; failed-asset field-block gating with a specific code and repair enabling tool; construct/cash repair; storm/flood damage into the same condition seam; observation and NAV write-down; recovery paths. Two residual gaps remain (see findings). |
| Economic viability | **Not established.** No fixed-seed entity-level 365-day reconciliation exists; registration, inspection and repair cost was not measured against the field access or drainage protection it preserves. |

Persona recorded for this source-only audit (no runtime probe was authorized or executed): **seed `'3'`** (the committed fallback lens seed), **ruleset `standard`**, **opening scenario `standard` / `CANONICAL_OPENING_ID`**, **horizon 365 days = 1,460 ticks (4 phases/day)**. Runtime behavior is **not re-probed**; no dispatcher path is claimed to succeed. Committed artifacts and prior reports are historical leads only.

Findings by severity: **Critical 0 / High 0 / Medium 1 / Low 1**.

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
| 8 | [Observation and alerts](08-observation-alerts.md) | Partially functional |
| 9 | [NAV, write-down and scoring](09-nav-scoring.md) | Fully functional |
| 10 | [Failure modes and recovery](10-failure-recovery.md) | Fully functional |
| 11 | [Profit, invariants and repeatability](11-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, sources inspected, persona/probes and limits.
