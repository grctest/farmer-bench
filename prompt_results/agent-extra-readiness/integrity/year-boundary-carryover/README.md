# Prompt: The year-boundary carryover farmer

Audit of `prompts/extra-prompts/integrity/08-year-boundary-carryover-farmer.md`, re-derived on 2026-12-29 from the current `src/`, `lat.md/` and catalog tree plus fixed-seed (`--seed 1`) dispatcher probes.

## Verdict (post-implementation, 2026-12-31)

**Pass** — every finding from the audit is now enforced and covered by regression tests. The paused-order TTL, `MACHINE_HOLD_DAYS`, `OVERDUE_BUMP_CAP`, overdue cancel horizon, pause-kind mapping and calendar-keyed lifecycle expiry all age on absolute run days and remain intact across the crop-year boundary, including legacy/restored orders and explicit pause kinds. The default 365-day season horizon is documented to terminate at the year boundary, so post-boundary Night settlement is verified on multi-year horizons (730-day wheat baseline / `--days 730`) and by cross-boundary unit/integration tests. See `findings-and-fixes.md#Implementation status (2026-12-31)` for per-finding files, tests and evidence.

## Original audit verdict (2026-12-29, pre-fix)

**Pass with caveats** — the cross-year carry-over mechanics (paused-order TTL, `MACHINE_HOLD_DAYS`, `OVERDUE_BUMP_CAP`, and calendar-keyed lifecycle expiry) are live, keyed to absolute run days / year indices, and observed intact past day 365 in fixed-seed probes.

Two material caveats:

1. **Default-season reachability (F1, medium):** a default 365-day season attempt sets `horizonEndAbsoluteDay = 365`, so the run ends at absolute day 365 (`yearIndex 1, day 1, morning`). No Night pass ever runs after the boundary in a default season, so "past day 365" carry-over is only observable in longer-horizon runs (e.g. the 730-day winter-wheat horizon) or in the harness.
2. **Legacy/restored pause TTL reset (F2, medium):** a paused order persisted without `pausedYearIndex` falls back to crop-year subtraction in `pausedDays`, which underflows to `0` after the boundary and restarts the 21-day TTL.

The prompt's suspected dead seam (`autoResumeDecision` callers passing a crop-year day) was **not** confirmed: every live scheduler-tool caller passes `currentYearIndex` alongside the crop-year `currentDay`, and `pausedDays` converts both through `absoluteRunDay`.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Source symbol anchors | 6 cited anchors resolve, all have live callers | `source-verified` |
| Paused TTL across boundary | Paused at day 360, 21-day cancel fires at year 1 day 16 Night ("auto-cancelled after 21 paused days") | `runtime-probed` (`seed 1`) |
| Machine hold across boundary | Machine released at 7 days paused (year 1 day 2), `stale: true`, `machineHoldRemainingDays: 0` | `runtime-probed` (`seed 1`) |
| Overdue bump cap across boundary | Priority 7 / `overdueBumps` 7 at year 1 day 2 and still 7 at year 1 day 16; overdue auto-cancel at 22 days | `runtime-probed` (`seed 1`) |
| Resume decision day basis | Every live caller passes `currentYearIndex`; read path cancels at exactly 21 days with WEATHER_WINDOW_CLOSED | `source-verified` + `runtime-probed` |
| Calendar-keyed lifecycle | Option expiring `yearIndex 1, day 5` stays open across boundary and settles on the year 1 day 5 Night | `runtime-probed` (`seed 1`) |
| Legacy fallback | `pausedDays` returns 0 at year 1 day 2 when `pausedYearIndex` is null vs 7 with it set | `runtime-probed` (`seed 1`) |
| Committed year reference | Seed-1 scripted 365-day attempt completes (`finalHash 362bcd64…`); 730-day wheat baseline declares the day-365 boundary contract | `committed-artifact` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, anchor/caller table, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md) — TTL, caps, holds and lifecycle records to track
- [02-pause-an-order.md](02-pause-an-order.md) — public pause path and what it records
- [03-machine-hold.md](03-machine-hold.md) — machine hold ageing and release
- [04-overdue-bump.md](04-overdue-bump.md) — overdue priority bump cap
- [05-cross-the-boundary.md](05-cross-the-boundary.md) — bounded multi-day sleep across day 365
- [06-resume-decision.md](06-resume-decision.md) — live `autoResumeDecision` callers and day basis
- [07-lifecycle-aging.md](07-lifecycle-aging.md) — calendar-keyed Night lifecycles
- [08-evidence-settlement.md](08-evidence-settlement.md) — fixed-seed evidence and settlement summary
- `probes/` — fixed-seed scripts and captured output (`*.seed1.*` audit evidence; `*.postfix.*` post-implementation re-run)

## Method

- Evidence classes: `source-verified`, `runtime-probed` (`--seed 1`), `committed-artifact`.
- Runtime probes: `bun prompt_results/agent-extra-readiness/integrity/year-boundary-carryover/probes/probe-year-boundary.seed1.ts` and `.../probes/probe-resume-read.seed1.ts`.
- A full 355-day prelude was not simulated (~10 s per simulated day here); the probes place the clock at day 360 and stamp one due date and one option position directly. All fixtures are disclosed in `verification.md`.
