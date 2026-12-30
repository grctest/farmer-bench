# 11. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for gate: registration, inspection and
repair costs against the field access, storage protection, housing, power or
theft loss it prevents. Repeat a second year to prove condition, due day and
failure history persist and `assertStateInvariants` holds. Report technical
support and economic viability separately.

## Verdict

**Technical support: partial. Economic viability: negative (source-derived, not
re-probed).** The loop is mechanically present (registration → 140-day
inspection → Night failure → repair → storm/flood damage → NAV → theft
exposure → pasture block), but the entity has no positive economic case: a
missing gate is not penalised anywhere, and a failed gate only adds 6% to a
5%-per-year low-severity theft loss. The overdue clock (GATE-01) also breaks
second-year repeatability.

## Source-derived 365-day arithmetic (seed `gate-audit-2026`)

| Line | Value | Derivation |
|---|---|---|
| Opening gate | none | `buildStartingState` seeds only `grain_bin` + `silo` (`scenario.ts` 172–178) |
| Registration cash | −100,000c | `infrastructureRegistrationCostCents('gate')` 100,000 |
| Repair cost | 15,000c per failure | `round(100,000 × 0.15)` |
| Annual inspection fee | 0 | no fee charged by `inspect_infrastructure_asset` |
| Passive decay | 0 | no infrastructure wear (`structuresWearNight` only covers structures) |
| Fresh-gate inspection risk | 0 | `((100−100)/100)×0.3 + 0×0.002 = 0` |
| Coverage of a year with no events | 100% healthy if inspected annually | — |
| Theft event probability / base | 5% / 2,500c | `events.json` `theft` `annual_probability: 0.05`, `severity: low` → `lossBySeverity = 2500` |
| Healthy gate exposure factor | 1.000 | `theftUpliftForKind` = 0 when healthy |
| Failed gate exposure factor | 1.060 | `0.2 × (1 − 0.7)` |
| Expected avoided loss, healthy vs failed (per year) | ≈7.5c | `0.05 × 2500 × 0.06` |
| Expected avoided loss, healthy vs absent | **0c** | absent gate → `theftUpliftForKind` 0 |
| Pasture block | only after a self-inflicted failure | `validatePastureAssignment` |
| Field-access / crop outcome | none | `infrastructureBlocksField` excludes gate |
| Storage / housing / power outcome | none | not in those predicates |

Net: registering and maintaining a gate is a 100,000c capital outlay for a
benefit that is zero without a failure and ≈7.5c/yr against its own failure.
The rational no-regret policy is not to register one (GATE-02).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Registration cost / repair cost | pass | source-verified | `infrastructureRegistrationCostCents` (100,000c); `repairCostCents = round(cost × 0.15)` (`registry/infrastructure.ts` 237) |
| Inspections free | pass | source-verified | `inspect_infrastructure_asset` posts no ledger entry |
| Cost basis in NAV | pass | source-verified | `infrastructureAssetNavValueCents` (stage 9) |
| Consequence of failure (theft) | weak | source-verified | `theftExposureFactor` 1.06; `theftNight` base 2,500c at 5% (GATE-02) |
| Consequence of failure (access) | weak | source-verified | pasture block only (GATE-08) |
| Condition/due-day/failure persistence | pass | source-verified | `conditionPct`, `dueDay`, `lastInspected*`, `failed*`, `constructYearIndex` persist in `extendedSystems.infrastructure.assets` across ticks and years |
| Invariant on every validated tick | pass | source-verified | `assertInfrastructureState` in `assertStateInvariants` (`state/invariants.ts:226`), night close + snapshot reads |
| Second-year repeatability | **partial** | source-verified | the overdue clock (GATE-01) values an on-time year-0 inspection as ≈226 days overdue at year 1 day 1, so the second year starts with a ~45% Night failure risk |
| Fixed-seed 365-day probe | **not run** | source-verified | no operator authorization; all numbers above are source-derived |
| Housing / storage / power avoided loss | n/a | source-verified | gate is not in those gates |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status` | source-verified |
| Exact schema | per stage 1/2/5/8 | source-verified |
| Availability predicate | phases `M/A/E`/`*`; no prerequisite | source-verified |
| Dispatcher | normal path, transactional per call | source-verified |
| Handler | `registry/infrastructure.ts` 144–501 | source-verified |
| Engine mutation | `addInfrastructureAsset`, `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset` | source-verified |
| Scheduler/Night caller | `runNightAutomations` ← `createSchedulerSystem` on Night | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets`; `assertInfrastructureState` | source-verified |
| Observation/alert | status, observation, notices | source-verified |
| Ledger/NAV settlement | `structures` 100,000c; `repairs` 15,000c; NAV condition write-down | source-verified |
| Exact source symbols | `infrastructureRegistrationCostCents`, `infrastructureAssetNavValueCents`, `assertInfrastructureState`, `theftExposureFactor` | source-verified |

## Notes

- The economic conclusion is drawn from source arithmetic only; it is not
  `runtime-probed` and no reference-season run was executed.
- A fixed-seed 365-day probe with seed `gate-audit-2026` (fixture in README)
  is the natural follow-up to confirm the expected theft/NAV numbers.

