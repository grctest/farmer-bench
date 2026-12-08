# Verification

## What was verified

- `absoluteRunDay` converts `(yearIndex, day)` to a zero-based continuous day and validates the ranges (`src/farmbench/core/calendar.ts:94-102`).
- Carryover math uses it when a year index is supplied: `pausedDays` (376-393), `overdueDays` (518-533), `resumeWindowOpen` (554-564), through `isStale` (396-405).
- Live callers pass the clock year: the Night pass at `scheduler/index.ts:2150, 2177-2181, 2205-2212, 2272-2275`; the scheduler tools at `tools/registry/scheduler.ts:1532-1535` via `resumeContextFor`, used by `autoResumeDecision` callers at `392, 1207, 1370, 1472`.
- The overdue bump counter is persisted on the order and capped: `overdueBumps` read and incremented only while `< OVERDUE_BUMP_CAP` (`scheduler/index.ts:2224-2231`); the constant is 7 (`carry-over.ts:123`).
- `dueYearIndex` is anchored from the absolute clock when first observed overdue (`scheduler/index.ts:2182-2193`).
- `financialLifecyclesNight` calls `advanceFinancialLifecycles(state, ctx.clock, ...)`, which keys every lifecycle stage on `clock.yearIndex`/`clock.day` (`engine/finance/lifecycle-night.ts:35-39`; `financial-lifecycle.ts:59-431`).
- `pausedOrderCarryover` is enabled unless explicitly set to false (`scheduler/index.ts:1537, 2136`).

## What was not verified

- No multi-day sleep across day 365 was executed; all boundary claims are `source-verified`.
- The owner-exhausted TTL reset (F-08-1) was read from code, not observed in a run.
- A single 365-day season stays in year 0, so the fixed setup cannot exercise the boundary; the boundary evidence is source-based.

## Queries used

- `grep pausedDays(|isStale(|overdueDays(|overdueCancelDue(|resumeWindowOpen(|releaseStaleMachine(|autoResumeDecision(|autoResumePlan( src/farmbench`
- `grep OVERDUE_BUMP_CAP|overdueBumps|bump src/farmbench/engine/scheduler`
- `grep pausedOrderCarryover src/farmbench`
- `read src/farmbench/engine/scheduler/carry-over.ts`
- `read src/farmbench/core/calendar.ts`
- `read src/farmbench/engine/scheduler/index.ts` (2140-2269)
- `read src/farmbench/tools/registry/scheduler.ts` (380-420, 1195-1234, 1360-1399, 1460-1546)

## Evidence summary

| Claim | Class | Evidence |
|---|---|---|
| Aging uses absolute run days | source-verified | calendar.ts:94-102; carry-over.ts:376-393 |
| All live callers pass year index | source-verified | scheduler/index.ts:2150-2275; scheduler.ts:1532-1535 |
| Bump cap honored | source-verified | scheduler/index.ts:2224-2231; carry-over.ts:123 |
| Machine hold survives boundary | source-verified | scheduler/index.ts:2177-2181; carry-over.ts:395-425 |
| Owner-exhausted TTL resets | source-verified | scheduler/index.ts:2167-2174 |
| Lifecycle Night is clock-keyed | source-verified | lifecycle-night.ts:35-39; financial-lifecycle.ts:59-431 |

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Enhancement pass

Re-verified on the current tree, with no bash, no test run and no dispatcher probe.

- Re-verified in source: `absoluteRunDay` still validates `(yearIndex, day)` and returns `yearIndex * 365 + day - 1` (`core/calendar.ts:94-102`); `pausedDays`/`overdueDays`/`resumeWindowOpen` still use it only when a year index is supplied (`carry-over.ts:376-393,518-533,554-564`); all live callers pass the clock year (`scheduler/index.ts:2150,2205-2212,2272-2279`; `tools/registry/scheduler.ts:392,1207,1370,1532-1535,1472`).
- Re-verified the owner-exhausted reset (`scheduler/index.ts:2163-2175`) and that the TTL check precedes it (`2147-2162`), so the machine hold is also frozen.
- Re-verified the bump cap (`OVERDUE_BUMP_CAP` 7 at `carry-over.ts:123`, consumed at `scheduler/index.ts:2224-2231`) and the due-year anchoring (`2185-2193`).
- Re-verified `financialLifecyclesNight` still passes the full clock to `advanceFinancialLifecycles` (`finance/lifecycle-night.ts:35-44`).
- Could not verify: an actual multi-day sleep across day 365, persisted-state diffs, or any runtime behaviour. All claims remain `source-verified`.

Queries used in this pass:

- `read src/farmbench/engine/scheduler/carry-over.ts`
- `read src/farmbench/engine/scheduler/index.ts` (2100-2319)
- `read src/farmbench/engine/scheduler/work-orders.ts` (1500-1569)
- `read src/farmbench/core/calendar.ts` (60-119)
- `read src/farmbench/engine/finance/lifecycle-night.ts`
- `read src/farmbench/tools/registry/scheduler.ts` (375-409, 1195-1224, 1358-1387, 1455-1549)
- `grep pausedDays(|overdueDays(|resumeWindowOpen(|isStale(|releaseStaleMachine(|reassignStaleMachine(|autoResumeDecision(|overdueCancelDue( src`
- `grep overdueBumps src`
- `grep pausedDay|pausedYearIndex src/farmbench/**/*.ts`
- `read lat.md/scheduler.md`

Evidence classes: all re-verified claims are `source-verified`; none is `runtime-probed` or `committed-artifact`.
