# Findings and fixes

Re-derived on 2026-12-29 for `prompts/extra-prompts/integrity/08-year-boundary-carryover-farmer.md` from current source plus fixed-seed `--seed 1` dispatcher probes (`probes/`).

## Severity-ranked findings

### F1 — Medium — Default 365-day season ends exactly at the year boundary

**Where:** `src/farmbench/season/manager.ts:9` (`SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR`), `src/farmbench/season/attempt.ts:490` (`targetAbsoluteDay = startAbsoluteDay + days`), `attempt.ts:518` (`horizonEndAbsoluteDay`), `attempt.ts:565-569` (loop ends at `>= targetAbsoluteDay`), `src/farmbench/runner/dispatcher.ts:875-888` (`clampSleepToHorizon`), `:1441-1512` (`LIMIT_REACHED` at horizon).

**Problem:** A default 365-day attempt ends at absolute day 365 = `yearIndex 1, day 1, morning`. The final Night that runs is year 0 day 365's Night, so no post-boundary Night ever executes and an agent cannot observe paused TTL, bump cap, machine hold or lifecycle settlement *past* day 365 in the standard benchmark. "Cross-year carry-over past day 365" is only observable on longer horizons (e.g. the 730-day wheat baseline / CLI `--days 730`).

**Evidence:** `runtime-probed` (`probe-year-boundary.seed1.out` crossed the boundary only under an unconstrained session; the 365-day `horizonEndAbsoluteDay` clamp was read in `dispatcher.ts:875-888` and `attempt.ts:490-569`).

**Fix (one of):**
- Extend the default season horizon by one post-boundary day (e.g. `SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR + 1`) so the year-1 day 1 Night executes and the carry-over settlement is observable; or
- Document explicitly in `lat.md/season-workflows.md` that cross-year carry-over is only valid in multi-year attempts (730d wheat), and add a positive control in `tests/unit/engine/paused-order-carryover.test.ts` that crosses the boundary.

### F2 — Medium — Legacy/restored paused orders without `pausedYearIndex` restart the TTL at the boundary

**Where:** `src/farmbench/engine/scheduler/carry-over.ts:386-406` (`pausedDays`), `src/farmbench/engine/scheduler/work-orders.ts:528` (`pausedYearIndex`), `src/farmbench/persistence/migrations.ts` (no backfill of `pausedYearIndex`), `src/farmbench/engine/scheduler/work-orders.ts:1654` (`absoluteDueDay` defaults `dueYearIndex ?? 0`).

**Problem:** `pausedDays` falls back to `max(0, currentDay - pausedDay)` when `pausedYearIndex` or `currentYearIndex` is missing. A paused order restored from a snapshot created before `pausedYearIndex` existed (no migration stamps it) returns `0` at `yearIndex 1, day 2` instead of `7`. The 21-day auto-cancel cap is therefore not honoured for legacy/restored orders; on resume they hold instead of cancelling. The same `?? 0` default exists in `absoluteDueDay` for a missing `dueYearIndex`.

**Evidence:** `runtime-probed` (`probe-year-boundary.seed1.out` → `legacyFallback`: `atBoundaryYear1Day2: 0` vs `withYearIndexSet: 7`); `source-verified` (no `pausedYearIndex` mention in `persistence/migrations.ts`).

**Fix:** add a persistence migration (or load-time normalisation in `restoreRun`/`parseRunState`) that stamps `pausedYearIndex = 0` for legacy paused orders and `dueYearIndex = 0` for legacy dated orders, matching the pre-year-index coordinate convention; and add a boundary fallback test. Also record `pausedYearIndex` at pause in any path that currently writes only `pausedDay` (none found in current writers).

### F3 — Medium — `pause_work_order` hardcodes an operator pause; weather/zone pause kinds are unreachable

**Where:** `src/farmbench/tools/registry/scheduler.ts:492` (`pauseWorkOrder(order, 'operator', reason, ...)`), `src/farmbench/engine/scheduler/carry-over.ts:326` (`pausedKindForReason`, no caller), `:315` (`isPausedKind`, no caller).

**Problem:** The documentation defines three pause kinds (weather / operator / zone-blocked) and distinguishes auto-resumable pauses from operator pauses, but the only public pause tool always writes `'operator'`. `pausedKindForReason` and `isPausedKind` are exported with zero callers. An agent pausing with `reason: 'weather'` gets `paused_operator` (never auto-resumed) and a misleading `pausedReason`; the weather/zone kinds arise only from engine weather/trafficability code.

**Evidence:** `runtime-probed` (`probe-year-boundary.seed1.out` → `setup.pausedOrderA`: `status: 'paused_operator'`, `pausedReason: 'weather'`); `source-verified` (zero-caller grep).

**Fix:** in `registry/scheduler.ts:492` pass `pausedKindForReason(reason)` (or an optional validated `pausedKind` arg via `isPausedKind`) instead of the literal `'operator'`; keep `'operator'` for unrecognised reasons. Alternatively delete the dead helpers if the public tool is intentionally operator-only and correct the docs.

