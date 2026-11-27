# Carryover-resume farmer — readiness audit index

Scope: one narrow systems lens — **do paused and overdue orders follow bounded resume and cancel rules end-to-end?** The audit runs a fixed `--seed 1` season through the public dispatcher, seeds paused/overdue orders from the same seed-1 opening, and traces every helper named in `lat.md/scheduler.md#Carry-over and resume` to a live caller and an observable effect. It does not audit broad profitability, nutrient/market trees, or household/succession mechanics. No live model provider was invoked, and no `src/`, `tests/`, or `lat.md/` file was modified.

## Probe setup

All observed values below were produced with the repaired toolchain (`bun` 1.4.4) and the unique data dir `FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-07`. Probe scripts were executed from `/tmp/opencode/` (outside the repository, so this remains a docs-only audit); their JSON output is summarized here and in the stage docs. Other processes are concurrently editing `src/`; every source line number was re-read immediately before citation, and every reported result is an actual command/probe output rather than a reconstructed one.

| Probe | Command | Observed |
|---|---|---|
| Environment | `export PATH="/workspace/.tools:$PATH"; bun --version` | `1.4.4` |
| Installed-tree smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, clock day 2 morning |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | `steps: 1460`, `finalHash: 8a648f99…`, `navCents: 19359296` |
| Orientation / schema | `bun /tmp/opencode/probe-07-explore.ts` | 9 scheduler tools registered and morning-available; `buildObservation` work-order view has 13 keys and **no** `pausedDay`/`resumeConditions`; generated schemas for `resume_work_order`/`set_resume_conditions` expose `conditions`, `soilTempC`, `soilMoistureMm`, `windMps`, `rainNextTicks` |
| Resume bypass (tools) | `bun /tmp/opencode/probe-07-loop.ts` | `pause_work_order(reason:'weather')` → `paused_operator`; `set_resume_conditions {min_soil_temp:99}` echoes OK; `resume_work_order` with **no** observed args → `OK`/`active`; with failing observed → `FIELD_NOT_TRAFFICABLE`; caller-claimed `soilTempC:99` (real field temp 10) → `OK`/`active` |
| Bounds / night pass | `bun /tmp/opencode/probe-07-bounds.ts` | 22-day overdue order cancelled at night with `OVERDUE_ORDER` notice; closed-window read says `cancel WEATHER_WINDOW_CLOSED` while night telemetry says `plannedResumes: 1` and the order stays paused |
| Machine hold | `bun /tmp/opencode/probe-07-machine-hold.ts` | `MACHINE_HOLD_DAYS=5`: stale at day 6, night pass sets `machineId:null, stale:true`; `resume_work_order` accepts `M-DOES-NOT-EXIST` → `active` |
| 365-day settled evidence | `bun /tmp/opencode/probe-07-season.ts` | 1460 ticks, no failure; overdue order cancelled at tick 2 (`overdue_window_closed`), one `OVERDUE_ORDER` notice, still cancelled at final clock |
| Stale-pause cancel | `bun /tmp/opencode/probe-07-paused-cancel.ts` | 21-day paused-operator order cancelled at night with reason `stale_paused_order` and **no** cancel notice; legacy read with no id returns `allowed:true` for weather+windowOpen |
| Telemetry-only decision | `bun /tmp/opencode/probe-07-telemetry-only.ts` | `get_work_order_resume` → `cancel`; after night, `plannedResumes: 1` but status still `paused_weather` |
| Tool-surface spot checks | inline `bun -e` probes | `activate_work_order` resumes a paused order with `min_soil_temp:99` → `OK`/`active`; `resume_work_order` returns `WEATHER_WINDOW_CLOSED`/`action:'cancel'` with `sunkCostCents` but leaves the order paused and posts 0 ledger entries |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about paused orders, pause age, resume conditions, and enabling tools.
2. [Set conditions](02-set-conditions.md) — `setResumeConditions` / `set_resume_conditions` persistence and inspectability.
3. [Condition check](03-condition-check.md) — `resumeConditionsMet` as a real gate vs an optional caller-supplied probe.
4. [Auto resume](04-auto-resume.md) — `autoResumeDecision`, `autoResumePlan`, and the live phase/night resume paths.
5. [Machine hold](05-machine-hold.md) — `MACHINE_HOLD_DAYS`, stale release/rebind, and resume-time binding validation.
6. [Overdue cancel](06-overdue-cancel.md) — `OVERDUE_AUTO_CANCEL_DAYS`, `OVERDUE_BUMP_CAP`, and night cancellation.
7. [Bypass probe](07-bypass-probe.md) — generic cancel, `activate_work_order`, night pass, and the read/resume policy split.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed 365-day observability and where settlement does/does not happen.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — resume conditions are advisory: `activate_work_order` and arg-less `resume_work_order` resume orders despite impossible gates, and caller-supplied observed values are trusted over state.
2. **Critical** — the live auto-resume path (`resumeWeatherPausedOrders`) never calls `autoResumeDecision`/`resumeConditionsMet`; the night `autoResumePlan` is telemetry-only with a hardcoded `windowOpen:true`.
3. **High** — the `autoResumeDecision` `cancel` branch is non-mutating and its `sunkCostCents` booking is never posted.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/scheduler.md#Carry-over and resume`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/engine-support.md#Rules and calibration`, `lat.md/machinery-labor.md#Machinery wear`, `lat.md/testing-readiness.md#Stress horizons and comparability`, `lat.md/agent-readiness.md#V2 re-analysis (current implemented state)`.
