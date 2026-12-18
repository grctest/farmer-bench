# Year-boundary carryover audit

Prompt: `prompts/extra-prompts/integrity/08-year-boundary-carryover-farmer.md`
Lens: paused-order TTL, bounded overdue priority bumps, machine holds and calendar-keyed lifecycle aging survive to and past day 365.
Repo: `/workspace/farmer-bench` · Audit date: 2026-12-18 · Method: static evidence only (no tests, no season simulations).

## Reading scope

Only the non-test `lat.md` documents were used for design intent, plus the root `README.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was read. Primary design sources:

- `lat.md/scheduler.md#Carry-over and resume`
- `lat.md/finance-night.md#Lifecycle and structure wear`
- `lat.md/core-primitives.md#Calendar`

## Deliverables

| Stage | Document |
| --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Pause an order | [02-pause-an-order.md](02-pause-an-order.md) |
| 3. Machine hold | [03-machine-hold.md](03-machine-hold.md) |
| 4. Overdue bump | [04-overdue-bump.md](04-overdue-bump.md) |
| 5. Cross the boundary | [05-cross-the-boundary.md](05-cross-the-boundary.md) |
| 6. Resume decision | [06-resume-decision.md](06-resume-decision.md) |
| 7. Lifecycle aging | [07-lifecycle-aging.md](07-lifecycle-aging.md) |
| 8. Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) |
| All findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 11 |

The single High finding is F-01: the bounded-overdue subsystem (`OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, `dueYearIndex` anchoring) is correctly written and capped, but no live tool or engine path ever writes a non-null `WorkOrderState.dueDay`, so an agent can never make an order overdue in ordinary play. The Medium findings are the legacy `pausedYearIndex` fallback (F-02), incomplete stale-machine release (F-03), the default one-year horizon that never runs a cross-year Night (F-04), and the observation-time `dueYearIndex` anchor (F-05).

## Verdict

With a year index present on the order, the carryover math is genuinely continuous across day 365: `pausedDays`, `isStale`, `overdueDays`, `resumeWindowOpen` and the resume plan all convert `(yearIndex, day)` through `absoluteRunDay`. The defects are at the edges: orders restored without a year index silently restart their TTL, stale release does not release every bound resource, the overdue path has no live producer, and the default season horizon stops exactly at the boundary so none of this is exercised without `--days >= 366`.

## Limitations

Per the operator brief for this run, no fixed-seed dispatcher probe or season simulation was executed. Every finding cites a file/symbol pair and its live-caller chain instead. Line numbers refer to the working tree at audit time.