### F4 — Low — Overdue auto-cancel doc/code off-by-one (21 vs 22 days)

**Where:** `lat.md/scheduler.md#Carry-over and resume` ("cancel at `OVERDUE_AUTO_CANCEL_DAYS` days") vs `src/farmbench/engine/scheduler/carry-over.ts:570-578` (`overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS`).

**Problem:** Because the comparison is strict `>`, an overdue order cancels at 22 overdue days, not 21, unlike the paused TTL which cancels at exactly 21 (`>=` in `isPastAutoCancelThreshold`).

**Evidence:** `runtime-probed` (`probe-year-boundary.seed1.out` → "WO-002 overdue 22 days; auto-cancelled"); `source-verified`.

**Fix:** make the comparator consistent with `isPastAutoCancelThreshold` (`>=`) or amend `lat.md/scheduler.md` to say "past 21 days".

### F5 — Low — `structuresWearNight` monthly cadence stretches across the boundary

**Where:** `src/farmbench/engine/finance/structure-wear-night.ts:21` (`if (ctx.clock.day % 30 !== 0) return state`).

**Problem:** `clock.day` resets at 365, so wear last runs on year 0 day 360 and next on year 1 day 30 — a 35-day gap instead of 30. The documented "every 30th day" cadence is not calendar-keyed across the boundary, unlike the lifecycle records in the same Night pass.

**Evidence:** `source-verified` (formula and `clock.day` reset in `clock.ts:130-142`).

**Fix:** gate on `absoluteRunDay(ctx.clock.yearIndex, ctx.clock.day) % 30 === 0` (import `absoluteRunDay` from `../../core/calendar.ts`).

### F6 — Low — No cross-year unit test for paused TTL / bump cap / lifecycle crossing

**Where:** `tests/unit/engine/paused-order-carryover.test.ts` (all pause constructions use `yearIndex = 0`), no test references `pausedYearIndex` across a boundary.

**Problem:** The boundary behavior verified by the probe has no frozen regression guard; a refactor could drop `currentYearIndex` from a caller and only break year-2 runs (which the default 365-day season never reaches — F1).

**Fix:** add a unit test that pauses at `(year 0, day 360)` and asserts `pausedDays === 7` at `(year 1, day 2)`; that the Night pass cancels at `(year 1, day 16)`; that `overdueBumps` stays at `OVERDUE_BUMP_CAP` across the boundary; and that an option with `expiresYearIndex: 1` survives `year 0 day 365` and settles on `year 1 day 5`.

## Verified non-findings (passing)

- `absoluteRunDay` (`core/calendar.ts:78`) is the single zero-based cross-year coordinate; `clockAtTick` / `advancePhase` roll `yearIndex` at day 365 (`clock.ts:90-142`).
- All live `autoResumeDecision` callers pass `currentYearIndex`: `scheduler/index.ts:1854,1956`; `registry/scheduler.ts:412,1230,1393,1497` via `resumeContextFor:1550`. The suspected crop-year-only bug is **not** present.
- Paused TTL cancels at exactly 21 absolute paused days across the boundary (`probe-year-boundary.seed1.out`, probe-resume-read.seed1.out).
- `MACHINE_HOLD_DAYS` releases the machine after 5 absolute paused days across the boundary.
- `OVERDUE_BUMP_CAP` is a lifetime budget; priority stays at 7 across the boundary.
- `financialLifecyclesNight` → `advanceFinancialLifecycles` settles year-keyed option/lifecycle records by `(yearIndex, day)` without a boundary reset.

## Implementation status (2026-12-31)

All six findings are implemented and verified. The original audit evidence above is retained unchanged.

### F1 — Medium — Default 365-day season ends exactly at the year boundary

- **Status:** Implemented and verified (documented contract + cross-boundary positive controls).
- **Files changed:** `lat.md/season-workflows.md`.
- **Change:** Documented that `SEASON_HORIZON_DAYS = 365` terminates a default season at absolute day 365 (`yearIndex 1, day 1`), so no post-boundary Night executes and cross-year Night settlement is observable only on longer horizons (730-day wheat baseline / `--days 730`). The benchmark horizon was deliberately not extended so the committed seed-1 baseline artifacts (`docs/reference/scripted-year-baseline.json` finalHash `362bcd64…`, `docs/reference/consequence-wheat-730d-baseline.json`) remain comparable.
- **Evidence:** `bun run lat check` adds no new errors for `lat.md/season-workflows.md`. Positive controls for the boundary mechanics are the new tests in `tests/unit/engine/paused-order-carryover.test.ts` and `tests/unit/engine/queue-discipline.test.ts` (below).

