# Stage map — manure stockpile (`stockpile`)

## Scope

Nine stages from `prompts/plan-prompt/manure-03-manure-stockpile.md`. All evidence is `source-verified` on 2026-12-29; no runtime probe was run.

## Gate summary

| # | Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| 1 | [Identity and registration](stage-01-identity-registration.md) | Pass | Pass | Pass | Pass | Partial | Pass | Partial | Partially functional |
| 2 | [Daily generation and storage](stage-02-daily-generation-storage.md) | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional (source) |
| 3 | [Hauling, composting, land return](stage-03-hauling-composting-land-return.md) | Pass | Pass | Pass | Pass | Partial | Pass | Partial | Partially functional |
| 4 | [Compliance and deadlines](stage-04-compliance-deadlines.md) | Pass | Partial | Partial | Partial | Partial | Pass | Partial | Partially functional |
| 5 | [Application gates and setbacks](stage-05-application-gates-setbacks.md) | Pass | Partial | Pass | Pass | Partial | Pass | Pass | Partially functional |
| 6 | [Live path versus advisory](stage-06-live-path-vs-advisory.md) | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional (source) |
| 7 | [Observation and alerts](stage-07-observation-alerts.md) | Pass | Pass | Pass | Pass | Partial | Pass | Pass | Partially functional |
| 8 | [Failure modes and recovery](stage-08-failure-modes-recovery.md) | Pass | Partial | Pass | Partial | Partial | Pass | Pass | Partially functional |
| 9 | [Profit, invariants, repeatability](stage-09-profit-invariants-repeatability.md) | Pass | Partial | Pass | Partial | Partial | Pass | Not verified | Not runtime-verified |

## Key hooks

- Public surface: `manage_manure` (`src/farmbench/tools/registry/manure-storage.ts:123`), `apply_manure` (`registry/manure.ts:840`), `get_mmp_status` (`registry/compliance.ts:788`), `get_waste_status` (`registry/operations.ts:79`), `collect_waste`, `set_field_setbacks` (`registry/water.ts:603`), `issue_dnr_variance` (`registry/manure.ts:852`).
- Night wiring: `createFinanceSystem` → `advanceManureStorageNight` (`finance-system.ts:184`); `settlementSweepsNight` → `sweepMmpDeadlines` and `advanceWasteNightTick` (`lending-night.ts:173,237`).
- Persisted state: `extendedSystems.manureStorage` (`facilities`, `windrows`, `hauls`, `massLedger`), `manureStorageLastHerdKg`, `manureOverflowMarks`, `compliance.manureApplicationRecords`, `compliance.violations`, `compliance.manureManagementPlan`, notices.
- Invariants: `assertManureStorageState` (`invariants-extra.ts:1500`), `assertManureStorageMassConservation` (`manure-invariants.ts:322`), `assertManureApplicationRecords` (`manure-invariants.ts`), `assertManureManagementPlanState`.
- NAV: `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:54`) via `computeDetailedNav` (`scoring.ts:882`).

## Findings by stage

| Finding | Severity | Stages |
|---|---|---|
| STK-01 | High | 2, 3, 8 |
| STK-02 | High | 4, 8 |
| STK-03 | High | 4, 7, 8 |
| STK-04 | Medium | 4, 9 |
| STK-05 | Medium | 1, 7 |
| STK-06 | Medium | 5, 8 |
| STK-07 | Medium | 3 |
| STK-08 | Medium | 3, 8 |
| STK-09 | Medium | 4, 5 |
| STK-10 | Medium | 4, 7 |
| STK-11 | Medium | 3 |
| STK-12 | Low | 1 |
| STK-13 | Low | 1 |
| STK-14 | Low | 5 |
| STK-15 | Low | 2 |
| STK-16 | Low | 6 |
| STK-17 | Low | 3, 7 |
| STK-18 | Low | 1 |

