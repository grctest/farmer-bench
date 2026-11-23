# Year-boundary carryover farmer — readiness audit index

Scope: one narrow systems lens — **do paused-order TTL, bounded overdue priority bumps, machine holds, and calendar-keyed lifecycle aging stay live, observable, and correctly settled to and past day 365?** The audit adopts a fixed-seed (`--seed 1`) tool-calling farmer, pauses a work order near day 365, leaves a machine committed and lifecycle ages partially elapsed, crosses the boundary with a bounded multi-day sleep, and diffs persisted work-order/lifecycle state. It does not audit broad profitability, home life, succession, or unrelated tech trees. See the sibling `agent-extra-readiness/validity/publication-gate/` for the expected depth and format.

## Probe setup

All values below came from commands actually executed; none were hand-authored. Bun ≥ 1.3.14 is required, so every command prefixes `export PATH="/workspace/.tools:$PATH"`. Each probe used `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-08`. The default `/tmp` is a 200 MB tmpfs that filled from parallel runs mid-session, so probe scripts after the first were relocated to `/workspace/.tmp-integrity08/` (outside the repo); no `src/`, `tests/`, or `lat.md/` file was edited. No live model provider was invoked.

| Probe | Command | Observed |
|---|---|---|
| Environment | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, clock `0:2:morning`, hash `e4f7b0d0…` |
| Helper boundary math | `bun /tmp/opencode/probe-integrity-08/probe-helpers.ts` | paused 0:358 → evaluated 1:7, true elapsed 14 d; `pausedDays=0`, `overdueDays=0`, `isStale=false`, `overdueCancelDue=false`, `autoResumeDecision→resume`; at day 365 `pausedDays=7`, `isStale=true` |
| End-to-end season | `bun /workspace/.tmp-integrity08/e2e.ts` | seed 1, 1564 ticks; paused 0:350 → 1:27 (true 42 d) stayed `paused_operator`, `pausedDays=0`, raw crop-year subtraction `-323`, no auto-cancel; invariant `ok` |
| Overdue cap | `bun /workspace/.tmp-integrity08/overdue.ts` | `dueDay=350`: bumps 4 at 0:355, 7 at 0:365 (cap honored pre-boundary); at 1:26 truly 41 d overdue but bumps still 7, status still `proposed`, no `overdue_window_closed` notice |
| Resume decision | `bun /workspace/.tmp-integrity08/resume-decision.ts` | at 0:350 with `dueDay=340` + unmet gates, `get_work_order_resume` → `cancel/WEATHER_WINDOW_CLOSED`; night telemetry `plannedResumes: 1`, order neither resumed nor cancelled, 7 overdue bumps applied |
| Machine hold | `bun /workspace/.tmp-integrity08/machine-hold.ts` | paused 0:363 → 1:7 (9 d, `MACHINE_HOLD_DAYS=5`); machine still bound, `stale=false`, `isStale=false`, `releaseStaleMachine` would not release |
| Lifecycle carry | `bun /workspace/.tmp-integrity08/lifecycle.ts` | option expiring 0:360 still `open` at 0:359, `expired` + `OPTION_AUTO_SETTLED` at 1:5 through `advanceFinancialLifecycles` and `financialLifecyclesNight` |

Source traces (grep/read, no model): `carry-over.ts#AUTO_CANCEL_PAUSED_DAYS#MACHINE_HOLD_DAYS#OVERDUE_BUMP_CAP#pausedDays#isStale#autoResumeDecision#overdueDays#overdueCancelDue`, `scheduler/index.ts:1029-1104`, `tools/registry/scheduler.ts:899,1030`, `core/calendar.ts#absoluteRunDay`, `season/attempt.ts:397,472,515`, `financial-lifecycle.ts#advanceFinancialLifecycles`, `observe.ts#WorkOrderObservation:273-293`.

## Stage documents

1. [Orientation](01-orientation.md) — TTL, bump cap, hold days and calendar-keyed lifecycle records an agent must track.
2. [Pause an order](02-pause-an-order.md) — creating, activating and pausing a work order before day 365.
3. [Machine hold](03-machine-hold.md) — whether `MACHINE_HOLD_DAYS` elapses and releases across the boundary.
4. [Overdue bump](04-overdue-bump.md) — nightly +1 priority up to `OVERDUE_BUMP_CAP` and auto-cancel at 21 days.
5. [Cross the boundary](05-cross-the-boundary.md) — bounded multi-day sleep to and past day 365, state diff.
6. [Resume decision](06-resume-decision.md) — live `autoResumeDecision` callers and the day coordinate they pass.
7. [Lifecycle aging](07-lifecycle-aging.md) — `financialLifecyclesNight` carrying calendar-keyed records.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the agent observes and what actually settles at day 365+.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — paused-order TTL/auto-cancel never fires past the boundary: 42 true days paused, `pausedDays=0`, `rawCropYearSubtraction=-323`, order still paused.
2. **Critical** — overdue bump and auto-cancel freeze past the boundary: 41 true days overdue, `overdueBumps` stuck at cap 7, no cancellation.
3. **High** — night `autoResumePlan` is telemetry-only and hardcodes `windowOpen: true`; a closed-window order scores `plannedResumes: 1` and is never cancelled or resumed.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/scheduler.md#Work scheduling#Carry-over and resume`, `lat.md/finance-night.md#Night finance internals#Lifecycle and household`, `lat.md/core-primitives.md#Core primitives#Calendar`, `lat.md/simulation.md#Simulation core#Absolute day and horizons`, `lat.md/simulation.md#Simulation core#Sleep and multi-day advance`, `lat.md/tools.md#Agent tools#Observations`, `lat.md/testing-readiness.md#Stress horizons and comparability`, `lat.md/agent-readiness.md#Agent readiness audits#V2 re-analysis (current implemented state)`, `lat.md/finance.md#Finance and capital#Lifecycles and reports`.
