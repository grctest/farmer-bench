# Paused-TTL / overdue-bump farmer — readiness audit index

Scope: one narrow systems lens — **do paused orders cancel at the bounded TTL while overdue orders get only a bounded nightly priority bump?** The audit runs a fixed `--seed 1` season through the public dispatcher, seeds paused/overdue orders from the same seed-1 opening, and traces every helper named in `lat.md/scheduler.md#Carry-over and resume` and `lat.md/scheduler.md#Scheduling loop` to a live caller and an observable effect. It does not audit broad profitability, nutrient/market/livestock tech trees, or household/succession mechanics. No live model provider was invoked, and no `src/`, `tests/`, or `lat.md/` file was modified.

## Probe setup

All observed values were produced with the repaired toolchain (`bun` 1.4.4, `/workspace/.tools/bun`) and the unique data dir `FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-13`. Probe scripts were executed from `/tmp/opencode/` (outside the repository), so this remains a docs-only audit. Every reported result is an actual command/probe output, not a reconstructed one. Night is non-interactive: a phase-calibration probe confirmed `end_phase` jumps evening → next-day morning (`ticks 2 → 4`), so the night pass runs on the *just-ended* day (day 1 for the first day).

| Probe | Command (all prefixed with `export PATH="/workspace/.tools:$PATH"; export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-13`) | Observed |
|---|---|---|
| Toolchain | `bun --version` | `1.4.4` |
| Installed-tree smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, clock day 2 morning, `stateHash e4f7b0d0…` |
| Phase calibration | inline `bun -e` (end_phase loop) | evening → day 2 morning, ticks `2 → 4`; night never observable as a session phase |
| Bounds + loop probe | `bun /tmp/opencode/probe-ops13.ts` | bounds `{21,7,21}`; paused_operator ages 19/20 stay paused, **21/22/23 cancel `stale_paused_order`**; overdue priority rises +1 nights 1–7 then **holds at 7** with "bump budget spent" notice; overdue 20/21 stay paused, **22/23 cancel `overdue_window_closed`**; pure `autoResumeDecision` age 21 → `resume`, 22 → `cancel` |
| Visibility + weather TTL | `bun /tmp/opencode/probe-ops13b.ts` | observation work-order view has 13 keys with **no `pausedDay`/`overdueBumps`/`resumeConditions`/`stale`**; `get_work_orders` exposes all of them; 25-day `paused_weather` order read says `action:cancel` but state became `complete` after one night; still-in-TTL operator pause reactivates `OK/active` |
| Season + repair probe | `bun /tmp/opencode/probe-ops13c.ts` + inline `bun -e` | 1460 ticks, no failure; paused order cancels `stale_paused_order` at day 23 (tick 86); overdue queued order settles `complete` with `overdueBumps:2`, 2 `OVERDUE_ORDER` notices; breakdown→repair(staff lead time)→reactivate succeeds `active` on day 5 |
| Non-mutating cancel | inline `bun -e` (`resume_work_order` on past-TTL paused order) | `code: WEATHER_WINDOW_CLOSED`, `data.action:'cancel'`, `sunkCostCents:0`, status stays `paused_operator`, ledger postings `1 → 1` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about paused/overdue status, pause age, bump budget, and resume rules.
2. [Pause creation](02-pause-creation.md) — breakdown / operator-gap pauses and the running clock.
3. [TTL boundary](03-ttl-boundary.md) — `AUTO_CANCEL_PAUSED_DAYS` at the bound and not before.
4. [Overdue bump](04-overdue-bump.md) — nightly `+1` bounded by `OVERDUE_BUMP_CAP`.
5. [Overdue cancel](05-overdue-cancel.md) — `OVERDUE_AUTO_CANCEL_DAYS` horizon enforcement.
6. [Resume decision](06-resume-decision.md) — `autoResumeDecision` vs a generic, non-mutating cancel.
7. [Resume probe](07-resume-probe.md) — repair machine and reactivate a still-in-TTL order.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed 365-day settled state vs advisory.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — the 21-day TTL is enforced only for `paused_operator`; a 25-day `paused_weather` order reads `cancel` but resumes and completes instead of cancelling.
2. **High** — two disagreeing TTL boundaries: the live night pass cancels at `>= 21` (day 21) while the documented `autoResumeDecision` cancels at `> 21` (day 22).
3. **High** — the `autoResumeDecision` cancel branch is advisory: the night plan's result is written to telemetry only, and `resume_work_order` returns `cancel` without mutating state or posting sunk cost.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per section 1; no `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`). Primary anchors: `lat.md/scheduler.md#Carry-over and resume`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Capacity`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/engine-support.md#Rules and calibration`, `lat.md/machinery-labor.md#Machinery wear`, `lat.md/simulation.md#Phase clock`, `lat.md/agent-readiness.md#V2 re-analysis (current implemented state)`, `lat.md/testing-readiness.md#Stress horizons and comparability`.
