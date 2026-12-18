# lane (field-access lane infrastructure asset) — entity readiness audit

**Overall verdict: Partially functional.** The single `lane` asset (due every 150 days) is source-wired end to end — registration, the 150-day inspection, seeded Night failure, field-work blocking, construct/repair restoration, storm/flood damage, observation, NAV write-down and recovery all have live callers — but one advertised service seam is dead persisted state, the observation projection is thinner than the status tool, and entity-level economics were not re-probed.

| Result | Verdict |
|---|---|
| Technical support | **Fully functional (source-verified)** for the core loop; two non-blocking non-core defects (one Medium hidden-state, one Low observation drift) and no runtime re-probe. |
| Economic viability | **Not verifiable** from source alone. No fixed-seed lane-level 365-day reconciliation between registration/repair cost and the avoided field-access, drainage-service and NAV loss was executed. |

## Persona and evidence posture

- Entity: one `lane` infrastructure asset, due every 150 days (`infrastructureDueDay('lane') === 150`), a field-access / drainage-kind asset (`DRAINAGE_ASSET_KINDS` includes `lane`) — not a whole-farm season, not a logistics strategy.
- Chosen persona frame: seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days per crop year (two years for the repeatability stage). The agent inspects on the 150-day clock, watches condition and overdue days, restores the lane with a real `construct` work order / paid repair, and verifies machines can reach the field again. Machinery, buildings, storage, crops and security are in scope only where a lane action directly depends on them.
- This is a **source-only** audit. No `bun test`, no full check chain, no live model provider, and **no fixed-seed public-dispatcher probe** were run (the operator forbids tests and did not authorize a runtime probe). Runtime behavior was **not re-probed**; every dynamic claim is labelled **source-verified**, and no claim of dispatcher success is made. Committed artifacts are treated as dated evidence, not proof that today's source behaves identically.
- Design-doc reading was confined to the non-test Markdown directly under `lat.md/` (notably `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `state-model.md`, `invariants.md`, `simulation.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and `CHANGELOG.md`; `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were excluded from status establishment.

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
| LN-GENERAL-DERATE-DEAD | Medium | Open | Persisted general field derate (`field.infrastructureServiceFactor`) has no live consumer; only the tile-drainage factor is live |
| LN-STATUS-FIELD-PARITY | Low | Open | Observation asset-watch rows carry fewer fields than `get_infrastructure_status` |
| LN-WATCH-AFFECT-DRAINAGE | Low | Open | Asset-watch `affects` for `lane` omits `drainage` although a failed lane derates tile drainage |

Counts: **Critical 0 · High 0 · Medium 1 · Low 2**.

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired positive/negative regression scenarios, and the "Resolved since prior audit" reconciliation.
- [verification.md](verification.md) — evidence classes, corpus and source inspected, probes and limits.
