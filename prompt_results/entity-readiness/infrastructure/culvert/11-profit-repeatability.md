# 11. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for culvert: registration, inspection and
repair costs against the field access, storage protection, housing, power or
theft loss it prevents. Repeat a second year to prove condition, due day and
failure history persist and `assertStateInvariants` holds. Report technical
support and economic viability separately.

## Verdict

- **Technical support: partial.** Persistence, invariants and the seeded
  365-day loop exist in source. The second-year loop is broken by the
  one-year-shifted overdue clock (CULVERT-01), and the construct repair path is
  blocked (CULVERT-02/03).
- **Economic result: negative on source-derived arithmetic; not re-probed.**
  A healthy culvert has no positive service versus an absent asset and costs
  100,000c to register; its only role is a self-inflicted failure that blocks
  field work, derates tiled drainage and writes NAV down. No fixed-seed
  entity-level economics artifact exists.

## Fixed fixture

| Field | Value |
|---|---|
| Seed | `culvert-audit-2026` (declared; not executed) |
| Ruleset | default `resolveRunConfig` |
| Scenario | `buildStartingState(catalog)` + one registered culvert `culvert-audit` on `F-001` |
| Horizon | 365 days (year 0) plus a declared year-1 repeat |

## Cost / benefit arithmetic (source-verified)

| Item | Value | Source |
|---|---|---|
| Registration | 100,000c (`Debit structures / Credit cash`) | `infrastructureRegistrationCostCents('culvert')`; `registry/infrastructure.ts` 192–216 |
| Repair (direct) | 15,000c = round(100,000 × 0.15) | `registry/infrastructure.ts` ~235; `repairInfrastructureAsset` ledger |
| Inspection | 0c | `inspectInfrastructureAsset` has no ledger post |
| Construct gain | +10 condition per year; cost is the normal work-order labour/fuel path (not quantified here) | `CONSTRUCT_CONDITION_GAIN_PCT`; `applyInfrastructureConstruction` posts no cash |
| Failed-condition penalty | −15 condition on failure; `failed` writes `repairCostCents` off NAV | `inspectInfrastructureAsset` / `advanceInfrastructureNight`; `infrastructureAssetNavValueCents` |
| Failure NAV delta (from 100) | 100,000c → 70,000c (−30,000c) | source arithmetic |
| Healthy service uplift | 0 (factor 1 with or without the asset) | `infrastructureKindFactor` 197–206 |
| Failed service impact (tiled field) | ×0.55 drainage coefficient; tile NAV falls with the effective coefficient | `drainageAssetServiceFactor`; `effectiveDrainageCoefficientMmPerDay`; `fieldTileValueCents` |
| Failed service impact (untiled) | field-work block only | `infrastructureBlocksField`; general field factor unread (CULVERT-05) |
| Flood exposure bonus after failure | up to +10 pct points (capped 25 total) | `floodRunoffExposureBonusPct` |
| Disposal | 0c, immediate | `dispose_infrastructure_asset` |

**Conclusion:** with no yield, drainage or trafficability uplift for a healthy
culvert, the expected net value of registering one in a 365-day run is
negative (−100,000c + no positive flow). The rational policy is to leave the
asset absent (or dispose of an opening one). If the asset exists, an annual
free inspection is rational, but it has no measurable benefit to trade against
the risk it already carries. This is a design/economics finding (CULVERT-06),
not a runtime probe result.

## Second-year persistence and invariants

| Requirement | Result | Evidence class | Source |
|---|---|---|---|
| Asset state persists | pass | source-verified | stored on `state.extendedSystems.infrastructure.assets`; no nightly reset |
| Failure history persists | pass | source-verified | `failed`, `failedYearIndex`, `failedDay`; `lastFailureNoticeYearIndex` |
| Due-day cycle across year boundary | **fail** | source-verified | `infrastructureOverdueDays` yields 365 at the next due date after an inspection (CULVERT-01); the never-inspected case correctly accumulates |
| Notice suppression is per year | pass | source-verified | `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` compare to `clock.yearIndex` |
| Invariants hold | pass | source-verified | `assertInfrastructureState` in `assertStateInvariants` (`state/invariants.ts` 226), reached from `runTick` on validate and Night close (`facade.ts#endPhase`) |
| Tick order | pass | source-verified | the `scheduler` tick runs `runNightAutomations` on Night (`scheduler/index.ts` ~2325); `runTick` advances the clock first and checks invariants after each system |
| Snapshot durability | pass | source-verified | `extendedSystems` is part of the canonical state and hash; no field is cleared on save/load |

## Repeatability defects

1. CULVERT-01: after a year-0 inspection, year-1 overdue is +365 days, so a
   healthy, on-schedule culvert has risk 0.73 at its next due date / inspection.
   This breaks the "inspect on the 120-day clock" loop over a second year.
2. CULVERT-02/03: the construct repair path cannot complete while the culvert
   is failed and does not mutate the asset on completion.
3. CULVERT-04: no condition decay means a healthy culvert never degrades, so
   the loop is optional until a weather event.

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `register_infrastructure_asset` → `inspect_infrastructure_asset` → `repair_infrastructure_asset` / `start_work_order construct` → `get_infrastructure_status` / `get_nav_breakdown` | source-verified |
| Exact schema | see stage 01/02/05 schemas; no dedicated economics tool | source-verified |
| Availability predicate | phase `M/A/E` for mutations; `*` for status/nav reads; no hidden prerequisite | source-verified |
| Dispatcher | `invokeTool` → normalize → validate → handler; batching applies calls in order | source-verified |
| Handler | `registry/infrastructure.ts`; `runTick` scheduler | source-verified |
| Engine mutation | `addInfrastructureAsset`, `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | `scheduler/index.ts` `createSchedulerSystem` (Night → `runNightAutomations`) | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets`, `runoffStamps`; `assertInfrastructureState` via `assertStateInvariants` | source-verified |
| Observation/alert | `observation.infrastructure.*`, notices with `enablingTool` | source-verified |
| Ledger/NAV | registration 100,000c; repair 15,000c; failed-state NAV write-down; `infrastructureAssetNavValueCents` | source-verified |
| Exact source symbols | `infrastructureRegistrationCostCents`, `infrastructureDueDay`, `infrastructureOverdueDays`, `infrastructureAssetNavValueCents`, `assertStateInvariants`, `runTick`, `computeNav` | source-verified |

## Evidence class

`source-verified` arithmetic; `runtime-probed`: none. No fixed-seed 365-day
entity run was executed in this pass.
