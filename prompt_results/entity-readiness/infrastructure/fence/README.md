# fence (fence infrastructure asset) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | One `fence` is registered at the published 100,000c basis with a non-forgeable 140-day due day; inspection, Night failure, storm damage, construct/cash repair, pasture-assignment block, theft exposure, NAV write-down and once-per-event notices are source-wired. Two gaps remain: the persisted general field derate has no live consumer, and a construct repair leaves stale notice stamps that can silence a genuine re-failure in the same crop year. |
| Economic viability | **Not established.** No fixed-seed 365-day dispatcher run was executed, so no entity-level cash/NAV reconciliation for one fence is claimed. The loop is technically supported; profitability is unproven. |

## Persona, seed and scope

- **Persona:** an AI agent running one full 365-day season responsible for a single boundary/livestock fence (`kind: 'fence'`, due day 140).
- **Fixed seed recorded:** `fence-audit-140`. No draw was executed; every risk/draw claim below is arithmetic over the seeded `machinery` stream as read from source, not a runtime probe.
- **Ruleset:** `standard`. **Opening:** `standard` (`CANONICAL_OPENING_ID`, empty seed). **Horizon:** 365 days = 1,460 ticks, four phases/day.
- **Scope:** the fence and the service it provides. Machinery, barns, storage, crops and security are audited only where a fence action depends on them. The power-continuity bucket `extendedSystems.power.availabilityFactor` is produced only under the opt-in `runConfig.enablePowerAvailabilityBucket` via `power-system.ts#applyPowerAvailabilityBucket`; no fence consumer credits it, so it is not counted here.

Source-first: findings were derived from current `lat.md/` design docs and current `src/`; the prior report in this folder was treated as a historical lead only. No tests, no full check chain, no live model provider.

## Evidence classes

**source-verified** (current `src/`) · **committed-artifact** (published constants/catalog) · **runtime-probed** (none; no dispatcher path was re-probed) · **historical** (earlier audit IDs / changelog notes).

## Findings summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

- `FN-GENERAL-DERATE-DEAD` (Medium) — `field.infrastructureServiceFactor` is persisted from every infrastructure kind including `fence`, but nothing in `src/` reads it; only the drainage-kind factor is live.
- `FN-CONSTRUCT-NOTICE-STAMP` (Medium) — `applyInfrastructureConstruction` and `inspectInfrastructureAsset` do not clear `lastFailureNoticeYearIndex`/`lastDueNoticeYearIndex`, so a re-failure after a construct repair in the same year is silent in the Night notice stream.
- `FN-OBSERVATION-FIELD-PARITY` (Low) — `AssetWatchView` rows for a fence omit `dueDay` and `overdueDays` that `get_infrastructure_status` publishes; hidden due dates are agent friction.

## Stage index

| # | Stage document | Stage verdict | Finding IDs |
|---|---|---|---|
| 1 | [Identity, registration and discovery](01-identity-registration.md) | Fully functional | — |
| 2 | [Inspection and condition decay](02-inspection-condition.md) | Fully functional | — |
| 3 | [Night failure and notices](03-night-failure-notices.md) | Partially functional | FN-CONSTRUCT-NOTICE-STAMP |
| 4 | [Field blocking and work gating](04-field-blocking.md) | Fully functional | — |
| 5 | [Build, repair and condition restoration](05-build-repair.md) | Partially functional | FN-CONSTRUCT-NOTICE-STAMP |
| 6 | [Interaction with the enterprise it serves](06-enterprise-interaction.md) | Partially functional | FN-GENERAL-DERATE-DEAD |
| 7 | [Storm, flood and weather damage](07-storm-flood-weather.md) | Fully functional | — |
| 8 | [Observation and alerts](08-observation-alerts.md) | Partially functional | FN-OBSERVATION-FIELD-PARITY, FN-CONSTRUCT-NOTICE-STAMP |
| 9 | [NAV, write-down and scoring](09-nav-scoring.md) | Fully functional | — |
| 10 | [Failure modes and recovery](10-failure-recovery.md) | Fully functional | — |
| 11 | [Profit, invariants and repeatability](11-profit-repeatability.md) | Not verifiable | — |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and resolved-since-prior-audit cross-check.
- [verification.md](verification.md) — evidence classes, sources inspected, probes (none) and limits.