### F2 — Medium — Legacy/restored paused orders without `pausedYearIndex` restart the TTL at the boundary

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/scheduler/carry-over.ts#pausedDays`: when `currentYearIndex` is supplied, an absent `pausedYearIndex` resolves to crop year 0 (the pre-year-index coordinate) so the order continues to age on absolute run days.
  - `src/farmbench/engine/scheduler/work-orders.ts#normaliseLegacyWorkOrderYears`: fills `pausedYearIndex = 0` for paused orders and `dueYearIndex = 0` for dated orders that predate the fields (returns the same array when nothing changes).
  - `src/farmbench/engine/facade.ts#restoreRun` and `src/farmbench/runner/dispatcher.ts#createSession`: apply the normalisation on both restore and replay/resume load paths.
- **Tests:** `tests/unit/engine/paused-order-carryover.test.ts` — "a legacy paused order without pausedYearIndex keeps its TTL across the boundary" and "session load stamps the legacy crop-year convention on paused orders".
- **Probe evidence:** `probes/probe-year-boundary.postfix.out` → `legacyFallback`: `atBoundaryYear1Day2: 7` vs `withYearIndexSet: 7` (was `0`).
- **Intentional behavior change:** legacy paused orders now age from year-0 absolute days instead of restarting their 21-day TTL at the boundary.

### F3 — Medium — `pause_work_order` hardcodes an operator pause; weather/zone pause kinds unreachable

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/tools/registry/scheduler.ts#pause_work_order`: derives the pause kind with `pausedKindForReason(reason)` (already wired), and now also accepts an optional validated `paused_kind` (`weather` / `operator` / `zone_blocked`) resolved through `isPausedKind`, making that published helper live and giving explicit caller control.
  - `src/farmbench/tools/input-schema-fallbacks.ts`: registers `paused_kind` in the tool's honoured argument surface.
- **Tests:** `tests/unit/engine/work-windows.test.ts` — "pause_work_order derives a weather pause from a weather reason" and "pause_work_order honours an explicit paused_kind argument".
- **Probe evidence:** `probes/probe-year-boundary.postfix.out` → `setup.pausedOrderA`: explicit `paused_kind: 'operator'` with a `weather` reason produces `paused_operator`.
- **Intentional behavior change:** an agent pausing with a weather/zone reason now gets the auto-resumable pause kind (existing tested mapping); an explicit `paused_kind` lets it override.

### F4 — Low — Overdue auto-cancel doc/code off-by-one (21 vs 22 days)

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue` now uses `overdueDays(...) >= OVERDUE_AUTO_CANCEL_DAYS`, matching `isPastAutoCancelThreshold` and the documented 21-day horizon.
- **Tests:** `tests/unit/engine/queue-discipline.test.ts` — updated "overdue horizon helpers measure days past due and the cancel line"; new "overdue bump cap and paused TTL survive the year boundary" asserts the cancel fires at exactly 21 overdue days.
- **Probe evidence:** `probes/probe-year-boundary.postfix.out` → `afterTtlExpiry.overdueAutoCancelNotices`: `"WO-002 overdue 21 days; auto-cancelled"` (was 22).

### F5 — Low — `structuresWearNight` monthly cadence stretches across the boundary

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` gates on the ordinal absolute run day `(absoluteRunDay(clock.yearIndex, clock.day) + 1) % 30 === 0`, so year 0 day 360 is followed by year 1 day 25 (a 30-day gap) instead of year 1 day 30 (35 days).
- **Tests:** `tests/unit/engine/finance-night-subsystems.test.ts` — "structures wear keeps a 30-day cadence across the year boundary".
- **Docs:** `lat.md/finance-night.md#Lifecycle and structure wear` updated to state the absolute-run-day cadence.

### F6 — Low — No cross-year unit test for paused TTL / bump cap / lifecycle crossing

- **Status:** Implemented and verified.
- **Tests added:**
  - `tests/unit/engine/paused-order-carryover.test.ts`: "paused TTL ages by absolute run days across the year boundary"; "a legacy paused order without pausedYearIndex keeps its TTL across the boundary"; "session load stamps the legacy crop-year convention on paused orders"; "calendar-keyed option lifecycles settle after the year boundary".
  - `tests/unit/engine/queue-discipline.test.ts`: "overdue bump cap and paused TTL survive the year boundary" (bump stays at `OVERDUE_BUMP_CAP`, pause TTL and overdue cancel fire at exactly 21 days, machine released after the boundary).
  - `tests/unit/engine/finance-night-subsystems.test.ts`: "structures wear keeps a 30-day cadence across the year boundary".
- **Evidence:** all three test files pass (15/15, 13/13, 3/3).

### Probe re-run

- New probe: `probes/probe-year-boundary.postfix.ts` → `probes/probe-year-boundary.postfix.out` (the original `.seed1.*` evidence is untouched). It reproduces the audit's seed-1 scenario with an explicit operator pause and confirms: `pausedDays 7` at year 1 day 2, machine released/stale, overdue bump capped at 7, overdue cancel at 21 days, paused TTL cancel after 21 days, option settled on the year 1 day 5 Night, and legacy fallback `7`.


