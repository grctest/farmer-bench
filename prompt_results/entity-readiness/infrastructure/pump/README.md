# pump (water pump infrastructure asset) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | One `pump` asset is source-wired end to end: registration at the 110-day due day and published basis, seeded inspection/night failure with the 15-point loss, stock-water and irrigation gates, construct/repair restoration, storm/flood damage, NAV write-down and recovery, notices and observation. Two medium gaps remain: the persisted general field derate has no live consumer, and a pump failing after an irrigation order is dispatched yields a "blocked" notice without a settlement-time block. |
| Economic viability | **Not established.** No fixed-seed 365-day entity-level reconciliation was run (runtime probing is out of scope here). Source arithmetic gives a 100,000c registration basis, a 15,000c repair charge and a free inspection, but the prevented stock-water/irrigation loss is not quantified. |

## Persona and framing (source-verified framing, no runtime execution)

- **Entity:** one `pump` infrastructure asset (`kind: 'pump'`, due day 110), serving irrigation and stock water.
- **Fixed seed:** `pump-audit-2026` (recorded for reproducibility; **not executed** in this source-only audit).
- **Ruleset / difficulty:** `realism_v1` / `standard` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- **Opening scenario:** baseline farm with one registered pump linked to an irrigated field plus a livestock herd drawing yard stock water; pump registered condition 100.
- **Horizon:** one 365-day season, with a second-year recurrence check described but not executed.
- **Evidence classes used:** **source-verified** for all current claims; **historical** for prior-audit IDs; **committed-artifact** for catalog constants; **runtime-probed** for nothing. A fixed-seed dispatcher probe was **not authorized and not run** — runtime behavior is explicitly **not re-probed**.

## Findings summary

| ID | Severity | Status | Title |
|---|---|---|---|
| PU-GENERAL-DERATE-DEAD | Medium | Open | Persisted `field.infrastructureServiceFactor` (includes the pump derate) has no live consumer |
| PU-ACTIVE-IRRIGATION-BLOCK | Medium | Open | A pump failing after dispatch produces a "blocked" notice but no settlement-time irrigation block |
| PU-STATUS-FIELD-PARITY | Low | Open (carry-over) | Observation `AssetWatchView` rows omit due day / overdue days shown by `get_infrastructure_status` |

Counts: **Critical 0, High 0, Medium 2, Low 1**.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, registration and discovery](01-identity-registration.md) | Fully functional |
| 2 | [Inspection and condition decay](02-inspection-condition.md) | Fully functional |
| 3 | [Night failure and notices](03-night-failure-notices.md) | Fully functional |
| 4 | [Field blocking and work gating](04-field-blocking.md) | Partially functional |
| 5 | [Build, repair and condition restoration](05-build-repair.md) | Fully functional |
| 6 | [Interaction with the enterprise it serves](06-enterprise-interaction.md) | Fully functional |
| 7 | [Storm, flood and weather damage](07-storm-flood-weather.md) | Fully functional |
| 8 | [Observation and alerts](08-observation-alerts.md) | Partially functional |
| 9 | [NAV, write-down and scoring](09-nav-scoring.md) | Fully functional |
| 10 | [Failure modes and recovery](10-failure-recovery.md) | Fully functional |
| 11 | [Profit, invariants and repeatability](11-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, source corpus, probes, limits, and "Resolved since prior audit".
