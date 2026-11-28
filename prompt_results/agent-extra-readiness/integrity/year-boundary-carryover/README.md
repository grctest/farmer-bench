# Year-boundary carryover — audit index

Re-run against **current** `src/` and `lat.md` (HEAD `b22a8a34`, 2026-11-28). Lens: paused-order TTL, bounded overdue bumps, machine holds and calendar-keyed lifecycle aging survive to and past day 365.

**Verdict:** `autoResumeDecision` is **not orphaned** — it has five live callers, all passing `clock.yearIndex`; caps and holds are keyed to absolute run days. Gaps are agent observability, optional-year-argument fallbacks and null-year legacy state.

**Evidence labels:** `source-verified` = current file/symbol + live-caller chain; `runtime-probed` = fixed-seed probe (none run — `bun` unavailable, Node 26 only); `committed-artifact` = repo test/source-spec.

| Stage | Doc | Summary |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | TTL 21, bump cap 7, hold 5, calendar-keyed lifecycles |
| 2 Pause an order | [02-pause-an-order.md](02-pause-an-order.md) | `pausedDays` uses absolute-day math when given year index |
| 3 Machine hold | [03-machine-hold.md](03-machine-hold.md) | `MACHINE_HOLD_DAYS=5`, strict `>` comparator |
| 4 Overdue bump | [04-overdue-bump.md](04-overdue-bump.md) | `OVERDUE_BUMP_CAP=7` persisted counter |
| 5 Cross the boundary | [05-cross-the-boundary.md](05-cross-the-boundary.md) | `absoluteRunDay` keeps aging continuous |
| 6 Resume decision | [06-resume-decision.md](06-resume-decision.md) | Five live callers pass monotonic day |
| 7 Lifecycle aging | [07-lifecycle-aging.md](07-lifecycle-aging.md) | `financialLifecyclesNight` live across years |
| 8 Evidence & settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Caps intact; not agent-observable |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings, severity-ranked |

Key docs: `lat.md/scheduler.md#Carry-over and resume`, `lat.md/finance-night.md#Lifecycle and household`, `lat.md/core-primitives.md#Calendar`, plus root `README.md`.
