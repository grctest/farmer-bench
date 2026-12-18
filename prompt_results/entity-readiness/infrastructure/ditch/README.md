# ditch (drainage conveyance infrastructure asset) — entity readiness audit

**Overall verdict: Partially functional.** The single `ditch` asset is source-wired end to end — registration, 90-day inspection, seeded Night failure, field-work blocking, construct/repair restoration, storm/flood damage, observation, NAV write-down and recovery all have live callers — but one advertised service seam is dead persisted state, the observation projection is thinner than the status tool, and entity-level economics were not re-probed.

| Result | Verdict |
|---|---|
| Technical support | **Fully functional (source-verified)** for the core loop; two non-blocking defects (one Medium hidden-state, one Low observation parity) and no runtime re-probe. |
| Economic viability | **Not verifiable** from source alone. No fixed-seed ditch-level 365-day reconciliation between registration/inspection/repair cost and the avoided field-access, drainage-service and NAV loss was executed. |

## Persona and evidence posture

- Entity: one `ditch` infrastructure asset, due every 90 days (`infrastructureDueDay('ditch') === 90`), a drainage conveyance asset — not a tiling service, not a whole-farm season.
- Chosen persona frame: seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days per crop year (two years for the repeatability stage). Machinery, buildings, storage, crops and security are in scope only where a ditch action directly depends on them.
- This is a **source-only** audit. No `bun test`, no full check chain, no live model provider, and **no fixed-seed public-dispatcher probe** were run. Runtime behavior was **not re-probed**; every dynamic claim is labelled **source-verified**, and no claim of dispatcher success is made. Committed artifacts are not treated as proof that today's source behaves identically.
- All design-doc reading was confined to non-test Markdown directly under `lat.md/`, plus root `README.md` and `CHANGELOG.md`; `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were excluded.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, registration and discovery](01-identity-registration.md) | Fully functional (source-verified) |
| 2 | [Inspection and condition decay](02-inspection-condition.md) | Fully functional (source-verified) |
| 3 | [Night failure and notices](03-night-failure-notices.md) | Fully functional (source-verified) |
| 4 | [Field blocking and work gating](04-field-blocking.md) | Fully functional (source-verified) |
| 5 | [Build, repair and condition restoration](05-build-repair.md) | Fully functional (source-verified) |
| 6 | [Interaction with the enterprise it serves](06-enterprise-interaction.md) | Partially functional (source-verified) |
| 7 | [Storm, flood and weather damage](07-storm-flood-weather.md) | Fully functional (source-verified) |
| 8 | [Observation and alerts](08-observation-alerts.md) | Partially functional (source-verified) |
| 9 | [NAV, write-down and scoring](09-nav-scoring.md) | Fully functional (source-verified) |
| 10 | [Failure modes and recovery](10-failure-recovery.md) | Fully functional (source-verified) |
| 11 | [Profit, invariants and repeatability](11-profit-repeatability.md) | Not verifiable (source-only) |

## Findings summary

| ID | Severity | Status | Title |
|---|---|---|---|
| DI-GENERAL-DERATE-DEAD | Medium | Open | Persisted general field derate (`field.infrastructureServiceFactor`) has no live consumer; only the tile-drainage factor is live |
| DI-STATUS-FIELD-PARITY | Low | Open | Observation asset-watch rows carry fewer fields than `get_infrastructure_status` |

Counts: **Critical 0 · High 0 · Medium 1 · Low 1**.

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, and paired positive/negative regression scenarios.
- [verification.md](verification.md) — evidence classes, corpus and source inspected, probes and limits, and the "Resolved since prior audit" reconciliation.
